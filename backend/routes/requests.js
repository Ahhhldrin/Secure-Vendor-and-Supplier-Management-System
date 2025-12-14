import express from 'express';
import SupplierRequest from '../models/SupplierRequest.js';
import Vendor from '../models/Vendor.js';
import { protect, admin } from '../middleware/auth.js';
import createAuditLog from '../middleware/audit.js';

const router = express.Router();

// @route   POST /api/requests
// @desc    Create a new supplier request
// @access  Private (all authenticated users)
router.post('/', protect, async (req, res) => {
  try {
    const { vendorId, requestMessage } = req.body;

    if (!vendorId) {
      return res.status(400).json({ message: 'Vendor ID is required' });
    }

    // Check if vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Check if vendor is active
    if (vendor.status !== 'Active') {
      return res.status(400).json({ message: 'Cannot request inactive or archived vendors' });
    }

    // Check if user already has a pending request for this vendor
    const existingRequest = await SupplierRequest.findOne({
      userId: req.user._id,
      vendorId: vendorId,
      status: 'pending'
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'You already have a pending request for this supplier' });
    }

    // Create request
    const request = await SupplierRequest.create({
      userId: req.user._id,
      vendorId: vendorId,
      requestMessage: requestMessage || '',
      status: 'pending'
    });

    // Populate vendor info
    await request.populate('vendorId', 'companyName contactPerson email phone');

    // Audit log
    await createAuditLog(req, 'CREATE', vendorId, {
      created: 'Supplier request',
      user: req.user.email,
      vendor: vendor.companyName
    }, `User requested supplier: ${vendor.companyName}`);

    res.status(201).json({
      message: 'Supplier request submitted successfully',
      request
    });
  } catch (error) {
    console.error('Create request error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You already have a pending request for this supplier' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/requests/user/my-requests
// @desc    Get all requests by current user
// @access  Private
router.get('/user/my-requests', protect, async (req, res) => {
  try {
    const requests = await SupplierRequest.find({ userId: req.user._id })
      .populate('vendorId', 'companyName contactPerson email phone status')
      .populate('approvedBy', 'email name')
      .populate('rejectedBy', 'email name')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    console.error('Get user requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/requests
// @desc    Get all requests (admin only)
// @access  Private (admin only)
router.get('/', protect, admin, async (req, res) => {
  try {
    const { status, vendorId } = req.query;
    
    let query = {};
    if (status) query.status = status;
    if (vendorId) query.vendorId = vendorId;

    const requests = await SupplierRequest.find(query)
      .populate('userId', 'email name')
      .populate('vendorId', 'companyName contactPerson email phone status')
      .populate('approvedBy', 'email name')
      .populate('rejectedBy', 'email name')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    console.error('Get all requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/requests/:id
// @desc    Get request by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const request = await SupplierRequest.findById(req.params.id)
      .populate('userId', 'email name')
      .populate('vendorId', 'companyName contactPerson email phone status')
      .populate('approvedBy', 'email name')
      .populate('rejectedBy', 'email name');

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Check if user owns the request or is admin
    if (request.userId._id.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(request);
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/requests/:id/approve
// @desc    Approve a supplier request (admin only)
// @access  Private (admin only)
router.put('/:id/approve', protect, admin, async (req, res) => {
  try {
    const { adminNotes } = req.body;

    const request = await SupplierRequest.findById(req.params.id)
      .populate('vendorId', 'companyName');

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is not pending' });
    }

    request.status = 'approved';
    request.approvedBy = req.user._id;
    request.approvedAt = new Date();
    if (adminNotes) request.adminNotes = adminNotes;

    await request.save();

    // Audit log
    await createAuditLog(req, 'UPDATE', request.vendorId._id, {
      approved: 'Supplier request',
      user: request.userId,
      vendor: request.vendorId.companyName
    }, `Supplier request approved for: ${request.vendorId.companyName}`);

    res.json({
      message: 'Request approved successfully',
      request
    });
  } catch (error) {
    console.error('Approve request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/requests/:id/reject
// @desc    Reject a supplier request (admin only)
// @access  Private (admin only)
router.put('/:id/reject', protect, admin, async (req, res) => {
  try {
    const { adminNotes } = req.body;

    const request = await SupplierRequest.findById(req.params.id)
      .populate('vendorId', 'companyName');

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request is not pending' });
    }

    request.status = 'rejected';
    request.rejectedBy = req.user._id;
    request.rejectedAt = new Date();
    if (adminNotes) request.adminNotes = adminNotes;

    await request.save();

    // Audit log
    await createAuditLog(req, 'UPDATE', request.vendorId._id, {
      rejected: 'Supplier request',
      user: request.userId,
      vendor: request.vendorId.companyName
    }, `Supplier request rejected for: ${request.vendorId.companyName}`);

    res.json({
      message: 'Request rejected successfully',
      request
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/requests/:id/cancel
// @desc    Cancel a supplier request (user can cancel their own pending requests)
// @access  Private
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const request = await SupplierRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Check if user owns the request
    if (request.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this request' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending requests can be cancelled' });
    }

    request.status = 'cancelled';
    request.cancelledAt = new Date();
    await request.save();

    res.json({
      message: 'Request cancelled successfully',
      request
    });
  } catch (error) {
    console.error('Cancel request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/requests/stats/summary
// @desc    Get request statistics (admin only)
// @access  Private (admin only)
router.get('/stats/summary', protect, admin, async (req, res) => {
  try {
    const totalRequests = await SupplierRequest.countDocuments();
    const pendingRequests = await SupplierRequest.countDocuments({ status: 'pending' });
    const approvedRequests = await SupplierRequest.countDocuments({ status: 'approved' });
    const rejectedRequests = await SupplierRequest.countDocuments({ status: 'rejected' });
    const cancelledRequests = await SupplierRequest.countDocuments({ status: 'cancelled' });

    res.json({
      totalRequests,
      byStatus: {
        pending: pendingRequests,
        approved: approvedRequests,
        rejected: rejectedRequests,
        cancelled: cancelledRequests
      }
    });
  } catch (error) {
    console.error('Get request stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

