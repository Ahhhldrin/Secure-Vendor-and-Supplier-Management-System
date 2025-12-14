import express from 'express';
import AuditLog from '../models/AuditLog.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/audit
// @desc    Get audit logs (admin only)
// @access  Private (admin only)
router.get('/', protect, admin, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      action, 
      entityId, 
      userId,
      startDate,
      endDate
    } = req.query;

    let query = {};

    if (action) {
      query.action = action;
    }

    if (entityId) {
      query.entityId = entityId;
    }

    if (userId) {
      query.userId = userId;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const logs = await AuditLog.find(query)
      .populate('userId', 'email role')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await AuditLog.countDocuments(query);

    res.json({
      logs,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/audit/vendor/:id
// @desc    Get audit logs for specific vendor
// @access  Private (admin only)
router.get('/vendor/:id', protect, admin, async (req, res) => {
  try {
    const logs = await AuditLog.find({ 
      entityId: req.params.id,
      entityType: 'Vendor'
    })
      .populate('userId', 'email role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(logs);
  } catch (error) {
    console.error('Get vendor audit logs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

