import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: [
      'CREATE_VENDOR',
      'UPDATE_VENDOR',
      'DELETE_VENDOR',
      'ARCHIVE_VENDOR',
      'ACTIVATE_VENDOR',
      'UPLOAD_DOCUMENT',
      'DELETE_DOCUMENT',
      'UPDATE_CONTRACT',
      'UPDATE_PERFORMANCE',
      'LOGIN',
      'LOGOUT'
    ]
  },
  entityType: {
    type: String,
    default: 'Vendor'
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'entityType'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userEmail: String,
  changes: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: String,
  userAgent: String,
  description: String
}, {
  timestamps: true
});

// Index for faster queries
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userId: 1 });
auditLogSchema.index({ entityId: 1 });
auditLogSchema.index({ action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;

