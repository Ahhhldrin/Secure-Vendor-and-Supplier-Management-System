import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const PerformanceMetrics = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('delivery'); // delivery, rating, orders

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/vendors');
      setVendors(response.data);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  const sortedVendors = [...vendors].sort((a, b) => {
    const metricsA = a.performanceMetrics || {};
    const metricsB = b.performanceMetrics || {};

    switch (sortBy) {
      case 'delivery':
        return (metricsB.onTimeDelivery || 0) - (metricsA.onTimeDelivery || 0);
      case 'rating':
        return (metricsB.qualityRating || 0) - (metricsA.qualityRating || 0);
      case 'orders':
        return (metricsB.totalOrders || 0) - (metricsA.totalOrders || 0);
      default:
        return 0;
    }
  });

  const getPerformanceColor = (value, max) => {
    const percentage = (value / max) * 100;
    if (percentage >= 80) return 'text-green-600 bg-green-100';
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  if (loading) {
    return <div className="text-center">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Supplier Performance Metrics</h1>
        <div className="flex space-x-4">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="delivery">Sort by Delivery</option>
            <option value="rating">Sort by Rating</option>
            <option value="orders">Sort by Orders</option>
          </select>
          <Link
            to="/vendors"
            className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700 transition"
          >
            Back to Vendors
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Average On-Time Delivery</h3>
          <p className="text-3xl font-bold text-blue-600">
            {vendors.length > 0
              ? Math.round(
                  vendors.reduce(
                    (sum, v) => sum + (v.performanceMetrics?.onTimeDelivery || 0),
                    0
                  ) / vendors.length
                )
              : 0}
            %
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Average Quality Rating</h3>
          <p className="text-3xl font-bold text-green-600">
            {vendors.length > 0
              ? (
                  vendors.reduce(
                    (sum, v) => sum + (v.performanceMetrics?.qualityRating || 0),
                    0
                  ) / vendors.length
                ).toFixed(1)
              : 0}
            /5
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Total Orders</h3>
          <p className="text-3xl font-bold text-purple-600">
            {vendors.reduce((sum, v) => sum + (v.performanceMetrics?.totalOrders || 0), 0)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Supplier
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  On-Time Delivery
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quality Rating
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Response Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Completion Rate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedVendors.map((vendor) => {
                const metrics = vendor.performanceMetrics || {};
                const completionRate =
                  metrics.totalOrders > 0
                    ? Math.round((metrics.completedOrders / metrics.totalOrders) * 100)
                    : 0;

                return (
                  <tr key={vendor._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {vendor.companyName}
                        </div>
                        <div className="text-sm text-gray-500">{vendor.contactPerson}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPerformanceColor(
                          metrics.onTimeDelivery || 0,
                          100
                        )}`}
                      >
                        {metrics.onTimeDelivery || 0}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-900">
                          {metrics.qualityRating || 0}/5
                        </span>
                        <div className="ml-2 w-24 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${((metrics.qualityRating || 0) / 5) * 100}%`
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {metrics.responseTime ? `${metrics.responseTime}h` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {metrics.totalOrders || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPerformanceColor(
                          completionRate,
                          100
                        )}`}
                      >
                        {completionRate}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Link
                        to={`/vendors/${vendor._id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PerformanceMetrics;

