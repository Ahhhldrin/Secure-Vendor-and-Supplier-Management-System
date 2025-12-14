import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../context/AuthContext';
import Toast from '../components/Toast';

// Component to handle authenticated image loading
const DocumentThumbnail = ({ vendorId, documentId, alt, className }) => {
  const [imageUrl, setImageUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let url = null;
    
    const fetchImage = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setLoading(false);
          return;
        }

        const response = await axios.get(
          `http://localhost:5000/api/uploads/${vendorId}/${documentId}`,
          {
            responseType: 'blob',
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );
        const blob = new Blob([response.data]);
        url = window.URL.createObjectURL(blob);
        setImageUrl(url);
      } catch (error) {
        console.error('Error loading image:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchImage();

    // Cleanup blob URL on unmount or when dependencies change
    return () => {
      if (url) {
        window.URL.revokeObjectURL(url);
      }
    };
  }, [vendorId, documentId]);

  if (loading) {
    return (
      <div className={`${className} bg-gray-200 rounded flex items-center justify-center`}>
        <span className="text-xs text-gray-400">Loading...</span>
      </div>
    );
  }

  if (!imageUrl) {
    return (
      <div className={`${className} bg-gray-200 rounded flex items-center justify-center`}>
        <span className="text-xs text-gray-400">Error</span>
      </div>
    );
  }

  return <img src={imageUrl} alt={alt} className={className} />;
};

const VendorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('Other');
  const [isSecure, setIsSecure] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  useEffect(() => {
    fetchVendor();
  }, [id]);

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

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) {
      return;
    }

    try {
      await axios.delete(`http://localhost:5000/api/vendors/${id}`);
      setToastMessage('Vendor deleted successfully!');
      setToastType('success');
      setShowToast(true);
      setTimeout(() => {
        navigate('/vendors');
      }, 1000);
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to delete vendor');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleFileUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('document', file);
    formData.append('documentType', documentType);
    formData.append('isSecure', isSecure);

    setUploading(true);
    try {
      await axios.post(`http://localhost:5000/api/uploads/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setToastMessage('File uploaded successfully!');
      setToastType('success');
      setShowToast(true);
      setFile(null);
      setDocumentType('Other');
      setIsSecure(false);
      fetchVendor();
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to upload file');
      setToastType('error');
      setShowToast(true);
    } finally {
      setUploading(false);
    }
  };

  const handleArchive = async () => {
    const reason = window.prompt('Please provide a reason for archiving:');
    if (!reason) return;

    try {
      await axios.put(`http://localhost:5000/api/vendors/${id}/archive`, { reason });
      setToastMessage('Vendor archived successfully!');
      setToastType('success');
      setShowToast(true);
      fetchVendor();
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to archive vendor');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleActivate = async () => {
    try {
      await axios.put(`http://localhost:5000/api/vendors/${id}/activate`);
      setToastMessage('Vendor activated successfully!');
      setToastType('success');
      setShowToast(true);
      fetchVendor();
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to activate vendor');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleDeleteDocument = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      await axios.delete(`http://localhost:5000/api/uploads/${id}/${documentId}`);
      setToastMessage('Document deleted successfully!');
      setToastType('success');
      setShowToast(true);
      fetchVendor();
    } catch (error) {
      setToastMessage(error.response?.data?.message || 'Failed to delete document');
      setToastType('error');
      setShowToast(true);
    }
  };

  const handleViewDocument = async (documentId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setToastMessage('Please log in to view documents');
        setToastType('error');
        setShowToast(true);
        return;
      }

      console.log('Fetching document:', documentId, 'for vendor:', id);
      const response = await axios.get(
        `http://localhost:5000/api/uploads/${id}/${documentId}`,
        {
          responseType: 'blob',
          headers: {
            Authorization: `Bearer ${token}`
          },
          validateStatus: function (status) {
            // Don't throw error for any status, we'll handle it manually
            return status >= 200 && status < 500;
          }
        }
      );
      
      console.log('Response received:', response.status, response.headers['content-type']);
      
      // Check if response status indicates an error
      if (response.status >= 400) {
        // Try to parse error message from blob
        try {
          const text = await response.data.text();
          const errorData = JSON.parse(text);
          console.error('Error response:', errorData);
          setToastMessage(errorData.message || 'Failed to view document');
          setToastType('error');
          setShowToast(true);
          return;
        } catch (e) {
          setToastMessage(`Error ${response.status}: Failed to view document`);
          setToastType('error');
          setShowToast(true);
          return;
        }
      }
      
      // Check if the response is actually an error JSON (sometimes errors come as blobs)
      if (response.data.type === 'application/json' || response.headers['content-type']?.includes('application/json')) {
        const text = await response.data.text();
        const errorData = JSON.parse(text);
        console.error('Error response:', errorData);
        setToastMessage(errorData.message || 'Failed to view document');
        setToastType('error');
        setShowToast(true);
        return;
      }
      
      // Get the document to determine filename
      const document = vendor.documents.find(d => d._id === documentId);
      const filename = document?.originalName || 'document';
      
      // Create a blob URL and open it in a new window
      const blob = new Blob([response.data], { type: response.data.type || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      
      // Try to open in new window
      const newWindow = window.open(url, '_blank');
      
      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        // Popup blocked, try downloading instead
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setToastMessage('Document downloaded (popup was blocked)');
        setToastType('success');
        setShowToast(true);
        // Revoke URL after download
        setTimeout(() => window.URL.revokeObjectURL(url), 100);
      } else {
        // Successfully opened, don't revoke URL yet
        console.log('Document opened in new window');
      }
      
    } catch (error) {
      console.error('Error viewing document:', error);
      
      // Try to extract error message from blob response if it's an error
      if (error.response && error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          setToastMessage(errorData.message || 'Failed to view document');
        } catch (e) {
          setToastMessage('Failed to view document');
        }
      } else {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to view document';
        setToastMessage(errorMessage);
      }
      setToastType('error');
      setShowToast(true);
    }
  };


  if (loading) {
    return <div className="text-center">Loading...</div>;
  }

  if (!vendor) {
    return <div className="text-center">Vendor not found</div>;
  }

  const isImage = (filename) => {
    return /\.(jpg|jpeg|png|gif)$/i.test(filename);
  };

  return (
    <div>
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setShowToast(false)}
        />
      )}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Vendor Details</h1>
        <div className="space-x-4">
          {(user?.role === 'admin' || user?.role === 'superadmin') && (
            <>
              <Link
                to={`/vendors/edit/${id}`}
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
              >
                Edit
              </Link>
              <button
                onClick={handleDelete}
                className="bg-red-600 text-white px-6 py-2 rounded hover:bg-red-700 transition"
              >
                Delete
              </button>
            </>
          )}
          <Link
            to="/vendors"
            className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700 transition"
          >
            Back to List
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Company Information</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-500">Company Name</label>
              <p className="text-gray-900">{vendor.companyName}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Contact Person</label>
              <p className="text-gray-900">{vendor.contactPerson}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Email</label>
              <p className="text-gray-900">{vendor.email}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Phone</label>
              <p className="text-gray-900">{vendor.phone}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Address</label>
              <p className="text-gray-900">{vendor.address}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Status</label>
              <div className="flex items-center space-x-2">
                <span
                  className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                    vendor.status === 'Active'
                      ? 'bg-green-100 text-green-800'
                      : vendor.status === 'Archived'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {vendor.status}
                </span>
                {vendor.status === 'Archived' && vendor.archiveReason && (
                  <span className="text-xs text-gray-500">({vendor.archiveReason})</span>
                )}
              </div>
            </div>
            {vendor.registrationDate && (
              <div>
                <label className="text-sm font-medium text-gray-500">Registration Date</label>
                <p className="text-gray-900">
                  {new Date(vendor.registrationDate).toLocaleDateString()}
                </p>
              </div>
            )}
            {vendor.notes && (
              <div>
                <label className="text-sm font-medium text-gray-500">Notes</label>
                <p className="text-gray-900">{vendor.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Documents</h2>
          {(user?.role === 'admin' || user?.role === 'superadmin') && (
            <div className="mb-4 space-y-2">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.gif"
                onChange={handleFileChange}
                className="w-full"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Contract">Contract</option>
                  <option value="Invoice">Invoice</option>
                  <option value="Certificate">Certificate</option>
                  <option value="Other">Other</option>
                </select>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={isSecure}
                    onChange={(e) => setIsSecure(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm">Secure Document</span>
                </label>
              </div>
              <button
                onClick={handleFileUpload}
                disabled={!file || uploading}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          )}
          <div className="space-y-2">
            {vendor.documents && vendor.documents.length > 0 ? (
              vendor.documents.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded"
                >
                  <div className="flex items-center space-x-3">
                    {isImage(doc.originalName) ? (
                      <DocumentThumbnail
                        vendorId={id}
                        documentId={doc._id}
                        alt={doc.originalName}
                        className="w-16 h-16 object-cover rounded"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                        <span className="text-xs text-gray-600">PDF</span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium">{doc.originalName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                      <div className="flex space-x-2 mt-1">
                        {doc.documentType && (
                          <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-800 rounded">
                            {doc.documentType}
                          </span>
                        )}
                        {doc.isSecure && (
                          <span className="text-xs px-2 py-0.5 bg-red-100 text-red-800 rounded">
                            🔒 Secure
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {doc.isSecure && (user?.role !== 'admin' && user?.role !== 'superadmin') ? (
                      <span className="text-xs text-red-600">Admin Only</span>
                    ) : (
                      <button
                        onClick={() => handleViewDocument(doc._id)}
                        className="text-blue-600 hover:text-blue-800 text-sm cursor-pointer"
                      >
                        View
                      </button>
                    )}
                    {(user?.role === 'admin' || user?.role === 'superadmin') && (
                      <button
                        onClick={() => handleDeleteDocument(doc._id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm">No documents uploaded</p>
            )}
          </div>
        </div>
      </div>

      {/* Contract Details */}
      {vendor.contractDetails && Object.keys(vendor.contractDetails).length > 0 && (
        <div className="mt-6 bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Contract Details</h2>
            {(user?.role === 'admin' || user?.role === 'superadmin') && (
              <Link
                to={`/vendors/edit/${id}`}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Edit Contract
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendor.contractDetails.contractNumber && (
              <div>
                <label className="text-sm font-medium text-gray-500">Contract Number</label>
                <p className="text-gray-900">{vendor.contractDetails.contractNumber}</p>
              </div>
            )}
            {vendor.contractDetails.contractType && (
              <div>
                <label className="text-sm font-medium text-gray-500">Contract Type</label>
                <p className="text-gray-900">{vendor.contractDetails.contractType}</p>
              </div>
            )}
            {vendor.contractDetails.contractStartDate && (
              <div>
                <label className="text-sm font-medium text-gray-500">Start Date</label>
                <p className="text-gray-900">
                  {new Date(vendor.contractDetails.contractStartDate).toLocaleDateString()}
                </p>
              </div>
            )}
            {vendor.contractDetails.contractEndDate && (
              <div>
                <label className="text-sm font-medium text-gray-500">End Date</label>
                <p className="text-gray-900">
                  {new Date(vendor.contractDetails.contractEndDate).toLocaleDateString()}
                </p>
              </div>
            )}
            {vendor.contractDetails.contractValue && (
              <div>
                <label className="text-sm font-medium text-gray-500">Contract Value</label>
                <p className="text-gray-900">
                  ${vendor.contractDetails.contractValue.toLocaleString()}
                </p>
              </div>
            )}
            {vendor.contractDetails.paymentTerms && (
              <div>
                <label className="text-sm font-medium text-gray-500">Payment Terms</label>
                <p className="text-gray-900">{vendor.contractDetails.paymentTerms}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      {vendor.performanceMetrics && (
        <div className="mt-6 bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Performance Metrics</h2>
            {(user?.role === 'admin' || user?.role === 'superadmin') && (
              <Link
                to={`/vendors/edit/${id}`}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Update Metrics
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-500">On-Time Delivery</label>
              <p className="text-2xl font-bold text-green-600">
                {vendor.performanceMetrics.onTimeDelivery || 0}%
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Quality Rating</label>
              <p className="text-2xl font-bold text-blue-600">
                {vendor.performanceMetrics.qualityRating || 0}/5
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Response Time</label>
              <p className="text-2xl font-bold text-purple-600">
                {vendor.performanceMetrics.responseTime || 0}h
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-500">Total Orders</label>
              <p className="text-2xl font-bold text-orange-600">
                {vendor.performanceMetrics.totalOrders || 0}
              </p>
            </div>
            {vendor.performanceMetrics.totalOrders > 0 && (
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-500">Completion Rate</label>
                <p className="text-2xl font-bold text-indigo-600">
                  {Math.round(
                    (vendor.performanceMetrics.completedOrders /
                      vendor.performanceMetrics.totalOrders) *
                      100
                  )}
                  %
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Archive/Activate Actions */}
      {user?.role === 'admin' && (
        <div className="mt-6 bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Actions</h2>
          <div className="flex space-x-4">
            {vendor.status === 'Archived' ? (
              <button
                onClick={handleActivate}
                className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 transition"
              >
                Activate Vendor
              </button>
            ) : (
              <button
                onClick={handleArchive}
                className="bg-yellow-600 text-white px-6 py-2 rounded hover:bg-yellow-700 transition"
              >
                Archive Vendor
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDetails;

