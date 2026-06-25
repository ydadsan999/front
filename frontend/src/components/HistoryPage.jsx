import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { transactionsAPI } from '../services/api';
import { exportToExcel } from '../utils/csvUtils';
import { formatNumber, getBangkokDateString } from '../utils/dateUtils';
import { getViewableDepartments, hasMultiDepartmentAccess } from '../utils/inventoryUtils';
import DepartmentFilterDropdown from './DepartmentFilterDropdown';
import DatabaseLoader from './DatabaseLoader';

const HistoryPage = ({ currentUser, selectedDepartmentFilter, onSelectDepartment, departments, groupsData }) => {
  const [transactions, setTransactions] = useState([]);
  const [sortField, setSortField] = useState('timestamp');
  const [sortDirection, setSortDirection] = useState('desc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);
  const todayDate = getBangkokDateString();
  const [startDate, setStartDate] = useState(todayDate);
  const [endDate, setEndDate] = useState(todayDate);
  const [startTime, setStartTime] = useState('00:00');
  const [endTime, setEndTime] = useState('23:59');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const showDeptColumn = hasMultiDepartmentAccess(currentUser, groupsData);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const dept = selectedDepartmentFilter === 'all' ? null : selectedDepartmentFilter;
        const filters = { department: dept };
        if (startDate) filters.startDateTime = `${startDate}T${startTime}:00`;
        if (endDate) filters.endDateTime = `${endDate}T${endTime}:59`;
        const data = await transactionsAPI.getAll(filters);
        setTransactions(data);
      } catch (error) {
        console.error('Error loading transactions:', error);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedDepartmentFilter, startDate, endDate, startTime, endTime]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
    setStartTime('00:00');
    setEndTime('23:59');
    setFilterText('');
    setCurrentPage(1);
  };

  const handleExport = () => {
    const dataToExport = filteredAndSorted.map(txn => {
      const baseData = {
        Timestamp: new Date(txn.timestamp).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }),
        'Employee ID': txn.employeeId,
        Location: txn.location,
        'Part Number': txn.partNumber,
        Quantity: txn.quantity,
        Status: txn.status,
        'Item ID': txn.itemId
      };
      if (showDeptColumn) baseData.Department = txn.department;
      return baseData;
    });
    exportToExcel(dataToExport, `History_${currentUser.department || 'All'}`);
  };

  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = transactions.filter(txn => {
    if (!viewableDepts.includes(txn.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return txn.department === selectedDepartmentFilter;
  });

  const dateTimeFiltered = departmentFiltered.filter(txn => {
    const txnDate = new Date(txn.timestamp);
    if (!startDate && !endDate) return true;
    const startDateTime = startDate ? new Date(`${startDate}T${startTime}:00`) : null;
    const endDateTime = endDate ? new Date(`${endDate}T${endTime}:59`) : null;
    if (startDateTime && endDateTime) return txnDate >= startDateTime && txnDate <= endDateTime;
    if (startDateTime) return txnDate >= startDateTime;
    if (endDateTime) return txnDate <= endDateTime;
    return true;
  });

  const filteredAndSorted = dateTimeFiltered
    .filter(txn =>
      txn.itemId.toLowerCase().includes(filterText.toLowerCase()) ||
      txn.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
      txn.location.toLowerCase().includes(filterText.toLowerCase()) ||
      txn.employeeId.toLowerCase().includes(filterText.toLowerCase()) ||
      txn.status.toLowerCase().includes(filterText.toLowerCase()) ||
      (txn.department && txn.department.toLowerCase().includes(filterText.toLowerCase()))
    )
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (sortField === 'timestamp') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else if (sortField === 'quantity') {
        aVal = parseInt(aVal);
        bVal = parseInt(bVal);
      } else {
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      }
      if (sortDirection === 'asc') return aVal > bVal ? 1 : -1;
      else return aVal < bVal ? 1 : -1;
    });

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedTransactions = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => { setCurrentPage(1); }, [selectedDepartmentFilter, filterText, startDate, endDate, startTime, endTime, rowsPerPage]);
  useEffect(() => { if (currentPage > totalPages) setCurrentPage(totalPages); }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  const setQuickRange = (range) => {
    const now = new Date();
    const today = getBangkokDateString(now);
    switch (range) {
      case 'today':
        setStartDate(today); setEndDate(today); setStartTime('00:00'); setEndTime('23:59'); break;
      case 'yesterday': {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        const y = getBangkokDateString(yesterday);
        setStartDate(y); setEndDate(y); setStartTime('00:00'); setEndTime('23:59'); break;
      }
      case 'week': {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        setStartDate(getBangkokDateString(weekAgo)); setEndDate(today); setStartTime('00:00'); setEndTime('23:59'); break;
      }
      case 'month': {
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        setStartDate(getBangkokDateString(monthAgo)); setEndDate(today); setStartTime('00:00'); setEndTime('23:59'); break;
      }
      default: break;
    }
    setCurrentPage(1);
  };

  if (loading) return <DatabaseLoader message="Loading transaction history from database..." />;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
        <h2 className="text-xl font-bold text-gray-800">
          Transaction History in: <DepartmentFilterDropdown
            currentUser={currentUser}
            selectedDepartment={selectedDepartmentFilter}
            onSelectDepartment={onSelectDepartment}
            departments={departments}
            groupsData={groupsData}
          />
        </h2>
        <button onClick={handleExport} className="w-full lg:w-auto flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
          <Download size={18} />
          <span className="hidden lg:inline">Export to Excel</span>
          <span className="lg:hidden">Excel</span>
        </button>
      </div>

      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setQuickRange('today')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">Today</button>
          <button onClick={() => setQuickRange('yesterday')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">Yesterday</button>
          <button onClick={() => setQuickRange('week')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">Last 7 Days</button>
          <button onClick={() => setQuickRange('month')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">Last 30 Days</button>
          <button onClick={handleClearFilters} className="px-3 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition text-sm font-semibold">Clear Filters</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Start Time</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">End Time</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500" />
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-600">
          Showing <span className="font-bold text-indigo-600">{filteredAndSorted.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + rowsPerPage, filteredAndSorted.length)}</span> of <span className="font-bold">{filteredAndSorted.length}</span> filtered transactions
          <span className="ml-2">from <span className="font-bold">{departmentFiltered.length}</span> department transactions</span>
          {(startDate || endDate) && (
            <span className="ml-2">
              {startDate && <span>from {new Date(startDate + 'T' + startTime).toLocaleString('en-US', { timeZone: 'Asia/Bangkok', dateStyle: 'short', timeStyle: 'short' })}</span>}
              {startDate && endDate && <span> </span>}
              {endDate && <span>to {new Date(endDate + 'T' + endTime).toLocaleString('en-US', { timeZone: 'Asia/Bangkok', dateStyle: 'short', timeStyle: 'short' })}</span>}
            </span>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <input
            type="text"
            placeholder="Filter by Item ID, Part Number, Location, Employee, Status, or Department..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
          <select
            value={rowsPerPage}
            onChange={(e) => setRowsPerPage(Number(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
          >
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
            <option value={100}>100 rows</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('timestamp')}>Timestamp <SortIcon field="timestamp" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('employeeId')}>Employee ID <SortIcon field="employeeId" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('location')}>Location <SortIcon field="location" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('partNumber')}>Part Number <SortIcon field="partNumber" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('quantity')}>Quantity <SortIcon field="quantity" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('status')}>Status <SortIcon field="status" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Item ID</th>
              {showDeptColumn && (
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('department')}>Department <SortIcon field="department" /></th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedTransactions.map((txn, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-sm">{new Date(txn.timestamp).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' })}</td>
                <td className="px-4 py-2 text-sm">{txn.employeeId}</td>
                <td className="px-4 py-2 text-sm">{txn.location}</td>
                <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{txn.partNumber}</td>
                <td className="px-4 py-2 text-sm">{formatNumber(txn.quantity)}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    txn.status === 'OUT' ? 'bg-red-100 text-red-800' :
                    txn.status === 'CLEARED' ? 'bg-orange-100 text-orange-800' :
                    'bg-green-100 text-green-800'
                  }`}>{txn.status}</span>
                </td>
                <td className="px-4 py-2 text-sm font-mono text-xs">{txn.itemId}</td>
                {showDeptColumn && <td className="px-4 py-2 text-sm">{txn.department}</td>}
              </tr>
            ))}
          </tbody>
        </table>

        {filteredAndSorted.length > 0 && (
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4 mt-4 px-1">
            <div className="text-sm text-gray-600">
              Page <span className="font-bold text-indigo-600">{currentPage}</span> of <span className="font-bold">{totalPages}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">First</button>
              <button onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">Prev</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                .map((page, index, pages) => {
                  const previousPage = pages[index - 1];
                  return (
                    <React.Fragment key={page}>
                      {index > 0 && page - previousPage > 1 && <span className="px-1 text-gray-400">...</span>}
                      <button onClick={() => setCurrentPage(page)} className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition ${currentPage === page ? 'bg-[#112140] text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{page}</button>
                    </React.Fragment>
                  );
                })}
              <button onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">Next</button>
              <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">Last</button>
            </div>
          </div>
        )}
        {filteredAndSorted.length === 0 && (filterText || startDate || endDate) && <p className="text-center text-gray-500 py-8">No transactions match your filters</p>}
        {departmentFiltered.length === 0 && <p className="text-center text-gray-500 py-8">No transactions yet</p>}
      </div>
    </div>
  );
};

export default HistoryPage;
