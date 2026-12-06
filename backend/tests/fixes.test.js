const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const User = require('../models/User');
const Task = require('../models/Task');
const Submission = require('../models/Submission');
const Transaction = require('../models/Transaction');
const { escapeRegex, isValidObjectId } = require('../utils/helpers');
const { createRateLimiter } = require('../middleware/rateLimit');
const authController = require('../controllers/authController');
const taskController = require('../controllers/taskController');
const walletController = require('../controllers/walletController');
const adminController = require('../controllers/adminController');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
};

const stubs = [];
const stub = (obj, method, fn) => {
  const original = obj[method];
  obj[method] = fn;
  stubs.push(() => {
    obj[method] = original;
  });
};

afterEach(() => {
  while (stubs.length) {
    stubs.pop()();
  }
});

describe('Helpers & Utilities', () => {
  it('escapeRegex escapes regex metacharacters safely', () => {
    const escaped = escapeRegex('test[1](foo)*+?^$.|\\');
    assert.doesNotThrow(() => new RegExp(escaped, 'i'));
    assert.ok(new RegExp(escaped).test('test[1](foo)*+?^$.|\\'));
  });

  it('isValidObjectId validates Mongo ObjectIds', () => {
    assert.equal(isValidObjectId(new mongoose.Types.ObjectId().toString()), true);
    assert.equal(isValidObjectId('not-an-id'), false);
  });

  it('createRateLimiter blocks requests over the limit with 429', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
    const req = { ip: '127.0.0.1' };
    let nextCount = 0;

    limiter(req, createMockRes(), () => { nextCount += 1; });
    limiter(req, createMockRes(), () => { nextCount += 1; });
    assert.equal(nextCount, 2);

    const res = createMockRes();
    limiter(req, res, () => { nextCount += 1; });
    assert.equal(nextCount, 2);
    assert.equal(res.statusCode, 429);
  });
});

describe('Cloudinary Config', () => {
  it('preserves CLOUDINARY_URL when individual env vars are undefined', () => {
    const prev = {
      CLOUDINARY_URL: process.env.CLOUDINARY_URL,
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    };

    try {
      process.env.CLOUDINARY_URL = 'cloudinary://testkey:testsecret@testcloud';
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;

      delete require.cache[require.resolve('../config/cloudinary')];
      delete require.cache[require.resolve('cloudinary')];
      const cloudinary = require('../config/cloudinary');
      const cfg = cloudinary.config();

      assert.equal(cfg.cloud_name, 'testcloud');
      assert.equal(cfg.api_key, 'testkey');
      assert.equal(cfg.api_secret, 'testsecret');
      assert.equal(cfg.secure, true);
    } finally {
      for (const [k, v] of Object.entries(prev)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      delete require.cache[require.resolve('../config/cloudinary')];
    }
  });
});

describe('Auth Controller', () => {
  it('updateProfile selects +password so password changes succeed', async () => {
    let selectedField = null;
    let savedPassword = null;
    const mockUser = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      isVerified: true,
      verificationStatus: 'approved',
      walletBalance: 500,
      phone: '9800000000',
      password: 'hashed-current-password',
      matchPassword: async (pw) => pw === 'oldpass123',
      save: async function () {
        savedPassword = this.password;
        return this;
      },
    };

    stub(User, 'findById', () => ({
      select(field) {
        selectedField = field;
        return Promise.resolve(mockUser);
      },
    }));

    const req = {
      user: { _id: mockUser._id },
      body: { currentPassword: 'oldpass123', password: 'newpassword123' },
    };
    const res = createMockRes();
    await authController.updateProfile(req, res);

    assert.equal(selectedField, '+password');
    assert.equal(res.statusCode, 200);
    assert.equal(savedPassword, 'newpassword123');
    assert.equal(res.body.verificationStatus, 'approved');
  });

  it('login rejects non-string email payloads (NoSQL injection guard)', async () => {
    const req = { body: { email: { $ne: null }, password: 'secret' } };
    const res = createMockRes();
    await authController.login(req, res);
    assert.equal(res.statusCode, 400);
  });

  it('login returns phone and verificationStatus', async () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-secret';
    try {
      const mockUser = {
        _id: new mongoose.Types.ObjectId(),
        name: 'Bob',
        email: 'bob@example.com',
        phone: '9812345678',
        role: 'user',
        isVerified: false,
        verificationStatus: 'pending',
        walletBalance: 100,
        matchPassword: async () => true,
      };
      stub(User, 'findOne', () => ({
        select: () => Promise.resolve(mockUser),
      }));

      const req = { body: { email: 'BOB@example.com', password: 'password123' } };
      const res = createMockRes();
      await authController.login(req, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.phone, '9812345678');
      assert.equal(res.body.verificationStatus, 'pending');
      assert.ok(res.body.token);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });
});

