import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If adminOnly is true, only allow superadmin/admin/staff
  if (adminOnly && user.role !== 'superadmin' && user.role !== 'admin' && user.role !== 'staff') {
    return <Navigate to="/user/vendors" replace />;
  }

  // If user is regular user, redirect to user portal
  if (!adminOnly && user.role === 'user') {
    return <Navigate to="/user/vendors" replace />;
  }

  return children;
};

export default ProtectedRoute;

