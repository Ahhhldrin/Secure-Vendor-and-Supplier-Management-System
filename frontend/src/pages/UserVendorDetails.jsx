import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import Toast from '../components/Toast';
import ProtectedRoute from '../components/ProtectedRoute';

const UserVendorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  const [formData, setFormData] = useState({
    onTimeDelivery: 3,
    qualityRating: 3,
    communication: 3,
    valueForMoney: 3,
    overallRating: 3,
    comments: '',
    responseTime: 0
  });

  useEffect(() => {
    if (user) {
      fetchVendor();
      fetchUserRating();
    }
  }, [id, user]);

  const fetchVendor = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/vendors/${id}`);
      setVendor(response.data);
    } catch (error) {
      console.error('Error fetching vendor:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRating = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/ratings/${id}`);
      if (response.data.rating) {
        setRating(response.data.rating);
        setFormData({
          onTimeDelivery: response.data.rating.onTimeDelivery,
          qualityRating: response.data.rating.qualityRating,
          communication: response.data.rating.communication,
          valueForMoney: response.data.rating.valueForMoney,
          overallRating: response.data.rating.overallRating,
          comments: response.data.rating.comments || '',
          responseTime: response.data.rating.responseTime || 0
        });
      }
    } catch (error) {
      console.error('Error fetching rating:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'comments' ? value : parseFloat(value)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post(`http://localhost:5000/api/ratings/${id}`, formData);
      setToastMessage(rating ? 'Rating updated successfully!' : 'Rating submitted successfully!');
      setToastType('success');
      setShowToast(true);
      fetchUserRating();
      fetchVendor(); // Refresh vendor to get updated metrics
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to submit rating');
      setToastType('error');
      setShowToast(true);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStarRating = (name, value, label) => {
    return (
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} *
        </label>
        <div className="flex items-center space-x-2">
          <input
            type="range"
            name={name}
            min="1"
            max="5"
            step="1"
            value={value}
            onChange={handleChange}
            className="flex-1"
          />
          <div className="flex items-center space-x-1 min-w-[120px]">
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                className={`text-2xl ${
                  star <= value ? 'text-yellow-400' : 'text-gray-300'
                }`}
              >
                ★
              </span>
            ))}
            <span className="ml-2 text-sm font-semibold text-gray-700">
              {value}/5
            </span>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!vendor) {
    return <div className="text-center py-12">Vendor not found</div>;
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
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            to="/user/vendors"
            className="text-blue-600 hover:text-blue-800 text-sm"
          >
            ← Back to Vendors
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {vendor.companyName}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Contact Person:</span>
              <p className="text-gray-900">{vendor.contactPerson}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Email:</span>
              <p className="text-gray-900">{vendor.email}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Phone:</span>
              <p className="text-gray-900">{vendor.phone}</p>
            </div>
            <div>
              <span className="font-medium text-gray-700">Address:</span>
              <p className="text-gray-900">{vendor.address}</p>
            </div>
          </div>

          {vendor.performanceMetrics && (
            <div className="mt-6 pt-6 border-t">
              <h2 className="text-xl font-semibold mb-4">Current Performance Metrics</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">On-Time Delivery</p>
                  <p className="text-2xl font-bold text-green-600">
                    {vendor.performanceMetrics.onTimeDelivery || 0}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Quality Rating</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {vendor.performanceMetrics.qualityRating || 0}/5
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Response Time</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {vendor.performanceMetrics.responseTime || 0}h
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Ratings</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {vendor.performanceMetrics.totalRatings || 0}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {rating ? 'Update Your Rating' : 'Rate This Supplier'}
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            Your ratings help improve supplier performance tracking. Please rate based on your experience.
          </p>

          <form onSubmit={handleSubmit}>
            {renderStarRating('onTimeDelivery', formData.onTimeDelivery, 'On-Time Delivery')}
            {renderStarRating('qualityRating', formData.qualityRating, 'Quality of Service')}
            {renderStarRating('communication', formData.communication, 'Communication')}
            {renderStarRating('valueForMoney', formData.valueForMoney, 'Value for Money')}
            {renderStarRating('overallRating', formData.overallRating, 'Overall Rating')}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Response Time (hours)
              </label>
              <input
                type="number"
                name="responseTime"
                value={formData.responseTime}
                onChange={handleChange}
                min="0"
                step="0.5"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 24 for 24 hours"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comments (Optional)
              </label>
              <textarea
                name="comments"
                value={formData.comments}
                onChange={handleChange}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Share your experience with this supplier..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
            >
              {submitting ? 'Submitting...' : rating ? 'Update Rating' : 'Submit Rating'}
            </button>
          </form>

          {rating && (
            <div className="mt-6 pt-6 border-t">
              <p className="text-sm text-gray-600">
                You submitted this rating on {new Date(rating.createdAt).toLocaleDateString()}
                {rating.updatedAt && rating.updatedAt !== rating.createdAt && (
                  <span> (Last updated: {new Date(rating.updatedAt).toLocaleDateString()})</span>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserVendorDetails;