describe('Task Controller Security & Escrow Integrity', () => {
  it('createTask rejects negative reward before touching walletBalance', async () => {
    let walletTouched = false;
    stub(User, 'findOneAndUpdate', async () => {
      walletTouched = true;
      return null;
    });

    const req = {
      user: { _id: new mongoose.Types.ObjectId() },
      body: {
        title: 'Bad Task',
        description: 'Exploit test',
        category: 'survey',
        reward: -500,
        maxWorkers: 2,
        deadline: '2099-01-01',
      },
    };
    const res = createMockRes();
    await taskController.createTask(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(walletTouched, false);
  });

  it('createTask rolls back deducted escrow if Task.create throws', async () => {
    const userId = new mongoose.Types.ObjectId();
    let refundedAmount = 0;

    stub(User, 'findOneAndUpdate', async () => ({ _id: userId, walletBalance: 200 }));
    stub(Task, 'create', async () => {
      throw new Error('DB write failure');
    });
    stub(User, 'findByIdAndUpdate', async (_id, update) => {
      refundedAmount = update.$inc.walletBalance;
      return { _id: userId };
    });

    const req = {
      user: { _id: userId },
      body: {
        title: 'Good Task',
        description: 'Valid description',
        category: 'survey',
        reward: 100,
        maxWorkers: 3,
        deadline: '2099-01-01',
      },
    };
    const res = createMockRes();
    await taskController.createTask(req, res);

    assert.equal(res.statusCode, 500);
    assert.equal(refundedAmount, 300);
  });

  it('getTaskById does not leak submissions to unauthenticated guests', async () => {
    const taskId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    let subQueried = false;

    stub(Task, 'findOneAndUpdate', async () => null);
    stub(Task, 'findById', () => ({
      populate() {
        return this;
      },
      then(resolve) {
        return Promise.resolve({
          _id: taskId,
          title: 'Public Task',
          postedBy: { _id: ownerId, name: 'Poster' },
          enrolledUsers: [],
        }).then(resolve);
      },
    }));
    stub(Submission, 'find', () => {
      subQueried = true;
      return { populate: () => Promise.resolve([]) };
    });

    const req = { params: { id: taskId.toString() }, user: null };
    const res = createMockRes();
    await taskController.getTaskById(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(subQueried, false);
    assert.deepEqual(res.body.submissions, []);
  });

  it('reviewSubmission transitions task to completed when all worker slots are approved', async () => {
    const taskId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const workerId = new mongoose.Types.ObjectId();
    const subId = new mongoose.Types.ObjectId();
    let taskMarkedCompleted = false;

    stub(Task, 'findOneAndUpdate', async (filter, update) => {
      if (update.status === 'completed') {
        taskMarkedCompleted = true;
      }
      return null;
    });
    stub(Task, 'findById', async () => ({
      _id: taskId,
      title: 'Single Slot Task',
      postedBy: ownerId,
      reward: 50,
      maxWorkers: 1,
      status: 'closed',
    }));
    stub(Submission, 'findOneAndUpdate', async () => ({
      _id: subId,
      task: taskId,
      user: workerId,
      status: 'approved',
      reviewNote: '',
    }));
    stub(User, 'findByIdAndUpdate', async () => ({ _id: workerId, walletBalance: 50 }));
    stub(Transaction, 'create', async () => ({}));
    stub(Submission, 'countDocuments', async () => 1);

    const req = {
      params: { taskId: taskId.toString(), submissionId: subId.toString() },
      user: { _id: ownerId },
      body: { action: 'approve', reviewNote: '' },
    };
    const res = createMockRes();
    await taskController.reviewSubmission(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(taskMarkedCompleted, true);
  });
});

describe('Wallet & Admin Concurrency Guards', () => {
  it('requestWithdrawal rolls back held funds if Transaction.create fails', async () => {
    const userId = new mongoose.Types.ObjectId();
    let refundedAmount = 0;

    stub(User, 'findOneAndUpdate', async () => ({ _id: userId, walletBalance: 50 }));
    stub(Transaction, 'create', async () => {
      throw new Error('Transaction DB failure');
    });
    stub(User, 'findByIdAndUpdate', async (_id, update) => {
      refundedAmount = update.$inc.walletBalance;
      return { _id: userId };
    });

    const req = { user: { _id: userId }, body: { amount: 150, remarks: 'eSewa' } };
    const res = createMockRes();
    await walletController.requestWithdrawal(req, res);

    assert.equal(res.statusCode, 500);
    assert.equal(refundedAmount, 150);
  });

  it('handleTransaction rejects already-processed transactions atomically without crediting wallet', async () => {
    const txId = new mongoose.Types.ObjectId();
    let walletCredited = false;

    stub(Transaction, 'findOneAndUpdate', async () => null);
    stub(Transaction, 'findById', async () => ({ _id: txId, status: 'approved' }));
    stub(User, 'findByIdAndUpdate', async () => {
      walletCredited = true;
      return null;
    });

    const req = { params: { id: txId.toString() }, body: { action: 'approve' } };
    const res = createMockRes();
    await adminController.handleTransaction(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(walletCredited, false);
  });
});
