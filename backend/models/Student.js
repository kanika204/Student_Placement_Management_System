const mongoose = require('mongoose');
const { calculateStudentProfileCompletion } = require('../utils/validators');

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    rollNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    collegeName: {
      type: String,
      default: '',
      trim: true,
    },
    course: {
      type: String,
      default: 'B.Tech',
      trim: true,
    },
    branch: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
      index: true,
    },
    currentYear: {
      type: Number,
      min: 1,
      max: 5,
      default: 4,
    },
    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    backlogCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    graduationYear: {
      type: Number,
      default: 2027,
    },
    skills: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret.__v;
        ret.profileCompletion = calculateStudentProfileCompletion(ret);
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Student', studentSchema);
