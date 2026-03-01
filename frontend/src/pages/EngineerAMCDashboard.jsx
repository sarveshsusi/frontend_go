import React, { useState, useEffect, useContext } from 'react';
import { Calendar, Upload, CheckCircle, AlertCircle, Clock, X, Download, Image as ImageIcon, ChevronDown } from 'lucide-react';
import api from '../api/axios';
import FormModal from '../components/FormModal/FormModal';
import { ToastContext } from '../components/toast/toastContext';

export default function EngineerAMCDashboard() {
  const toast = useContext(ToastContext);
  const [amcs, setAMCs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [expandedQuarters, setExpandedQuarters] = useState({});
  const [completeForm, setCompleteForm] = useState({
    visitDate: new Date().toISOString().split('T')[0],
  });
  const [uploadForm, setUploadForm] = useState({
    image: null,
    description: '',
  });
  const [uploadingProof, setUploadingProof] = useState(false);

  useEffect(() => {
    fetchMyAMCs();
  }, []);

  const fetchMyAMCs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/support/amc-assignments');
      const amcData = response.data || [];
      setAMCs(amcData);
      
      // Close all quarters by default (empty object means all quarters collapsed)
      setExpandedQuarters({});
      
      setError(null);
    } catch (err) {
      console.error('Error fetching AMCs:', err);
      setError('Failed to load your AMC assignments');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkCompleteClick = (visit) => {
    if (!visit.proofs || visit.proofs.length === 0) {
      toast?.showToast('Please upload at least one image before marking as complete', 'error');
      return;
    }

    const hasComment = visit.proofs.some(p => p.description && p.description.trim().length > 0);
    if (!hasComment) {
      toast?.showToast('Please add a comment/description to at least one image before marking as complete', 'error');
      return;
    }

    setSelectedVisit(visit);
    setShowCompleteModal(true);
  };

  const handleCompleteVisit = async (e) => {
    e.preventDefault();
    if (!selectedVisit) return;

    try {
      // Convert date string to ISO 8601 format with time
      const visitDateTime = new Date(`${completeForm.visitDate}T00:00:00Z`).toISOString();

      await api.put(`/support/amc-visits/${selectedVisit.id}/complete`, {
        visit_date: visitDateTime,
      });

      setShowCompleteModal(false);
      setCompleteForm({
        visitDate: new Date().toISOString().split('T')[0],
      });
      setSelectedVisit(null);

      toast?.showToast('Visit marked as complete! Now please upload proof images.', 'success');
      await fetchMyAMCs();
    } catch (err) {
      console.error('Error completing visit:', err);
      toast?.showToast('Failed to complete visit: ' + (err.response?.data?.error || err.message), 'error');
    }
  };

  const handleUploadProof = async (e) => {
    e.preventDefault();

    if (!selectedVisit || !uploadForm.image) {
      toast?.showToast('Please select an image', 'error');
      return;
    }

    try {
      setUploadingProof(true);

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(uploadForm.image.type)) {
        toast?.showToast('Only JPEG, PNG, WebP, and GIF allowed', 'error');
        return;
      }

      // Validate file size (1MB max - backend enforces this)
      if (uploadForm.image.size > 1 * 1024 * 1024) {
        toast?.showToast('File too large (max 1MB)', 'error');
        return;
      }

      // Create FormData for upload to backend (S3)
      const formData = new FormData();
      formData.append('file', uploadForm.image);

      console.log("Uploading AMC image to backend S3...");

      // Upload to backend (S3 with compression)
      const uploadRes = await api.post(
        '/upload/proof',
        formData
      );

      const imageUrl = uploadRes.data.url;
      console.log("AMC image uploaded successfully:", imageUrl);

      // Save URL to backend
      await api.post(`/support/amc-visits/${selectedVisit.id}/proofs`, {
        image_url: imageUrl,
        description: uploadForm.description,
      });

      setShowUploadModal(false);
      setUploadForm({
        image: null,
        description: '',
      });

      toast?.showToast('Proof uploaded successfully!', 'success');
      await fetchMyAMCs();
    } catch (err) {
      console.error('Error uploading proof:', err);
      const errorMsg = err.response?.data?.message || err.response?.data?.error || err.message;
      toast?.showToast('Failed to upload proof: ' + errorMsg, 'error');
    } finally {
      setUploadingProof(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-gray-50 text-gray-800 border-gray-300';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'overdue':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  // Validate before marking as complete - ensure image and comment are present
  const validateVisitCompletion = (visit) => {
    if (!visit) return false;
    const hasImage = visit.proofs && visit.proofs.length > 0;
    const hasComment = visit.proofs && visit.proofs.some(p => p.description && p.description.trim().length > 0);
    
    return hasImage && hasComment;
  };

  const getQuarterLabel = (visit) => {
    const start = new Date(visit.quarter_start_date);
    const end = new Date(visit.quarter_end_date);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const startMonth = months[start.getMonth()];
    const endMonth = months[end.getMonth()];
    const year = start.getFullYear();
    const quarter = Math.floor(start.getMonth() / 3) + 1;
    return `Q${quarter} (${startMonth}-${endMonth}) ${year}`;
  };

  const isVisitUpcoming = (visit) => {
    const visitDate = new Date(visit.visit_scheduled_for);
    const today = new Date();
    const daysUntil = Math.ceil((visitDate - today) / (1000 * 60 * 60 * 24));
    return daysUntil <= 7 && daysUntil >= 0;
  };

  const getUpcomingCount = () => {
    let count = 0;
    amcs.forEach((amc) => {
      amc.visits?.forEach((visit) => {
        if (isVisitUpcoming(visit) && visit.status === 'pending') {
          count++;
        }
      });
    });
    return count;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-3 sm:p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header Skeleton */}
          <div className="mb-8 space-y-3">
            <div className="h-10 w-64 bg-linear-to-r from-slate-300 to-slate-200 rounded animate-pulse" />
            <div className="h-5 w-96 bg-linear-to-r from-slate-200 to-slate-100 rounded animate-pulse" />
          </div>

          {/* Stats Skeleton - Responsive Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow-md p-4 border-l-4 border-slate-300 animate-pulse">
                <div className="h-4 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded mb-2" />
                <div className="h-8 w-20 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
              </div>
            ))}
          </div>

          {/* AMC Cards Skeleton */}
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse">
                {/* Card Header Skeleton */}
                <div className="bg-linear-to-r from-blue-50 to-blue-100 px-4 sm:px-6 py-4 border-b border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                    <div className="flex-1 space-y-2">
                      <div className="h-6 w-48 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                      <div className="space-y-1">
                        <div className="h-4 w-40 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                        <div className="h-4 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                      </div>
                    </div>
                    <div className="hidden sm:block space-y-2">
                      <div className="h-4 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                      <div className="h-6 w-24 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                    </div>
                  </div>
                </div>

                {/* Notes Section Skeleton */}
                <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
                  <div className="h-4 w-16 bg-linear-to-r from-slate-200 to-slate-100 rounded mb-2" />
                  <div className="space-y-1">
                    <div className="h-3 w-full bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                    <div className="h-3 w-5/6 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                  </div>
                </div>

                {/* Quarterly Visits Section Skeleton */}
                <div className="px-4 sm:px-6 py-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-5 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                    <div className="h-8 w-24 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                  </div>

                  {/* Quarterly Items Skeleton */}
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="bg-slate-50 rounded-lg p-4 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                          <div className="h-5 w-40 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                          <div className="h-5 w-24 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="h-4 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                          <div className="h-4 w-32 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                        </div>
                        <div className="h-4 w-20 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const upcomingCount = getUpcomingCount();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My AMC Assignments</h1>
          <p className="text-gray-600 mt-2">Complete quarterly site visits and upload proof images</p>
        </div>

        {/* Stats */}
        {amcs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow-md p-4 border-l-4 border-blue-500">
              <p className="text-gray-600 text-sm">Active AMCs</p>
              <p className="text-3xl font-bold text-blue-600">{amcs.length}</p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-4 border-l-4 border-yellow-500">
              <p className="text-gray-600 text-sm">Upcoming Visits (Next 7 days)</p>
              <p className="text-3xl font-bold text-yellow-600">{upcomingCount}</p>
            </div>

            <div className="bg-white rounded-lg shadow-md p-4 border-l-4 border-green-500">
              <p className="text-gray-600 text-sm">Total Visits</p>
              <p className="text-3xl font-bold text-green-600">
                {amcs.reduce((sum, amc) => sum + (amc.visits?.length || 0), 0)}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg flex items-center gap-2">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {/* AMC List */}
        {amcs && amcs.length > 0 ? (
          <div className="space-y-6">
            {amcs.map((amc) => (
              <div key={amc.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                {/* AMC Header */}
                <div className="bg-blue-50 p-4 border-l-4 border-blue-500">
                  <h2 className="text-xl font-bold text-gray-900">
                    {amc.customer_solution?.po_number} - {amc.customer_solution?.customer?.name}
                  </h2>
                  <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
                    <div>
                      <span className="text-gray-600">AMC Period:</span>
                      <p className="font-semibold">
                        {new Date(amc.amc_start_date).toLocaleDateString()} - {new Date(amc.amc_end_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-600">Progress:</span>
                      <p className="font-semibold">
                        {amc.visits?.filter(v => v.status === 'completed').length}/{amc.visits?.length || 0} Visits Complete
                      </p>
                    </div>
                  </div>
                  {amc.notes && (
                    <div className="mt-3 p-2 bg-blue-100 rounded text-sm text-blue-900">
                      <strong>Notes:</strong> {amc.notes}
                    </div>
                  )}
                </div>

                {/* Quarterly Visits */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                      <Calendar size={18} />
                      Quarterly Visits
                    </h3>
                    <button
                      onClick={() => setExpandedQuarters(prev => ({
                        ...prev,
                        [amc.id]: !prev[amc.id]
                      }))}
                      className="px-3 py-1.5 bg-blue-50 border-2 border-blue-300 hover:border-blue-400 hover:bg-blue-100 rounded-lg flex items-center justify-between transition-all duration-200 text-gray-900 font-semibold text-sm"
                    >
                      <span>
                        {expandedQuarters[amc.id] ? 'Hide Quarters ▲' : 'Show Quarters ▼'}
                      </span>
                      <ChevronDown 
                        size={14} 
                        className={`transform transition-transform duration-300 ml-2 ${expandedQuarters[amc.id] ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>

                  {amc.visits && amc.visits.length > 0 ? (
                    expandedQuarters[amc.id] && (
                      <div className="space-y-3">
                        {amc.visits.map((visit) => {
                          const isUpcoming = isVisitUpcoming(visit);
                          const isComplete = validateVisitCompletion(visit);
                          return (
                            <div
                              key={visit.id}
                              className={`border rounded-lg p-4 ${getStatusColor(visit.status)} ${isUpcoming && visit.status === 'pending' ? 'ring-2 ring-offset-2 ring-gray-400' : ''}`}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <p className="font-semibold">{getQuarterLabel(visit)}</p>
                                  <p className="text-sm mt-1">
                                    <Calendar size={14} className="inline mr-1" />
                                    Scheduled: {new Date(visit.visit_scheduled_for).toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <span className={`px-2 py-1 text-xs font-bold rounded-full block ${getStatusColor(visit.status)}`}>
                                    {visit.status?.toUpperCase()}
                                  </span>
                                  {isUpcoming && visit.status === 'pending' && (
                                    <div className="text-xs mt-1 text-orange-600 font-semibold flex items-center gap-1 justify-end">
                                      <Clock size={12} /> Due Soon
                                    </div>
                                  )}
                                </div>
                              </div>

                              {visit.status === 'completed' && (
                                <div className="mb-3 p-2 bg-opacity-20 rounded text-sm flex items-center gap-2">
                                  <CheckCircle size={16} />
                                  Completed: {new Date(visit.visit_date).toLocaleDateString()}
                                </div>
                              )}

                              {visit.status === 'pending' && (
                                <div className="grid grid-cols-2 gap-2 mt-3">
                                  <button
                                    onClick={() => handleMarkCompleteClick(visit)}
                                    disabled={!isComplete}
                                    className={`px-3 py-2 text-white text-sm rounded transition flex items-center justify-center gap-1 font-medium ${
                                      isComplete
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : 'bg-gray-400 cursor-not-allowed opacity-50'
                                    }`}
                                    title={!isComplete ? 'Upload image and add comment first' : 'Mark this visit as complete'}
                                  >
                                    <CheckCircle size={14} />
                                    Mark Complete
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedVisit(visit);
                                      setShowUploadModal(true);
                                    }}
                                    className="px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition flex items-center justify-center gap-1 font-medium"
                                  >
                                    <Upload size={14} />
                                    Upload Proof
                                  </button>
                                </div>
                              )}

                              {(visit.status === 'completed' || visit.proofs?.length > 0) && (
                                <div className="mt-3 pt-3 border-t border-opacity-30">
                                  <p className="text-xs font-semibold mb-2 flex items-center gap-1">
                                    <ImageIcon size={14} /> Proofs: {visit.proofs?.length || 0}
                                  </p>
                                  {visit.proofs && visit.proofs.length > 0 && (
                                    <>
                                      {/* Image Grid */}
                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                                        {visit.proofs.map((proof) => (
                                          <div
                                            key={proof.id}
                                            className="relative rounded overflow-hidden border-2 border-gray-300 hover:border-blue-500 transition-all cursor-pointer bg-gray-100 h-20"
                                            onClick={() => setSelectedImage(proof)}
                                          >
                                            <img
                                              src={proof.image_path}
                                              alt={proof.description || "Proof"}
                                              className="w-full h-full object-cover hover:opacity-75 transition-opacity"
                                              onError={(e) => {
                                                e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23f3f4f6' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-family='system-ui' font-size='8'%3ENo image%3C/text%3E%3C/svg%3E";
                                              }}
                                            />
                                          </div>
                                        ))}
                                      </div>

                                      {/* Proof Descriptions */}
                                      <div className="space-y-1">
                                        {visit.proofs.map((proof) => (
                                          <div key={proof.id} className="text-xs">
                                            {proof.description && (
                                              <p className="text-gray-700">📝 {proof.description}</p>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    <p className="text-gray-500 text-sm">No visits scheduled yet</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Calendar size={48} className="mx-auto mb-4 text-gray-400" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No AMC Assignments</h2>
            <p className="text-gray-600">You don't have any AMC assignments yet. Your admin will assign them to you.</p>
          </div>
        )}
      </div>

      {/* AMC Details Table */}
      {amcs.length > 0 && (
        <div className="mt-8 sm:mt-10 px-0 sm:px-0">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 mb-4 px-3 sm:px-0">AMC Details Summary</h2>
          
          {/* Mobile Card View - Shown on mobile */}
          <div className="lg:hidden space-y-3 px-3 sm:px-0">
            {amcs.map((amc) => {
              const completedVisits = amc.visits ? amc.visits.filter(v => v.status === 'completed').length : 0;
              const totalVisits = amc.visits ? amc.visits.length : 0;
              return (
                <div key={amc.id} className="bg-white rounded-lg p-3 sm:p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                  {/* Customer Name */}
                  <div className="mb-3 pb-3 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Customer</p>
                    <p className="text-sm sm:text-base font-semibold text-gray-900">{amc.customer_solution?.customer?.name || 'N/A'}</p>
                  </div>

                  {/* AMC Period */}
                  <div className="mb-3 pb-3 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">AMC Period</p>
                    <p className="text-xs sm:text-sm text-gray-700">
                      {amc.amc_start_date && amc.amc_end_date ? (
                        <>
                          <span className="font-semibold">{new Date(amc.amc_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span className="text-gray-400"> - </span>
                          <span className="font-semibold">{new Date(amc.amc_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </>
                      ) : 'N/A'}
                    </p>
                  </div>

                  {/* Status and Progress Row */}
                  <div className="grid grid-cols-2 gap-2 mb-3 pb-3 border-b border-gray-100">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</p>
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold border ${
                        amc.status === 'active' ? 'bg-green-100 text-green-800 border-green-300' :
                        amc.status === 'expired' ? 'bg-red-100 text-red-800 border-red-300' :
                        'bg-yellow-100 text-yellow-800 border-yellow-300'
                      }`}>
                        {amc.status ? amc.status.charAt(0).toUpperCase() + amc.status.slice(1) : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Progress</p>
                      <p className="text-sm font-semibold text-blue-600">
                        {totalVisits > 0 ? `${completedVisits}/${totalVisits}` : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Notes */}
                  {amc.notes && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Notes</p>
                      <p className="text-xs sm:text-sm text-gray-600 line-clamp-3">{amc.notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table View - Shown on lg and above */}
          <div className="hidden lg:block bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Customer</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">AMC Period</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Progress</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {amcs.map((amc) => {
                    const completedVisits = amc.visits ? amc.visits.filter(v => v.status === 'completed').length : 0;
                    const totalVisits = amc.visits ? amc.visits.length : 0;
                    return (
                      <tr key={amc.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 whitespace-nowrap">
                          {amc.customer_solution?.customer?.name || 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
                          {amc.amc_start_date && amc.amc_end_date ? (
                            `${new Date(amc.amc_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })} - ${new Date(amc.amc_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}`
                          ) : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
                            amc.status === 'active' ? 'bg-green-100 text-green-800 border-green-300' :
                            amc.status === 'expired' ? 'bg-red-100 text-red-800 border-red-300' :
                            'bg-yellow-100 text-yellow-800 border-yellow-300'
                          }`}>
                            {amc.status ? amc.status.charAt(0).toUpperCase() + amc.status.slice(1) : 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-blue-600 whitespace-nowrap">
                          {totalVisits > 0 ? `${completedVisits}/${totalVisits}` : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
                          {amc.notes || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Complete Visit Modal */}
      <FormModal
        isOpen={showCompleteModal}
        title="Mark Visit as Complete"
        onClose={() => {
          setShowCompleteModal(false);
          setSelectedVisit(null);
        }}
      >
        {selectedVisit && (
          <form onSubmit={handleCompleteVisit} className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">Visit:</p>
              <p className="font-semibold text-gray-900">{getQuarterLabel(selectedVisit)}</p>
              <p className="text-sm text-gray-600 mt-1">Scheduled: {new Date(selectedVisit.visit_scheduled_for).toLocaleDateString()}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Actual Visit Date *</label>
              <input
                type="date"
                value={completeForm.visitDate}
                onChange={(e) => setCompleteForm({ ...completeForm, visitDate: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-green-500"
              />
            </div>

            <div className="bg-green-50 p-4 rounded-lg text-sm text-green-900">
              <strong>📝 Note:</strong> After marking this visit complete, please upload proof images of the site visit.
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowCompleteModal(false);
                  setSelectedVisit(null);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                Mark Complete
              </button>
            </div>
          </form>
        )}
      </FormModal>

      {/* Upload Proof Modal */}
      <FormModal
        isOpen={showUploadModal}
        title="Upload Proof Image"
        onClose={() => {
          setShowUploadModal(false);
          setSelectedVisit(null);
          setUploadForm({ image: null, description: '' });
        }}
        showCancel={true}
      >
        {selectedVisit && (
          <form onSubmit={handleUploadProof} className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600">Visit:</p>
              <p className="font-semibold text-gray-900">{getQuarterLabel(selectedVisit)}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Select Image *</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setUploadForm({ ...uploadForm, image: e.target.files[0] })}
                  className="hidden"
                  id="proof-image"
                  required
                />
                <label htmlFor="proof-image" className="cursor-pointer">
                  <Upload size={32} className="mx-auto mb-2 text-gray-400" />
                  <p className="font-semibold text-gray-900">{uploadForm.image ? uploadForm.image.name : 'Click to select image'}</p>
                  <p className="text-sm text-gray-500">or drag and drop</p>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Description (Optional)</label>
              <textarea
                value={uploadForm.description}
                onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                placeholder="e.g., 'Site overview', 'Equipment inspection', 'Customer signature', etc."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                rows="3"
              />
            </div>

            <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-900">
              <strong>💡 Tips:</strong>
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>Upload clear photos of the site visit</li>
                <li>Include any relevant documentation or signatures</li>
                <li>You can upload multiple proofs per visit</li>
              </ul>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedVisit(null);
                  setUploadForm({ image: null, description: '' });
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploadingProof || !uploadForm.image}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {uploadingProof ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Upload Proof
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </FormModal>

      {/* Image Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-3 sm:p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="bg-white rounded-lg sm:rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
              <h3 className="text-sm sm:text-lg font-bold text-gray-900 truncate">
                {selectedImage.description || 'Proof Image'}
              </h3>
              <button
                onClick={() => setSelectedImage(null)}
                className="inline-flex items-center justify-center h-8 sm:h-10 w-8 sm:w-10 rounded-full hover:bg-gray-100 transition-colors shrink-0"
              >
                <X className="h-4 sm:h-5 w-4 sm:w-5 text-gray-600" />
              </button>
            </div>

            <div className="p-4 sm:p-6 flex items-center justify-center bg-gray-50">
              <img
                src={selectedImage.image_path}
                alt={selectedImage.description || 'Proof image'}
                className="max-w-full max-h-[calc(90vh-180px)] object-contain rounded-lg"
                onError={(e) => {
                  e.target.src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-family='system-ui' font-size='16'%3EImage not available%3C/text%3E%3C/svg%3E";
                }}
              />
            </div>

            <div className="border-t border-slate-200 px-4 sm:px-6 py-3 sm:py-4 bg-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <p className="text-xs sm:text-sm text-gray-600">
                Click outside or press ESC to close
              </p>
              <a
                href={selectedImage.image_path}
                download={selectedImage.description || 'proof-image'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-2 sm:py-2 rounded-lg font-semibold transition-all text-xs sm:text-sm whitespace-nowrap"
              >
                <Download className="h-3.5 sm:h-4 w-3.5 sm:w-4" /> Download
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
