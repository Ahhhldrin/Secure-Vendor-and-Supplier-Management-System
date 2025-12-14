import express from 'express';
import Vendor from '../models/Vendor.js';
import { protect, admin } from '../middleware/auth.js';
import createAuditLog from '../middleware/audit.js';

const router = express.Router();

// @route   GET /api/vendors
// @desc    Get all vendors (with search and filters)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { search, status, archived } = req.query;
    let query = {};

    // Search filter
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Archived filter
    if (archived === 'true') {
      query.status = 'Archived';
    } else if (archived === 'false') {
      query.status = { $ne: 'Archived' };
    }

    const vendors = await Vendor.find(query).sort({ createdAt: -1 });
    res.json(vendors);
  } catch (error) {
    console.error('Get vendors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/vendors/public
// @desc    Get public vendor list (for user-facing page)
// @access  Public
router.get('/public', async (req, res) => {
  try {
    const { search } = req.query;
    let query = { status: 'Active' }; // Only show active vendors

    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } }
      ];
    }

    const vendors = await Vendor.find(query)
      .select('companyName contactPerson email phone address performanceMetrics contractDetails.contractType')
      .sort({ createdAt: -1 });
    
    res.json(vendors);
  } catch (error) {
    console.error('Get public vendors error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/vendors/:id
// @desc    Get single vendor
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.json(vendor);
  } catch (error) {
    console.error('Get vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/vendors
// @desc    Create vendor (Supplier Registration)
// @access  Private (admin and staff can create)
router.post('/', protect, async (req, res) => {
  try {
    const { 
      companyName, 
      contactPerson, 
      email, 
      phone, 
      address, 
      status, 
      notes,
      contractDetails,
      performanceMetrics
    } = req.body;

    if (!companyName || !contactPerson || !email || !phone || !address) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const vendor = await Vendor.create({
      companyName,
      contactPerson,
      email,
      phone,
      address,
      status: status || 'Active',
      notes: notes || '',
      contractDetails: contractDetails || {},
      performanceMetrics: performanceMetrics || {},
      registeredBy: req.user._id
    });

    // Audit log
    await createAuditLog(req, 'CREATE_VENDOR', vendor._id, {
      companyName: vendor.companyName,
      email: vendor.email
    }, `Supplier registered: ${vendor.companyName}`);

    res.status(201).json(vendor);
  } catch (error) {
    console.error('Create vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/vendors/:id
// @desc    Update vendor
// @access  Private (admin only)
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { 
      companyName, 
      contactPerson, 
      email, 
      phone, 
      address, 
      status, 
      notes,
      contractDetails,
      performanceMetrics
    } = req.body;

    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const oldData = {
      companyName: vendor.companyName,
      contactPerson: vendor.contactPerson,
      email: vendor.email,
      status: vendor.status
    };

    vendor.companyName = companyName || vendor.companyName;
    vendor.contactPerson = contactPerson || vendor.contactPerson;
    vendor.email = email || vendor.email;
    vendor.phone = phone || vendor.phone;
    vendor.address = address || vendor.address;
    vendor.status = status || vendor.status;
    vendor.notes = notes !== undefined ? notes : vendor.notes;

    if (contractDetails) {
      vendor.contractDetails = { ...vendor.contractDetails, ...contractDetails };
    }

    if (performanceMetrics) {
      vendor.performanceMetrics = { 
        ...vendor.performanceMetrics, 
        ...performanceMetrics,
        lastUpdated: new Date()
      };
    }

    const updatedVendor = await vendor.save();

    // Audit log
    await createAuditLog(req, 'UPDATE_VENDOR', vendor._id, {
      old: oldData,
      new: {
        companyName: vendor.companyName,
        contactPerson: vendor.contactPerson,
        email: vendor.email,
        status: vendor.status
      }
    }, `Vendor updated: ${vendor.companyName}`);

    res.json(updatedVendor);
  } catch (error) {
    console.error('Update vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/vendors/:id/contract
// @desc    Update contract details
// @access  Private (admin only)
router.put('/:id/contract', protect, admin, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const oldContract = JSON.parse(JSON.stringify(vendor.contractDetails));

    if (req.body.contractDetails) {
      vendor.contractDetails = { ...vendor.contractDetails, ...req.body.contractDetails };
    } else {
      vendor.contractDetails = { ...vendor.contractDetails, ...req.body };
    }

    const updatedVendor = await vendor.save();

    // Audit log
    await createAuditLog(req, 'UPDATE_CONTRACT', vendor._id, {
      old: oldContract,
      new: vendor.contractDetails
    }, `Contract updated for: ${vendor.companyName}`);

    res.json(updatedVendor);
  } catch (error) {
    console.error('Update contract error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/vendors/:id/performance
// @desc    Update performance metrics
// @access  Private (admin only)
router.put('/:id/performance', protect, admin, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const oldMetrics = JSON.parse(JSON.stringify(vendor.performanceMetrics));

    vendor.performanceMetrics = {
      ...vendor.performanceMetrics,
      ...req.body,
      lastUpdated: new Date()
    };

    const updatedVendor = await vendor.save();

    // Audit log
    await createAuditLog(req, 'UPDATE_PERFORMANCE', vendor._id, {
      old: oldMetrics,
      new: vendor.performanceMetrics
    }, `Performance metrics updated for: ${vendor.companyName}`);

    res.json(updatedVendor);
  } catch (error) {
    console.error('Update performance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/vendors/:id/archive
// @desc    Archive/Deactivate supplier
// @access  Private (admin only)
router.put('/:id/archive', protect, admin, async (req, res) => {
  try {
    const { reason } = req.body;
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.status = 'Archived';
    vendor.archivedAt = new Date();
    vendor.archivedBy = req.user._id;
    vendor.archiveReason = reason || '';

    const updatedVendor = await vendor.save();

    // Audit log
    await createAuditLog(req, 'ARCHIVE_VENDOR', vendor._id, {
      reason: reason || 'No reason provided'
    }, `Vendor archived: ${vendor.companyName}`);

    res.json(updatedVendor);
  } catch (error) {
    console.error('Archive vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/vendors/:id/activate
// @desc    Activate archived supplier
// @access  Private (admin only)
router.put('/:id/activate', protect, admin, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.status = 'Active';
    vendor.archivedAt = undefined;
    vendor.archivedBy = undefined;
    vendor.archiveReason = '';

    const updatedVendor = await vendor.save();

    // Audit log
    await createAuditLog(req, 'ACTIVATE_VENDOR', vendor._id, {}, `Vendor activated: ${vendor.companyName}`);

    res.json(updatedVendor);
  } catch (error) {
    console.error('Activate vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/vendors/:id
// @desc    Delete vendor
// @access  Private (admin only)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const vendorName = vendor.companyName;

    await vendor.deleteOne();

    // Audit log
    await createAuditLog(req, 'DELETE_VENDOR', req.params.id, {
      companyName: vendorName
    }, `Vendor deleted: ${vendorName}`);

    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    console.error('Delete vendor error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
