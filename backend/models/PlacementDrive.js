const mongoose = require('mongoose');

const placementDriveSchema = new mongoose.Schema(
  {
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    jobDescription: {
      type: String,
      required: true,
      trim: true,
    },
    jobLocation: {
      type: String,
      required: true,
      trim: true,
    },
    jobType: {
      type: String,
      enum: ['Full-time', 'Internship'],
      required: true,
    },
    eligibleBranches: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one eligible branch must be specified.',
      },
    },
    minCgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    maxBacklogs: {
      type: Number,
      required: true,
      min: 0,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    packageOrStipend: {
      type: Number,
      required: true,
      min: 0,
    },
    applicationDeadline: {
      type: Date,
      required: true,
      index: true,
    },
    driveStatus: {
      type: String,
      enum: ['Draft', 'Published', 'Closed'],
      default: 'Draft',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

placementDriveSchema.index({ driveStatus: 1, applicationDeadline: 1 });

module.exports = mongoose.model('PlacementDrive', placementDriveSchema);
