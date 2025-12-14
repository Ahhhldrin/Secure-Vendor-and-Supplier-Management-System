import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import Toast from '../components/Toast';

const UserRatingHistory = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');
  const [stats, setStats] = useState({
    totalRatings: 0,
    averageRating: 0
  });

  useEffect(() => {
    if (user) {
      fetchRatings();
    }
  }, [user]);

  const fetchRatings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        'http://localhost:5000/api/ratings/user/my-ratings',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const ratingsData = response.data;
      setRatings(ratingsData);

      // Calculate stats
      const totalRatings = ratingsData.length;
      const averageRating = totalRatings > 0
        ? (ratingsData.reduce((sum, r) => sum + r.overallRating, 0) / totalRatings).toFixed(1)
        : 0;

      setStats({
        totalRatings,
        averageRating
      });
    } catch (error) {
      console.error('Error fetching ratings:', error);
      setToastMessage('Failed to load ratings');
      setToastType('error');
      setShowToast(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (ratingId, vendorName) => {
    if (!window.confirm(`Are you sure you want to delete your rating for ${vendorName}?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `http://localhost:5000/api/ratings/${ratingId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setToastMessage('Rating deleted successfully');
      setToastType('success');
      setShowToast(true);
      fetchRatings(); // Refresh the list
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to delete rating');
      setToastType('error');
      setShowToast(true);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`text-lg ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            }`}
          >
            ★
          </span>
        ))}
      </div>
    );
  };

  const getRatingBreakdown = (rating) => {
    return [
      { label: 'On-Time Delivery', value: rating.onTimeDelivery },
      { label: 'Quality', value: rating.qualityRating },
      { label: 'Communication', value: rating.communication },
      { label: 'Value for Money', value: rating.valueForMoney },
      { label: 'Overall', value: rating.overallRating }
    ];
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
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Ratings</h1>
          <p className="text-lg text-gray-600">View and manage all your supplier ratings</p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-sm font-medium text-gray-600">Total Ratings</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalRatings}</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-sm font-medium text-gray-600">Average Rating</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {stats.averageRating > 0 ? stats.averageRating : 'N/A'}
            </p>
          </div>
        </div>

        {/* Ratings List */}
        {ratings.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No ratings yet</h3>
            <p className="mt-1 text-sm text-gray-500">Start rating suppliers to see them here.</p>
            <div className="mt-6">
              <Link
                to="/user/vendors"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Browse Suppliers
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {ratings.map((rating) => (
              <div
                key={rating._id}
                className="bg-white rounded-lg shadow-md p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <Link
                        to={`/user/vendors/${rating.vendorId._id}`}
                        className="text-xl font-semibold text-gray-900 hover:text-blue-600"
                      >
                        {rating.vendorId?.companyName || 'Unknown Vendor'}
                      </Link>
                      <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-500">
                          {new Date(rating.createdAt).toLocaleDateString()}
                        </span>
                        {rating.updatedAt && rating.updatedAt !== rating.createdAt && (
                          <span className="text-xs text-gray-400">
                            (Updated: {new Date(rating.updatedAt).toLocaleDateString()})
                          </span>
                        )}
                      </div>
                    </div>

                    {rating.vendorId?.contactPerson && (
                      <p className="text-sm text-gray-600 mb-4">
                        Contact: {rating.vendorId.contactPerson}
                      </p>
                    )}

                    {/* Overall Rating */}
                    <div className="mb-4">
                      <div className="flex items-center space-x-4">
                        <span className="text-sm font-medium text-gray-700">Overall Rating:</span>
                        {renderStars(rating.overallRating)}
                        <span className="text-sm text-gray-600">{rating.overallRating}/5</span>
                      </div>
                    </div>

                    {/* Rating Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {getRatingBreakdown(rating).map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{item.label}:</span>
                          <div className="flex items-center space-x-2">
                            {renderStars(item.value)}
                            <span className="text-sm font-medium text-gray-900 w-8">
                              {item.value}/5
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Response Time */}
                    {rating.responseTime > 0 && (
                      <div className="mb-4">
                        <span className="text-sm text-gray-600">Response Time: </span>
                        <span className="text-sm font-medium text-gray-900">
                          {rating.responseTime} hours
                        </span>
                      </div>
                    )}

                    {/* Comments */}
                    {rating.comments && (
                      <div className="mb-4 p-3 bg-gray-50 rounded-md">
                        <p className="text-sm text-gray-700">{rating.comments}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <Link
                    to={`/user/vendors/${rating.vendorId._id}`}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition text-sm"
                  >
                    Edit Rating
                  </Link>
                  <button
                    onClick={() => handleDelete(rating._id, rating.vendorId?.companyName || 'this vendor')}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserRatingHistory;

