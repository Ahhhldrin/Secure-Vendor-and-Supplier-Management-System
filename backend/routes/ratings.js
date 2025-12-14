import express from 'express';
import UserRating from '../models/UserRating.js';
import Vendor from '../models/Vendor.js';
import { protect } from '../middleware/auth.js';
import createAuditLog from '../middleware/audit.js';

const router = express.Router();

// @route   POST /api/ratings/:vendorId
// @desc    Submit or update rating for a vendor
// @access  Private (all authenticated users)
router.post('/:vendorId', protect, async (req, res) => {
  try {
    const {
      onTimeDelivery,
      qualityRating,
      communication,
      valueForMoney,
      overallRating,
      comments,
      responseTime
    } = req.body;

    // Validate required fields
    if (!onTimeDelivery || !qualityRating || !communication || !valueForMoney || !overallRating) {
      return res.status(400).json({ message: 'Please provide all required rating fields' });
    }

    // Validate rating range (1-5)
    const ratings = [onTimeDelivery, qualityRating, communication, valueForMoney, overallRating];
    if (ratings.some(r => r < 1 || r > 5)) {
      return res.status(400).json({ message: 'Ratings must be between 1 and 5' });
    }

    const vendor = await Vendor.findById(req.params.vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Check if user already rated this vendor
    let rating = await UserRating.findOne({
      vendorId: req.params.vendorId,
      userId: req.user._id
    });

    if (rating) {
      // Update existing rating
      rating.onTimeDelivery = onTimeDelivery;
      rating.qualityRating = qualityRating;
      rating.communication = communication;
      rating.valueForMoney = valueForMoney;
      rating.overallRating = overallRating;
      rating.comments = comments || '';
      rating.responseTime = responseTime || 0;
      await rating.save();
    } else {
      // Create new rating
      rating = await UserRating.create({
        vendorId: req.params.vendorId,
        userId: req.user._id,
        userEmail: req.user.email,
        onTimeDelivery,
        qualityRating,
        communication,
        valueForMoney,
        overallRating,
        comments: comments || '',
        responseTime: responseTime || 0
      });
    }

    // Update vendor performance metrics based on all ratings
    await updateVendorPerformanceMetrics(req.params.vendorId);

    // Audit log
    await createAuditLog(req, 'UPDATE_PERFORMANCE', req.params.vendorId, {
      rating: overallRating,
      user: req.user.email
    }, `User rating submitted for: ${vendor.companyName}`);

    res.json({ message: 'Rating submitted successfully', rating });
  } catch (error) {
    console.error('Submit rating error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already rated this vendor' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ratings/:vendorId
// @desc    Get user's rating for a vendor
// @access  Private
router.get('/:vendorId', protect, async (req, res) => {
  try {
    const rating = await UserRating.findOne({
      vendorId: req.params.vendorId,
      userId: req.user._id
    });

    if (!rating) {
      return res.json({ rating: null });
    }

    res.json({ rating });
  } catch (error) {
    console.error('Get rating error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ratings/user/my-ratings
// @desc    Get all ratings by current user
// @access  Private
router.get('/user/my-ratings', protect, async (req, res) => {
  try {
    const ratings = await UserRating.find({ userId: req.user._id })
      .populate('vendorId', 'companyName contactPerson email phone status')
      .sort({ createdAt: -1 });

    res.json(ratings);
  } catch (error) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/ratings/:ratingId
// @desc    Delete a rating (user can only delete their own)
// @access  Private
router.delete('/:ratingId', protect, async (req, res) => {
  try {
    const rating = await UserRating.findById(req.params.ratingId);

    if (!rating) {
      return res.status(404).json({ message: 'Rating not found' });
    }

    // Check if user owns this rating
    if (rating.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this rating' });
    }

    const vendorId = rating.vendorId;
    await UserRating.findByIdAndDelete(req.params.ratingId);

    // Update vendor performance metrics after deletion
    await updateVendorPerformanceMetrics(vendorId);

    // Audit log
    await createAuditLog(req, 'DELETE', vendorId, {
      deleted: 'User rating',
      user: req.user.email
    }, `User rating deleted for vendor: ${vendorId}`);

    res.json({ message: 'Rating deleted successfully' });
  } catch (error) {
    console.error('Delete rating error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/ratings/vendor/:vendorId/all
// @desc    Get all ratings for a vendor (for admin)
// @access  Private (admin only)
router.get('/vendor/:vendorId/all', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const ratings = await UserRating.find({ vendorId: req.params.vendorId })
      .populate('userId', 'email role')
      .sort({ createdAt: -1 });

    res.json(ratings);
  } catch (error) {
    console.error('Get all ratings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to update vendor performance metrics based on user ratings
async function updateVendorPerformanceMetrics(vendorId) {
  try {
    const ratings = await UserRating.find({ vendorId });
    
    if (ratings.length === 0) {
      return;
    }

    // Calculate averages
    const avgOnTimeDelivery = ratings.reduce((sum, r) => sum + r.onTimeDelivery, 0) / ratings.length;
    const avgQualityRating = ratings.reduce((sum, r) => sum + r.qualityRating, 0) / ratings.length;
    const avgResponseTime = ratings.reduce((sum, r) => sum + (r.responseTime || 0), 0) / ratings.length;
    const avgOverallRating = ratings.reduce((sum, r) => sum + r.overallRating, 0) / ratings.length;

    // Convert 1-5 scale to percentage for onTimeDelivery (assuming 5 = 100%, 1 = 20%)
    const onTimeDeliveryPercentage = ((avgOnTimeDelivery - 1) / 4) * 100;

    // Update vendor
    const vendor = await Vendor.findById(vendorId);
    if (vendor) {
      vendor.performanceMetrics = {
        ...vendor.performanceMetrics,
        onTimeDelivery: Math.round(onTimeDeliveryPercentage),
        qualityRating: Math.round(avgQualityRating * 10) / 10, // Keep one decimal
        responseTime: Math.round(avgResponseTime * 10) / 10,
        lastUpdated: new Date(),
        totalRatings: ratings.length
      };
      await vendor.save();
    }
  } catch (error) {
    console.error('Error updating performance metrics:', error);
  }
}

export default router;

