import { useState, useEffect } from 'react';
import axios from 'axios';

const PublicVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVendors();
  }, [search]);

  const fetchVendors = async () => {
    try {
      const url = search
        ? `http://localhost:5000/api/vendors/public?search=${encodeURIComponent(search)}`
        : 'http://localhost:5000/api/vendors/public';
      const response = await axios.get(url);
      setVendors(response.data);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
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
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Our Suppliers & Vendors
          </h1>
          <p className="text-lg text-gray-600">
            Explore our network of trusted partners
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
                  <div className="border-t pt-4 mt-4">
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
                  </div>
                )}

                {vendor.contractDetails?.contractType && (
                  <div className="mt-4 pt-4 border-t">
                    <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                      {vendor.contractDetails.contractType} Contract
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicVendors;

