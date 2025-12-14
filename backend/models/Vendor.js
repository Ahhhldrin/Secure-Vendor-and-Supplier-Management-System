import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  contactPerson: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Archived'],
    default: 'Active'
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  // Contract Details
  contractDetails: {
    contractNumber: String,
    contractStartDate: Date,
    contractEndDate: Date,
    contractValue: Number,
    paymentTerms: String,
    renewalDate: Date,
    contractType: {
      type: String,
      enum: ['Fixed', 'Variable', 'Hybrid', 'Other'],
      default: 'Fixed'
    },
    termsAndConditions: String
  },
  // Performance Metrics
  performanceMetrics: {
    onTimeDelivery: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    qualityRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    responseTime: {
      type: Number,
      default: 0 // in hours
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    completedOrders: {
      type: Number,
      default: 0
    },
    totalRatings: {
      type: Number,
      default: 0
    },
    lastUpdated: Date
  },
  // Archive Information
  archivedAt: Date,
  archivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  archiveReason: String,
  // Documents
  documents: [{
    filename: String,
    originalName: String,
    path: String,
    documentType: {
      type: String,
      enum: ['Contract', 'Invoice', 'Certificate', 'Other'],
      default: 'Other'
    },
    isSecure: {
      type: Boolean,
      default: false
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  // Registration Details
  registrationDate: {
    type: Date,
    default: Date.now
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

const Vendor = mongoose.model('Vendor', vendorSchema);

export default Vendor;

