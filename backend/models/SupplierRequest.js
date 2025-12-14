import mongoose from 'mongoose';

const supplierRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  requestMessage: {
    type: String,
    trim: true,
    default: ''
  },
  adminNotes: {
    type: String,
    trim: true,
    default: ''
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  rejectedAt: Date,
  cancelledAt: Date
}, {
  timestamps: true
});

// Ensure one pending request per user per vendor
supplierRequestSchema.index({ userId: 1, vendorId: 1, status: 1 }, { 
  unique: true,
  partialFilterExpression: { status: 'pending' }
});

const SupplierRequest = mongoose.model('SupplierRequest', supplierRequestSchema);

export default SupplierRequest;

