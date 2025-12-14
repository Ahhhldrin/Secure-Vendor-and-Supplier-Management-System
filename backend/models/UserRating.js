import mongoose from 'mongoose';

const userRatingSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userEmail: String,
  // Rating fields (1-5 scale)
  onTimeDelivery: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  qualityRating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  communication: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  valueForMoney: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  overallRating: {
    type: Number,
    min: 1,
    max: 5,
    required: true
  },
  comments: {
    type: String,
    trim: true,
    default: ''
  },
  // Additional metrics
  responseTime: {
    type: Number, // in hours
    default: 0
  }
}, {
  timestamps: true
});

// Ensure one rating per user per vendor
userRatingSchema.index({ vendorId: 1, userId: 1 }, { unique: true });

const UserRating = mongoose.model('UserRating', userRatingSchema);

export default UserRating;

