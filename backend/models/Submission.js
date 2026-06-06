const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    proofText: {
      type: String,
      default: '',
    },
    proofImage: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewNote: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

submissionSchema.index({ task: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
