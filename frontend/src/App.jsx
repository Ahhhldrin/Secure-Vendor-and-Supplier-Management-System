import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import UserLogin from './pages/UserLogin';
import UserRegister from './pages/UserRegister';
import Dashboard from './pages/Dashboard';
import VendorList from './pages/VendorList';
import AddVendor from './pages/AddVendor';
import EditVendor from './pages/EditVendor';
import VendorDetails from './pages/VendorDetails';
import PerformanceMetrics from './pages/PerformanceMetrics';
import AuditLogs from './pages/AuditLogs';
import UserManagement from './pages/UserManagement';
import PublicVendors from './pages/PublicVendors';
import UserVendors from './pages/UserVendors';
import UserVendorDetails from './pages/UserVendorDetails';
import UserDashboard from './pages/UserDashboard';
import UserRatingHistory from './pages/UserRatingHistory';
import UserProfile from './pages/UserProfile';
import UserRequests from './pages/UserRequests';
import AdminRequests from './pages/AdminRequests';
import ProtectedRoute from './components/ProtectedRoute';
import UserProtectedRoute from './components/UserProtectedRoute';
import Layout from './components/Layout';
import UserLayout from './components/UserLayout';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/public/vendors" element={<PublicVendors />} />
          
          {/* Admin/Staff Login */}
          <Route path="/login" element={<Login />} />
          
          {/* User Login & Register */}
          <Route path="/user/login" element={<UserLogin />} />
          <Route path="/user/register" element={<UserRegister />} />
          
          {/* Admin/Staff Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute adminOnly={true}>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="vendors" element={<VendorList />} />
            <Route path="vendors/add" element={<AddVendor />} />
            <Route path="vendors/edit/:id" element={<EditVendor />} />
            <Route path="vendors/:id" element={<VendorDetails />} />
            <Route path="performance" element={<PerformanceMetrics />} />
            <Route path="audit" element={<AuditLogs />} />
            <Route path="requests" element={<AdminRequests />} />
            <Route path="users" element={<UserManagement />} />
          </Route>

          {/* User Routes (Separate Interface) */}
          <Route
            path="/user"
            element={
              <UserProtectedRoute>
                <UserLayout />
              </UserProtectedRoute>
            }
          >
            <Route path="dashboard" element={<UserDashboard />} />
            <Route path="vendors" element={<UserVendors />} />
            <Route path="vendors/:id" element={<UserVendorDetails />} />
            <Route path="ratings" element={<UserRatingHistory />} />
            <Route path="requests" element={<UserRequests />} />
            <Route path="profile" element={<UserProfile />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
