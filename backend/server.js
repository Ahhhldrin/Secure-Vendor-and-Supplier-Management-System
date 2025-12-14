import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import vendorRoutes from './routes/vendors.js';
import uploadRoutes from './routes/uploads.js';
import auditRoutes from './routes/audit.js';
import ratingRoutes from './routes/ratings.js';
import userRoutes from './routes/users.js';
import requestRoutes from './routes/requests.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/requests', requestRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/svsms')
  .then(() => {
    console.log('Connected to MongoDB');
    // Create default admin user if it doesn't exist
    createDefaultAdmin();
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

// Create default admin user
async function createDefaultAdmin() {
  try {
    const User = (await import('./models/User.js')).default;
    const bcrypt = (await import('bcryptjs')).default;
    
    // Create super admin
    const superAdminExists = await User.findOne({ email: 'superadmin@svsms.com' });
    if (!superAdminExists) {
      const hashedPassword = await bcrypt.hash('superadmin123', 10);
      await User.create({
        email: 'superadmin@svsms.com',
        password: hashedPassword,
        role: 'superadmin',
        name: 'Super Administrator'
      });
      console.log('Default super admin user created: superadmin@svsms.com / superadmin123');
    }
    
    // Create admin
    const adminExists = await User.findOne({ email: 'admin@svsms.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        email: 'admin@svsms.com',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Default admin user created: admin@svsms.com / admin123');
    }
    
    // Create staff
    const staffExists = await User.findOne({ email: 'staff@svsms.com' });
    if (!staffExists) {
      const hashedPassword = await bcrypt.hash('staff123', 10);
      await User.create({
        email: 'staff@svsms.com',
        password: hashedPassword,
        role: 'staff'
      });
      console.log('Default staff user created: staff@svsms.com / staff123');
    }
  } catch (error) {
    console.error('Error creating default users:', error);
  }
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

