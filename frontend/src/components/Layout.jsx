import { useContext, useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="md:hidden bg-gray-800 text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">SV&SMS</h1>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded hover:bg-gray-700"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:fixed inset-y-0 left-0 w-64 bg-gray-800 text-white z-50 transition-transform duration-300`}>
        <div className="p-6 h-full flex flex-col">
          <div className="hidden md:block">
            <h1 className="text-2xl font-bold mb-8">SV&SMS</h1>
          </div>
          <nav className="space-y-2 flex-1">
            <Link
              to="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              Dashboard
            </Link>
            <Link
              to="/vendors"
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              Vendors
            </Link>
            <Link
              to="/vendors/add"
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              Add Vendor
            </Link>
            <Link
              to="/performance"
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              Performance Metrics
            </Link>
            {(user?.role === 'admin' || user?.role === 'superadmin') && (
              <Link
                to="/audit"
                onClick={() => setSidebarOpen(false)}
                className="block px-4 py-2 rounded hover:bg-gray-700 transition"
              >
                Audit Logs
              </Link>
            )}
            {(user?.role === 'admin' || user?.role === 'superadmin') && (
              <Link
                to="/requests"
                onClick={() => setSidebarOpen(false)}
                className="block px-4 py-2 rounded hover:bg-gray-700 transition"
              >
                Supplier Requests
              </Link>
            )}
            {user?.role === 'superadmin' && (
              <Link
                to="/users"
                onClick={() => setSidebarOpen(false)}
                className="block px-4 py-2 rounded hover:bg-gray-700 transition"
              >
                User Management
              </Link>
            )}
          </nav>
          <div className="border-t border-gray-700 pt-6">
            <div className="mb-4">
              <p className="text-sm text-gray-400">Logged in as</p>
              <p className="font-semibold">{user?.email}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full px-4 py-2 bg-red-600 rounded hover:bg-red-700 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="md:ml-64">
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Layout;

