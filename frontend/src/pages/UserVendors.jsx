import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import Toast from '../components/Toast';

const UserVendors = () => {
  const { user } = useContext(AuthContext);
  const [vendors, setVendors] = useState([]);
  const [userRequests, setUserRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  useEffect(() => {
    if (user) {
      fetchVendors();
      fetchUserRequests();
    }
  }, [user, search]);

  const fetchVendors = async () => {
    try {
      const url = search
        ? `http://localhost:5000/api/vendors?search=${encodeURIComponent(search)}`
        : 'http://localhost:5000/api/vendors';
      const response = await axios.get(url);
      // Filter to show only Active vendors for users
      const activeVendors = response.data.filter(v => v.status === 'Active');
      setVendors(activeVendors);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        'http://localhost:5000/api/requests/user/my-requests',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      setUserRequests(response.data);
    } catch (error) {
      console.error('Error fetching requests:', error);
    }
  };

  const getRequestStatus = (vendorId) => {
    const request = userRequests.find(r => r.vendorId._id === vendorId);
    return request ? request.status : null;
  };

  const handleRequestClick = (vendor) => {
    setSelectedVendor(vendor);
    setRequestMessage('');
    setShowRequestModal(true);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/requests',
        {
          vendorId: selectedVendor._id,
          requestMessage: requestMessage
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setToastMessage('Supplier request submitted successfully!');
      setToastType('success');
      setShowToast(true);
      setShowRequestModal(false);
      fetchUserRequests(); // Refresh requests
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to submit request');
      setToastType('error');
      setShowToast(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setShowToast(false)}
        />
      )}
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Suppliers & Vendors
          </h1>
          <p className="text-lg text-gray-600">
            View and rate our network of trusted partners
          </p>
        </div>

        <div className="mb-8">
          <input
            type="text"
            placeholder="Search suppliers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-md mx-auto block px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
        </div>

        {vendors.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No suppliers found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.map((vendor) => (
              <div
                key={vendor._id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {vendor.companyName}
                </h3>
                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <p>
                    <span className="font-medium">Contact:</span> {vendor.contactPerson}
                  </p>
                  <p>
                    <span className="font-medium">Email:</span> {vendor.email}
                  </p>
                  <p>
                    <span className="font-medium">Phone:</span> {vendor.phone}
                  </p>
                  <p>
                    <span className="font-medium">Address:</span> {vendor.address}
                  </p>
                </div>

                {vendor.performanceMetrics && (
                  <div className="border-t pt-4 mt-4 mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2">Performance</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">Delivery:</span>
                        <span className="ml-2 font-semibold text-green-600">
                          {vendor.performanceMetrics.onTimeDelivery || 0}%
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Rating:</span>
                        <span className="ml-2 font-semibold text-blue-600">
                          {vendor.performanceMetrics.qualityRating || 0}/5
                        </span>
                      </div>
                    </div>
                    {vendor.performanceMetrics.totalRatings && (
                      <p className="text-xs text-gray-500 mt-2">
                        Based on {vendor.performanceMetrics.totalRatings} user rating(s)
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t space-y-2">
                  {getRequestStatus(vendor._id) === 'pending' && (
                    <div className="text-center py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium mb-2">
                      Request Pending
                    </div>
                  )}
                  {getRequestStatus(vendor._id) === 'approved' && (
                    <div className="text-center py-2 bg-green-100 text-green-800 rounded text-sm font-medium mb-2">
                      Request Approved ✓
                    </div>
                  )}
                  {getRequestStatus(vendor._id) === 'rejected' && (
                    <div className="text-center py-2 bg-red-100 text-red-800 rounded text-sm font-medium mb-2">
                      Request Rejected
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/user/vendors/${vendor._id}`}
                      className="text-center bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition text-sm"
                    >
                      View & Rate
                    </Link>
                    {!getRequestStatus(vendor._id) && (
                      <button
                        onClick={() => handleRequestClick(vendor)}
                        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition text-sm"
                      >
                        Request
                      </button>
                    )}
                    {getRequestStatus(vendor._id) === 'pending' && (
                      <button
                        disabled
                        className="bg-gray-400 text-white px-4 py-2 rounded cursor-not-allowed text-sm"
                      >
                        Requested
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Request Modal */}
      {showRequestModal && selectedVendor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Request Supplier</h2>
            <p className="text-gray-600 mb-4">
              You are requesting to acquire services from <strong>{selectedVendor.companyName}</strong>
            </p>
            <form onSubmit={handleSubmitRequest}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add any additional information about your request..."
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserVendors;

