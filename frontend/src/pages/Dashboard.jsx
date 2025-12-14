import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalVendors: 0,
    activeVendors: 0,
    inactiveVendors: 0,
    totalRatings: 0,
    averageRating: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/vendors');
      const vendors = response.data;
      const totalRatings = vendors.reduce((sum, v) => sum + (v.performanceMetrics?.totalRatings || 0), 0);
      const ratingsWithValue = vendors.filter(v => v.performanceMetrics?.qualityRating > 0);
      const averageRating = ratingsWithValue.length > 0
        ? (ratingsWithValue.reduce((sum, v) => sum + (v.performanceMetrics?.qualityRating || 0), 0) / ratingsWithValue.length).toFixed(1)
        : 0;
      
      setStats({
        totalVendors: vendors.length,
        activeVendors: vendors.filter(v => v.status === 'Active').length,
        inactiveVendors: vendors.filter(v => v.status === 'Inactive').length,
        totalRatings: totalRatings,
        averageRating: averageRating
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center">Loading...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Total Vendors</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalVendors}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Active Vendors</h3>
          <p className="text-3xl font-bold text-green-600">{stats.activeVendors}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Inactive Vendors</h3>
          <p className="text-3xl font-bold text-red-600">{stats.inactiveVendors}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Total Ratings</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.totalRatings}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-gray-600 text-sm font-medium mb-2">Average Rating</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.averageRating}/5</p>
        </div>
      </div>
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="space-x-4">
          <Link
            to="/vendors/add"
            className="inline-block bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
          >
            Add New Vendor
          </Link>
          <Link
            to="/vendors"
            className="inline-block bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700 transition"
          >
            View All Vendors
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

