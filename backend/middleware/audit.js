import AuditLog from '../models/AuditLog.js';

export const createAuditLog = async (req, action, entityId, changes = {}, description = '') => {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
    const userAgent = req.get('user-agent') || 'Unknown';

    await AuditLog.create({
      action,
      entityId,
      userId: req.user?._id,
      userEmail: req.user?.email,
      changes,
      ipAddress,
      userAgent,
      description
    });
  } catch (error) {
    console.error('Error creating audit log:', error);
    // Don't throw error - audit logging should not break the main flow
  }
};

export default createAuditLog;

