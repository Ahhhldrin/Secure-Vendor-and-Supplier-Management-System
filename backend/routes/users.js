import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, superAdmin } from '../middleware/auth.js';
import AuditLog from '../models/AuditLog.js';

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (Super Admin only)
// @access  Private/Super Admin
router.get('/', protect, superAdmin, async (req, res) => {
  try {
    const { role, search } = req.query;
    
    let query = {};
    
    // Filter by role if provided
    if (role && role !== 'all') {
      query.role = role;
    }
    
    // Search by email or name
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } }
      ];
    }
    
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID (Super Admin only)
// @access  Private/Super Admin
router.get('/:id', protect, superAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/users
// @desc    Create new user (Super Admin only)
// @access  Private/Super Admin
router.post('/', protect, superAdmin, async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }
    
    if (!role || !['admin', 'staff', 'user'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Must be admin, staff, or user' });
    }
    
    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = await User.create({
      email,
      password: hashedPassword,
      name: name || '',
      role
    });
    
    // Log the action
    await AuditLog.create({
      action: 'CREATE',
      entityType: 'USER',
      entityId: user._id,
      userId: req.user._id,
      changes: {
        created: {
          email: user.email,
          name: user.name,
          role: user.role
        }
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      _id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt
    });
  } catch (error) {
    console.error('Create user error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user (Super Admin only)
// @access  Private/Super Admin
router.put('/:id', protect, superAdmin, async (req, res) => {
  try {
    const { email, name, role, password } = req.body;
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Prevent super admin from modifying other super admins
    if (user.role === 'superadmin' && user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Cannot modify other super admin accounts' });
    }
    
    // Prevent changing role to superadmin
    if (role === 'superadmin') {
      return res.status(403).json({ message: 'Cannot assign superadmin role through this endpoint' });
    }
    
    const oldData = {
      email: user.email,
      name: user.name,
      role: user.role
    };
    
    // Update fields
    if (email) user.email = email;
    if (name !== undefined) user.name = name;
    if (role && ['admin', 'staff', 'user'].includes(role)) {
      user.role = role;
    }
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }
    
    await user.save();
    
    // Log the action
    const changes = {};
    if (email && email !== oldData.email) changes.email = { from: oldData.email, to: email };
    if (name !== undefined && name !== oldData.name) changes.name = { from: oldData.name, to: name };
    if (role && role !== oldData.role) changes.role = { from: oldData.role, to: role };
    if (password) changes.password = { updated: true };
    
    if (Object.keys(changes).length > 0) {
      await AuditLog.create({
        action: 'UPDATE',
        entityType: 'USER',
        entityId: user._id,
        userId: req.user._id,
        changes,
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });
    }
    
    res.json({
      _id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      updatedAt: user.updatedAt
    });
  } catch (error) {
    console.error('Update user error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete user (Super Admin only)
// @access  Private/Super Admin
router.delete('/:id', protect, superAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Prevent deleting super admin accounts
    if (user.role === 'superadmin') {
      return res.status(403).json({ message: 'Cannot delete super admin accounts' });
    }
    
    // Prevent deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: 'Cannot delete your own account' });
    }
    
    // Log the action before deletion
    await AuditLog.create({
      action: 'DELETE',
      entityType: 'USER',
      entityId: user._id,
      userId: req.user._id,
      changes: {
        deleted: {
          email: user.email,
          name: user.name,
          role: user.role
        }
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    await User.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/stats/summary
// @desc    Get user statistics (Super Admin only)
// @access  Private/Super Admin
router.get('/stats/summary', protect, superAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const superAdmins = await User.countDocuments({ role: 'superadmin' });
    const admins = await User.countDocuments({ role: 'admin' });
    const staff = await User.countDocuments({ role: 'staff' });
    const users = await User.countDocuments({ role: 'user' });
    
    res.json({
      totalUsers,
      byRole: {
        superadmin: superAdmins,
        admin: admins,
        staff: staff,
        user: users
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

