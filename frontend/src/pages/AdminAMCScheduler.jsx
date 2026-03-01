import React, { useState, useEffect, useContext } from 'react';
import { Calendar, Upload, CheckCircle, AlertCircle, Plus, X, Download, Image as ImageIcon, ChevronLeft, Clock, User, ChevronDown } from 'lucide-react';
import api from '../api/axios';
import FormModal from '../components/FormModal/FormModal';
import { ToastContext } from '../components/toast/toastContext';

export default function AdminAMCScheduler() {
  const toast = useContext(ToastContext);
  const [amcs, setAMCs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showVisitDetail, setShowVisitDetail] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [selectedAMC, setSelectedAMC] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [customerSolutions, setCustomerSolutions] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedSolution, setSelectedSolution] = useState(null);
  const [selectedQuarters, setSelectedQuarters] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [formData, setFormData] = useState({
    customerSolutionID: '',
    supportEngineerID: '',
    amcStartDate: '',
    amcEndDate: '',
    notes: '',
  });

  // Fetch all AMCs
  useEffect(() => {
    fetchAMCs();
    fetchEngineers();
    fetchCustomerSolutions();
  }, []);

  const fetchAMCs = async () => {
    try {
      setLoading(true);
      console.log('Fetching AMCs...');
      const response = await api.get('/admin/amc-assignments');
      console.log('AMCs Response:', response.data);
      setAMCs(response.data || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching AMCs:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to load AMC assignments';
      setError(errorMsg);
      setAMCs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchEngineers = async () => {
    try {
      console.log('Fetching engineers...');
      const response = await api.get('/admin/support-engineers');
      console.log('Engineers Response:', response.data);
      setEngineers(response.data || []);
    } catch (err) {
      console.error('Error fetching engineers:', err);
    }
  };

  const fetchCustomerSolutions = async () => {
    try {
      console.log('Fetching customer solutions...');
      const response = await api.get('/admin/customer-solutions');
      console.log('Customer Solutions Response:', response.data);
      setCustomerSolutions(response.data || []);
    } catch (err) {
      console.error('Error fetching customer solutions:', err);
    }
  };

  // Get unique customers from solutions
  const getUniqueCustomers = () => {
    const customerMap = new Map();
    customerSolutions.forEach(solution => {
      if (solution.customer && !customerMap.has(solution.customer.id)) {
        customerMap.set(solution.customer.id, solution.customer);
      }
    });
    return Array.from(customerMap.values());
  };

  // Get solutions for selected customer
  const getSolutionsForCustomer = (customerId) => {
    return customerSolutions.filter(s => s.customer?.id === customerId);
  };

  const handleCustomerChange = (e) => {
    const customerId = e.target.value;
    setSelectedCustomer(customerId);
    setSelectedSolution(null);
    setFormData(prev => ({
      ...prev,
      customerSolutionID: '',
      amcStartDate: '',
      amcEndDate: '',
    }));
  };

  const handlePOChange = (e) => {
    const solutionId = e.target.value;
    const solution = customerSolutions.find(s => s.id === solutionId);
    
    if (solution) {
      setSelectedSolution(solution);
      // Parse dates and format them for the date input (YYYY-MM-DD)
      const startDate = solution.amc_start_date ? solution.amc_start_date.split('T')[0] : '';
      const endDate = solution.amc_end_date ? solution.amc_end_date.split('T')[0] : '';
      
      setFormData(prev => ({
        ...prev,
        customerSolutionID: solutionId,
        amcStartDate: startDate,
        amcEndDate: endDate,
      }));
    } else {
      setSelectedSolution(null);
      setFormData(prev => ({
        ...prev,
        customerSolutionID: solutionId,
        amcStartDate: '',
        amcEndDate: '',
      }));
    }
  };

  const handleAssignAMC = async (e) => {
    e.preventDefault();
    try {
      // Convert date strings to ISO 8601 format with time
      const startDateTime = new Date(`${formData.amcStartDate}T00:00:00Z`).toISOString();
      const endDateTime = new Date(`${formData.amcEndDate}T00:00:00Z`).toISOString();

      await api.post('/admin/amc-assignments', {
        customer_solution_id: formData.customerSolutionID,
        support_engineer_id: formData.supportEngineerID,
        amc_start_date: startDateTime,
        amc_end_date: endDateTime,
        notes: formData.notes,
      });

      setShowAssignModal(false);
      setSelectedSolution(null);
      setFormData({
        customerSolutionID: '',
        supportEngineerID: '',
        amcStartDate: '',
        amcEndDate: '',
        notes: '',
      });

      await fetchAMCs();
      toast?.showToast('AMC assigned successfully! 4 quarterly visits have been auto-generated.', 'success');
    } catch (err) {
      console.error('Error assigning AMC:', err);
      toast?.showToast('Failed to assign AMC: ' + (err.response?.data?.error || err.message), 'error');
    }
  };

  const handleViewVisitDetail = (visit, amc) => {
    setSelectedVisit(visit);
    setSelectedAMC(amc);
    setShowVisitDetail(true);
    setSelectedImage(null);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-5">
          {/* Header Skeleton */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 sm:mb-5">
            <div className="flex-1 w-full">
              <div className="h-6 sm:h-7 md:h-8 bg-gray-300 rounded w-40 sm:w-48 mb-1 sm:mb-2 animate-pulse"></div>
              <div className="h-3 sm:h-4 bg-gray-300 rounded w-52 sm:w-64 animate-pulse"></div>
            </div>
            <div className="h-9 sm:h-10 bg-gray-300 rounded w-full sm:w-32 animate-pulse shrink-0"></div>
          </div>

          {/* AMC Cards Skeleton */}
          <div className="space-y-4 mb-5 sm:mb-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white rounded-lg shadow-sm overflow-hidden">
                {/* AMC Header Skeleton */}
                <div className="bg-linear-to-r from-blue-50 to-blue-100 p-2.5 sm:p-3 md:p-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
                    <div className="flex-1 w-full">
                      <div className="h-5 sm:h-6 bg-gray-300 rounded w-48 sm:w-56 mb-1 sm:mb-2 animate-pulse"></div>
                      <div className="h-3 sm:h-4 bg-gray-300 rounded w-40 sm:w-48 animate-pulse"></div>
                    </div>
                    <div className="h-6 sm:h-7 bg-gray-300 rounded w-20 sm:w-24 animate-pulse shrink-0"></div>
                  </div>

                  {/* Grid Skeleton - Responsive */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 sm:gap-2 md:gap-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i}>
                        <div className="h-3 sm:h-4 bg-gray-300 rounded w-16 sm:w-20 mb-1 sm:mb-2 animate-pulse"></div>
                        <div className="h-4 sm:h-5 bg-gray-300 rounded w-24 sm:w-32 animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quarterly Visits Skeleton */}
                <div className="p-2.5 sm:p-3 md:p-4">
                  <div className="h-4 sm:h-5 bg-gray-300 rounded w-40 sm:w-48 mb-2 sm:mb-3 animate-pulse"></div>
                  
                  {/* Dropdown Skeleton */}
                  <div className="mb-2 sm:mb-3">
                    <div className="h-8 sm:h-9 bg-blue-50 rounded-lg animate-pulse"></div>
                  </div>
                  
                  {/* Visit Cards Grid - Responsive */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="rounded-lg p-2 sm:p-3 bg-yellow-50">
                        <div className="flex justify-between items-start gap-1.5 sm:gap-2 mb-1.5">
                          <div className="flex-1">
                            <div className="h-4 sm:h-5 bg-gray-300 rounded w-28 sm:w-32 mb-0.5 sm:mb-1 animate-pulse"></div>
                            <div className="h-3 sm:h-4 bg-gray-300 rounded w-32 sm:w-40 animate-pulse"></div>
                          </div>
                          <div className="h-6 bg-gray-300 rounded w-16 sm:w-20 animate-pulse shrink-0"></div>
                        </div>
                        
                        <div className="mt-1.5">
                          <div className="h-7 sm:h-8 bg-gray-300 rounded animate-pulse"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Table Skeleton */}
          <div className="mt-4 sm:mt-5 md:mt-6 bg-white rounded-lg shadow-sm overflow-hidden">
            {/* Table Header Skeleton */}
            <div className="px-3 py-2.5 sm:px-4 sm:py-3 bg-gray-50">
              <div className="h-4 sm:h-5 bg-gray-300 rounded w-32 animate-pulse"></div>
            </div>

            {/* Desktop Table Skeleton - Hidden on mobile */}
            <div className="hidden sm:block">
              <div className="space-y-0">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="px-3 py-2 sm:px-4 sm:py-2.5 flex gap-2 sm:gap-3">
                    <div className="h-4 bg-gray-300 rounded flex-1 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded flex-1 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded flex-1 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-20 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-20 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-16 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-16 animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Card Skeleton - Shown on mobile only */}
            <div className="sm:hidden space-y-0">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="px-3 py-3 space-y-2">
                  <div className="space-y-0.5">
                    <div className="h-3 bg-gray-300 rounded w-20 animate-pulse"></div>
                    <div className="h-4 bg-gray-300 rounded w-32 animate-pulse"></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="h-3 bg-gray-300 rounded w-16 mb-0.5 animate-pulse"></div>
                      <div className="h-4 bg-gray-300 rounded w-24 animate-pulse"></div>
                    </div>
                    <div>
                      <div className="h-3 bg-gray-300 rounded w-16 mb-0.5 animate-pulse"></div>
                      <div className="h-4 bg-gray-300 rounded w-20 animate-pulse"></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <div className="h-3 bg-gray-300 rounded w-16 mb-0.5 animate-pulse"></div>
                      <div className="h-4 bg-gray-300 rounded w-24 animate-pulse"></div>
                    </div>
                    <div className="text-right">
                      <div className="h-3 bg-gray-300 rounded w-16 ml-auto mb-0.5 animate-pulse"></div>
                      <div className="h-4 bg-gray-300 rounded w-16 ml-auto animate-pulse"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pagination calculation
  const totalPages = Math.ceil(amcs.length / itemsPerPage);
  const paginatedAMCs = amcs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 sm:mb-5">
          <div className="flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">AMC Scheduler</h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">Manage quarterly maintenance visits and engineer assignments</p>
          </div>
          <button
            onClick={() => setShowAssignModal(true)}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg flex items-center justify-center sm:justify-start gap-2 transition duration-200 font-medium text-xs sm:text-sm"
          >
            <Plus size={16} className="sm:block" />
            <span>Assign AMC</span>
          </button>
        </div>

        {error && (
          <div className="mb-3 sm:mb-4 p-2 sm:p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start sm:items-center gap-2 text-xs sm:text-sm">
            <AlertCircle size={16} className="mt-0.5 sm:mt-0 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* AMC List */}
        {amcs && amcs.length > 0 ? (
          <div>
            {/* Cards View */}
            <div className="space-y-4 mb-5 sm:mb-6">
              {paginatedAMCs.map((amc) => (
                <div key={amc.id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                {/* AMC Header */}
                <div className="bg-linear-to-r from-blue-50 to-blue-100 p-2.5 sm:p-3 md:p-4 border-l-4 border-blue-600">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 word-wrap">
                        {amc.customer_solution?.po_number || 'N/A'} - {amc.customer_solution?.customer?.name || 'N/A'}
                      </h2>
                      <p className="text-xs sm:text-xs text-gray-600 mt-0.5 sm:mt-1">
                        Assigned to: <span className="font-semibold text-gray-900">{amc.support_engineer?.user?.name || amc.support_engineer?.name || 'N/A'}</span>
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${amc.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                      {amc.status?.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-3 text-xs mb-2">
                    <div>
                      <span className="text-gray-600 text-xs">Start Date:</span>
                      <p className="font-semibold text-gray-900">{new Date(amc.amc_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</p>
                    </div>
                    <div>
                      <span className="text-gray-600 text-xs">End Date:</span>
                      <p className="font-semibold text-gray-900">{new Date(amc.amc_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</p>
                    </div>
                    <div>
                      <span className="text-gray-600 text-xs">Visits:</span>
                      <p className="font-semibold text-gray-900">
                        {amc.visits?.filter(v => v.status === 'completed').length}/{amc.visits?.length || 0}
                      </p>
                    </div>
                  </div>

                  {amc.notes && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
                      <strong>Notes:</strong> <span className="text-blue-800">{amc.notes}</span>
                    </div>
                  )}
                </div>

                {/* Quarterly Visits */}
                <div className="p-2.5 sm:p-3 md:p-4">
                  <h3 className="text-xs sm:text-sm md:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <Calendar size={14} className="sm:w-4 sm:h-4" />
                    Quarterly Visits
                  </h3>

                  {amc.visits && amc.visits.length > 0 ? (
                    <div className="space-y-1.5 sm:space-y-2">
                      {/* Quarters Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => setSelectedQuarters(prev => ({
                            ...prev,
                            [amc.id]: !prev[amc.id]
                          }))}
                          className="w-full px-2.5 sm:px-3 py-1.5 sm:py-2 bg-blue-50 border-2 border-blue-300 hover:border-blue-400 hover:bg-blue-100 rounded-lg flex items-center justify-between transition-all duration-200 text-gray-900 font-semibold text-xs sm:text-sm"
                        >
                          <span>
                            {selectedQuarters[amc.id] ? 'Hide Quarters ▲' : 'Show Quarters ▼'}
                          </span>
                          <ChevronDown 
                            size={14} 
                            className={`transform transition-transform duration-300 ${selectedQuarters[amc.id] ? 'rotate-180' : ''}`}
                          />
                        </button>
                      </div>

                      {/* Quarters List - Shown/Hidden based on dropdown */}
                      {selectedQuarters[amc.id] && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 mt-2">
                          {amc.visits.map((visit) => {
                            const isCompleted = visit.status === 'completed';
                            const isOverdue = visit.status === 'overdue';
                            const statusStyles = isCompleted 
                              ? 'bg-green-50 border-green-300 hover:border-green-500 hover:shadow-sm' 
                              : isOverdue 
                              ? 'bg-red-50 border-red-300 hover:border-red-500 hover:shadow-sm'
                              : 'bg-yellow-50 border-yellow-300 hover:border-yellow-500 hover:shadow-sm';
                            
                            return (
                              <div key={visit.id} className={`border-2 rounded-lg p-2 sm:p-3 cursor-pointer transition-all duration-200 ${statusStyles}`}>
                                <div className="flex flex-col sm:flex-row justify-between items-start gap-1.5 sm:gap-2 mb-1.5">
                                  <div className="flex-1 min-w-0">
                                    <p className="font-bold text-xs sm:text-sm text-gray-900">{getQuarterLabel(visit)}</p>
                                    <p className="text-xs text-gray-600 mt-0.5">
                                      Scheduled: {new Date(visit.visit_scheduled_for).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                                    </p>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${getStatusColor(visit.status)}`}>
                                    {visit.status?.toUpperCase()}
                                  </span>
                                </div>

                                {visit.status === 'completed' && (
                                  <div className="mb-1.5 p-1.5 bg-green-100 rounded text-xs text-green-900 flex items-center gap-1.5">
                                    <CheckCircle size={12} />
                                    Completed: {new Date(visit.visit_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </div>
                                )}

                                <button
                                  onClick={() => handleViewVisitDetail(visit, amc)}
                                  className="w-full px-2.5 py-1.5 bg-linear-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs rounded-lg transition-all duration-200 flex items-center justify-center gap-1.5 font-semibold"
                                >
                                  <ChevronLeft size={12} />
                                  View Detail
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-xs sm:text-sm text-center py-4">No visits scheduled yet</p>
                  )}
                </div>
              </div>
            ))}
            </div>

            {/* AMC Details Table */}
            <div className="mt-4 sm:mt-5 md:mt-6 bg-white rounded-lg shadow-sm border border-gray-300 overflow-hidden">
              {/* Table Header */}
              <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b border-gray-300 bg-gray-50">
                <h2 className="text-xs sm:text-sm font-bold text-gray-900">AMC Details List</h2>
              </div>

              {/* Desktop Table View - Hidden on mobile */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-300">
                    <tr>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">PO Number</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Customer</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Engineer</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Start Date</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">End Date</th>
                      <th className="px-2.5 sm:px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">Visits</th>
                      <th className="px-2.5 sm:px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300">
                    {paginatedAMCs.map((amc) => (
                      <tr key={amc.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-2.5 sm:px-3 py-2 text-xs font-medium text-gray-900">
                          {amc.customer_solution?.po_number || 'N/A'}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700">
                          {amc.customer_solution?.customer?.name || 'N/A'}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700">
                          {amc.support_engineer?.user?.name || amc.support_engineer?.name || 'N/A'}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700">
                          {new Date(amc.amc_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700">
                          {new Date(amc.amc_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs font-medium text-center">
                          <span className="inline-block bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-full text-xs font-semibold">
                            {amc.visits?.filter(v => v.status === 'completed').length || 0}/{amc.visits?.length || 0}
                          </span>
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-center">
                          <span className={`inline-block px-1.5 py-0.5 rounded-full text-xs font-semibold ${amc.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                            {amc.status?.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View - Shown on mobile only */}
              <div className="sm:hidden divide-y divide-gray-300">
                {paginatedAMCs.map((amc) => (
                  <div key={amc.id} className="px-3 py-3 hover:bg-gray-50 transition-colors">
                    <div className="mb-2">
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">PO Number</p>
                      <p className="text-xs font-semibold text-gray-900">{amc.customer_solution?.po_number || 'N/A'}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Customer</p>
                        <p className="text-xs text-gray-800">{amc.customer_solution?.customer?.name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Engineer</p>
                        <p className="text-xs text-gray-800">{amc.support_engineer?.user?.name || amc.support_engineer?.name || 'N/A'}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Start Date</p>
                        <p className="text-xs text-gray-800">{new Date(amc.amc_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">End Date</p>
                        <p className="text-xs text-gray-800">{new Date(amc.amc_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Visits</p>
                        <span className="inline-block bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-full text-xs font-semibold">
                          {amc.visits?.filter(v => v.status === 'completed').length || 0}/{amc.visits?.length || 0}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Status</p>
                        <span className={`inline-block px-1.5 py-0.5 rounded-full text-xs font-semibold ${amc.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {amc.status?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pagination Controls */}
            {amcs.length > 0 && (
              <div className="mt-4 sm:mt-6 flex items-center justify-between gap-2 flex-wrap bg-white rounded-lg p-3 sm:p-4 border border-gray-300">
                <div className="text-xs sm:text-sm text-gray-600">
                  Showing <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-semibold">{Math.min(currentPage * itemsPerPage, amcs.length)}</span> of <span className="font-semibold">{amcs.length}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    ← Prev
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-2.5 py-1.5 text-xs sm:text-sm rounded-lg transition-colors ${
                          currentPage === page
                            ? "bg-blue-600 text-white"
                            : "bg-white border border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <Calendar size={40} className="mx-auto mb-3 text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900 mb-1">No AMC Assignments</h2>
            <p className="text-xs sm:text-sm text-gray-600 mb-4">Start by assigning an AMC to a support engineer</p>
            <button
              onClick={() => setShowAssignModal(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 inline-flex items-center gap-2"
            >
              <Plus size={20} />
              Assign AMC
            </button>
          </div>
        )}
      </div>

      {/* Assign AMC Modal */}
      <FormModal
        isOpen={showAssignModal}
        title="Assign AMC to Engineer"
        onClose={() => {
          setShowAssignModal(false);
          setSelectedCustomer(null);
          setSelectedSolution(null);
          setFormData({
            customerSolutionID: '',
            supportEngineerID: '',
            amcStartDate: '',
            amcEndDate: '',
            notes: '',
          });
        }}
      >
        <form onSubmit={handleAssignAMC} className="space-y-4">
          {/* Step 1: Select Customer */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Step 1: Select Customer</label>
            <select
              value={selectedCustomer || ''}
              onChange={handleCustomerChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="">Select a customer...</option>
              {getUniqueCustomers().map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </div>

          {/* Step 2: Select Customer Solution (PO) - Only shows if customer is selected */}
          {selectedCustomer && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Step 2: Select Customer Solution (PO)</label>
              <select
                value={formData.customerSolutionID}
                onChange={handlePOChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              >
                <option value="">Select a customer solution...</option>
                {getSolutionsForCustomer(selectedCustomer).map((sol) => (
                  <option key={sol.id} value={sol.id}>
                    {sol.po_number} - {sol.description}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedSolution && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">📋 Selected PO Details</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">PO Number:</span>
                  <p className="font-semibold text-gray-900">{selectedSolution.po_number}</p>
                </div>
                <div>
                  <span className="text-gray-600">Description:</span>
                  <p className="font-semibold text-gray-900">{selectedSolution.description}</p>
                </div>
                <div>
                  <span className="text-gray-600">Customer:</span>
                  <p className="font-semibold text-gray-900">{selectedSolution.customer?.name}</p>
                </div>
                {selectedSolution.contract_type && (
                  <div>
                    <span className="text-gray-600">Contract Type:</span>
                    <p className="font-semibold text-gray-900">{selectedSolution.contract_type}</p>
                  </div>
                )}
                {selectedSolution.amc_type && (
                  <div>
                    <span className="text-gray-600">AMC Type:</span>
                    <p className="font-semibold text-gray-900">{selectedSolution.amc_type}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Support Engineer</label>
            <select
              value={formData.supportEngineerID}
              onChange={(e) => setFormData({ ...formData, supportEngineerID: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="">Select an engineer...</option>
              {engineers.map((eng) => (
                <option key={eng.id} value={eng.id}>
                  {eng.user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
              <input
                type="date"
                value={formData.amcStartDate}
                onChange={(e) => setFormData({ ...formData, amcStartDate: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
              <input
                type="date"
                value={formData.amcEndDate}
                onChange={(e) => setFormData({ ...formData, amcEndDate: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Notes (Optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any notes about this AMC assignment..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              rows="3"
            />
          </div>

          <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-900">
            <strong>ℹ️ Note:</strong> When you assign an AMC, 4 quarterly visits will be automatically generated based on rolling quarters (Jan-Mar, Apr-Jun, Jul-Sep, Oct-Dec).
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={() => {
                setShowAssignModal(false);
                setSelectedCustomer(null);
                setSelectedSolution(null);
                setFormData({
                  customerSolutionID: '',
                  supportEngineerID: '',
                  amcStartDate: '',
                  amcEndDate: '',
                  notes: '',
                });
              }}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Assign AMC
            </button>
          </div>
        </form>
      </FormModal>

      {/* VISIT DETAIL PAGE */}
      {showVisitDetail && selectedVisit && selectedAMC && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-8 overflow-y-auto">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-5xl w-full h-screen sm:h-auto sm:max-h-[92vh] md:max-h-[95vh] sm:my-4 flex flex-col">
            
            {/* Header */}
            <div className="bg-linear-to-r from-blue-600 to-blue-700 px-3 sm:px-6 md:px-10 py-3 sm:py-6 md:py-8 flex items-center justify-between gap-2 sm:gap-4 shrink-0 rounded-t-2xl sm:rounded-t-2xl">
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-3xl md:text-4xl font-bold text-white truncate">
                  {getQuarterLabel(selectedVisit)}
                </h1>
                <p className="text-xs sm:text-sm md:text-base text-blue-100 mt-0.5 sm:mt-2 md:mt-3">Visit Details & Documentation</p>
              </div>
              <button
                onClick={() => {
                  setShowVisitDetail(false);
                  setSelectedVisit(null);
                  setSelectedAMC(null);
                  setSelectedImage(null);
                }}
                className="inline-flex items-center justify-center h-8 w-8 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full hover:bg-blue-500 transition-colors text-white shrink-0"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto flex-1">
              <div className="p-3 sm:p-6 md:p-10 space-y-4 sm:space-y-6 md:space-y-8">
                
                {/* AMC Information Section */}
                <div className="border-l-4 border-blue-600 bg-blue-50 p-3 sm:p-6 md:p-8 rounded-xl hover:shadow-md transition-shadow">
                  <h2 className="text-sm sm:text-xl md:text-2xl font-bold text-gray-900 mb-4 sm:mb-5 md:mb-6 flex items-center gap-2 sm:gap-3">
                    <AlertCircle className="h-4 w-4 sm:h-6 sm:w-6 md:h-7 md:w-7 text-blue-600 shrink-0" />
                    AMC Information
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest letter-spacing-wider">PO Number</p>
                      <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold font-mono">{selectedAMC.customer_solution?.po_number || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Customer</p>
                      <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold">{selectedAMC.customer_solution?.customer?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Assigned Engineer</p>
                      <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold">{selectedAMC.support_engineer?.user?.name || selectedAMC.support_engineer?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">AMC Status</p>
                      <span className={`inline-block mt-1.5 sm:mt-2 md:mt-3 px-3 sm:px-4 md:px-5 py-1 sm:py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold ${selectedAMC.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {selectedAMC.status?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visit Information Section */}
                <div className="border-l-4 border-indigo-600 bg-indigo-50 p-3 sm:p-6 md:p-8 rounded-xl hover:shadow-md transition-shadow">
                  <h2 className="text-sm sm:text-xl md:text-2xl font-bold text-gray-900 mb-4 sm:mb-5 md:mb-6 flex items-center gap-2 sm:gap-3">
                    <Calendar className="h-4 w-4 sm:h-6 sm:w-6 md:h-7 md:w-7 text-indigo-600 shrink-0" />
                    Visit Information
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Scheduled Date</p>
                      <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold">{new Date(selectedVisit.visit_scheduled_for).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</p>
                    </div>
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Status</p>
                      <span className={`inline-block mt-1.5 sm:mt-2 md:mt-3 px-3 sm:px-4 md:px-5 py-1 sm:py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold ${selectedVisit.status === 'completed' ? 'bg-green-100 text-green-800' : selectedVisit.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                        {selectedVisit.status?.charAt(0).toUpperCase() + selectedVisit.status?.slice(1)}
                      </span>
                    </div>
                    {selectedVisit.status === 'completed' && (
                      <div>
                        <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Completed Date</p>
                        <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold">{new Date(selectedVisit.visit_date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs sm:text-xs md:text-sm text-gray-600 font-bold uppercase tracking-widest">Quarter Period</p>
                      <p className="text-xs sm:text-sm md:text-lg text-gray-900 mt-1.5 sm:mt-2 md:mt-3 font-semibold">
                        {new Date(selectedVisit.quarter_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {new Date(selectedVisit.quarter_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Proof Images Section */}
                <div>
                  <h2 className="text-sm sm:text-xl md:text-2xl font-bold text-gray-900 mb-4 sm:mb-5 md:mb-6 flex items-center gap-2 sm:gap-3">
                    <ImageIcon className="h-4 w-4 sm:h-6 sm:w-6 md:h-7 md:w-7 text-blue-600 shrink-0" />
                    Proof Images
                    <span className="ml-2 inline-block bg-blue-100 text-blue-800 px-2.5 sm:px-3 md:px-4 py-0.5 sm:py-1 md:py-1.5 rounded-full text-xs md:text-sm font-bold">
                      {selectedVisit.proofs?.length || 0}
                    </span>
                  </h2>

                  {selectedVisit.proofs && selectedVisit.proofs.length > 0 ? (
                    <>
                      {/* Image Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-3 md:gap-5 mb-6 sm:mb-8 md:mb-10">
                        {selectedVisit.proofs.map((proof) => (
                          <div
                            key={proof.id}
                            onClick={() => setSelectedImage(proof)}
                            className="relative group cursor-pointer rounded-xl overflow-hidden hover:ring-2 ring-blue-500 transition-all duration-200 shadow-sm hover:shadow-lg"
                          >
                            <img
                              src={proof.image_path}
                              alt={proof.description || 'Proof image'}
                              className="w-full h-20 sm:h-32 md:h-48 object-cover group-hover:opacity-80 transition-opacity"
                              onError={(e) => {
                                e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23f3f4f6" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%239ca3af" font-family="system-ui" font-size="12"%3EFailed%3C/text%3E%3C/svg%3E';
                              }}
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-200 flex items-center justify-center">
                              <ImageIcon className="h-4 w-4 sm:h-6 sm:w-6 md:h-8 md:w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Proof Details */}
                      <div className="space-y-3 sm:space-y-4 md:space-y-5">
                        {selectedVisit.proofs.map((proof) => (
                          <div key={proof.id} className="rounded-xl p-3 sm:p-5 md:p-6 bg-white border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200">
                            <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4 md:gap-6">
                              <div className="flex-1 min-w-0">
                                {proof.description && (
                                  <p className="font-bold text-sm sm:text-base md:text-lg text-gray-900">{proof.description}</p>
                                )}
                                <p className="text-xs sm:text-sm md:text-base text-gray-600 mt-2 sm:mt-2.5 md:mt-3 flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                  <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 text-gray-400 shrink-0" />
                                  <span>By: <span className="font-semibold text-gray-900">{proof.uploaded_by}</span></span>
                                </p>
                                <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-1 sm:mt-1.5 md:mt-2 flex items-center gap-1.5 sm:gap-2">
                                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 text-gray-400 shrink-0" />
                                  {new Date(proof.uploaded_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} at {new Date(proof.uploaded_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <button
                                onClick={() => setSelectedImage(proof)}
                                className="w-full sm:w-auto px-3 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 text-xs sm:text-sm md:text-base bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-bold whitespace-nowrap shadow-sm hover:shadow-md"
                              >
                                View
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 sm:py-12 md:py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                      <ImageIcon className="h-10 w-10 sm:h-12 sm:w-12 md:h-16 md:w-16 text-gray-400 mx-auto mb-3 sm:mb-4 md:mb-5" />
                      <p className="text-xs sm:text-sm md:text-base text-gray-600 font-medium">No proofs uploaded yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-300 bg-gray-50 px-3 sm:px-6 md:px-10 py-3 sm:py-4 md:py-5 flex justify-end shrink-0 rounded-b-2xl sm:rounded-b-2xl">
              <button
                onClick={() => {
                  setShowVisitDetail(false);
                  setSelectedVisit(null);
                  setSelectedAMC(null);
                  setSelectedImage(null);
                }}
                className="px-4 sm:px-6 md:px-8 py-2 sm:py-2.5 md:py-3 bg-gray-300 hover:bg-gray-400 text-gray-900 rounded-lg transition-colors font-bold text-xs sm:text-sm md:text-base"
              >
                Close
              </button>
            </div>
          </div>

          {/* Image Viewer Modal - Responsive */}
          {selectedImage && (
            <div
              className="fixed inset-0 bg-black bg-opacity-75 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4 md:p-8"
              onClick={() => setSelectedImage(null)}
            >
              <div
                className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-w-4xl w-full h-screen sm:h-auto sm:max-h-[92vh] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Image Header */}
                <div className="sticky top-0 bg-white border-b border-gray-300 px-3 sm:px-6 md:px-10 py-3 sm:py-5 md:py-7 flex items-center justify-between gap-3 sm:gap-4 md:gap-6 shrink-0">
                  <h3 className="text-sm sm:text-xl md:text-2xl font-bold text-gray-900 truncate flex-1">
                    {selectedImage.description || 'Proof Image'}
                  </h3>
                  <button
                    onClick={() => setSelectedImage(null)}
                    className="inline-flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 rounded-full hover:bg-gray-100 transition-colors shrink-0 text-gray-600 hover:text-gray-900"
                  >
                    <X className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6" />
                  </button>
                </div>

                {/* Image Content */}
                <div className="flex-1 overflow-auto p-3 sm:p-6 md:p-8 flex items-center justify-center bg-gray-50">
                  <img
                    src={selectedImage.image_path}
                    alt={selectedImage.description || 'Proof image'}
                    className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
                    onError={(e) => {
                      e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-family='system-ui' font-size='16'%3EImage not available%3C/text%3E%3C/svg%3E";
                    }}
                  />
                </div>

                {/* Image Footer */}
                <div className="border-t border-gray-300 px-3 sm:px-6 md:px-10 py-3 sm:py-5 md:py-7 bg-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 md:gap-6 shrink-0">
                  <div className="text-xs sm:text-sm md:text-base text-gray-600">
                    <p className="font-bold text-gray-900">Uploaded by: <span className="font-bold">{selectedImage.uploaded_by}</span></p>
                    <p className="text-gray-500 text-xs sm:text-sm md:text-base mt-1 sm:mt-1.5 md:mt-2">{new Date(selectedImage.uploaded_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} at {new Date(selectedImage.uploaded_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <a
                    href={selectedImage.image_path}
                    download={selectedImage.description || 'proof-image'}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 sm:gap-3 bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 md:px-8 py-2 sm:py-2.5 md:py-3 rounded-lg font-bold transition-colors text-xs sm:text-sm md:text-base whitespace-nowrap shadow-md hover:shadow-lg"
                  >
                    <Download className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6" /> Download
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
