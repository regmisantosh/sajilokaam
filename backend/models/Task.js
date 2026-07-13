const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Task description is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['survey', 'data-entry', 'review', 'testing', 'social-media', 'writing', 'design', 'other'],
    },
    reward: {
      type: Number,
      required: [true, 'Reward amount is required'],
      min: [1, 'Reward must be at least 1'],
    },
    maxWorkers: {
      type: Number,
      required: [true, 'Max workers is required'],
      min: [1, 'At least 1 worker required'],
    },
    status: {
      type: String,
      enum: ['open', 'closed', 'completed', 'expired', 'cancelled'],
      default: 'open',
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    enrolledUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    deadline: {
      type: Date,
      required: [true, 'Deadline is required'],
    },
    instructions: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Task', taskSchema);
