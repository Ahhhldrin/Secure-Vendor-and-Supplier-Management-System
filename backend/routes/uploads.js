import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import Vendor from '../models/Vendor.js';
import { protect, admin } from '../middleware/auth.js';
import createAuditLog from '../middleware/audit.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Ensure secure uploads directory exists
const secureUploadsDir = path.join(__dirname, '../uploads/secure');
if (!fs.existsSync(secureUploadsDir)) {
  fs.mkdirSync(secureUploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Store secure documents in separate folder
    const isSecure = req.body.isSecure === 'true' || req.body.isSecure === true;
    cb(null, isSecure ? secureUploadsDir : uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF and image files are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// @route   POST /api/uploads/:vendorId
// @desc    Upload document for vendor (with security options)
// @access  Private (admin only)
router.post('/:vendorId', protect, admin, upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const vendor = await Vendor.findById(req.params.vendorId);

    if (!vendor) {
      // Delete uploaded file if vendor not found
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const isSecure = req.body.isSecure === 'true' || req.body.isSecure === true;
    const documentType = req.body.documentType || 'Other';

    const documentPath = isSecure 
      ? `/uploads/secure/${req.file.filename}`
      : `/uploads/${req.file.filename}`;

    vendor.documents.push({
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: documentPath,
      documentType: documentType,
      isSecure: isSecure,
      uploadedBy: req.user._id
    });

    await vendor.save();

    const document = vendor.documents[vendor.documents.length - 1];

    // Audit log
    await createAuditLog(req, 'UPLOAD_DOCUMENT', vendor._id, {
      filename: req.file.originalname,
      documentType: documentType,
      isSecure: isSecure
    }, `Document uploaded for: ${vendor.companyName}`);

    res.json({ 
      message: 'File uploaded successfully', 
      document: document 
    });
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/uploads/:vendorId/:documentId
// @desc    Get secure document (with access control)
// @access  Private (admin only for secure docs)
router.get('/:vendorId/:documentId', protect, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.vendorId);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const document = vendor.documents.id(req.params.documentId);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check if document is secure and user has permission
    if (document.isSecure && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Access denied. Secure documents require admin access.' });
    }

    const filePath = path.join(__dirname, '..', document.path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    res.sendFile(path.resolve(filePath));
  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/uploads/:vendorId/:documentId
// @desc    Delete document from vendor
// @access  Private (admin only)
router.delete('/:vendorId/:documentId', protect, admin, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.vendorId);

    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const document = vendor.documents.id(req.params.documentId);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Delete file from filesystem
    const filePath = path.join(__dirname, '..', document.path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Remove document from vendor
    vendor.documents.pull(req.params.documentId);
    await vendor.save();

    // Audit log
    await createAuditLog(req, 'DELETE_DOCUMENT', vendor._id, {
      filename: document.originalName
    }, `Document deleted for: ${vendor.companyName}`);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
