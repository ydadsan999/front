import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { inventoryAPI } from '../services/api';
import { exportToExcel } from '../utils/csvUtils';
import { formatNumber } from '../utils/dateUtils';
import { getViewableDepartments, hasMultiDepartmentAccess } from '../utils/inventoryUtils';
import DepartmentFilterDropdown from './DepartmentFilterDropdown';
import DatabaseLoader from './DatabaseLoader';

const InventoryByPartPage = ({ currentUser, selectedDepartmentFilter, onSelectDepartment, departments, groupsData }) => {
  const [currentStatus, setCurrentStatus] = useState([]);
  const [sortField, setSortField] = useState('partNumber');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const showDeptColumn = hasMultiDepartmentAccess(currentUser, groupsData);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const dept = selectedDepartmentFilter === 'all' ? null : selectedDepartmentFilter;
        const data = await inventoryAPI.getCurrentStatus(dept);
        setCurrentStatus(data);
      } catch (error) {
        console.error('Error fetching inventory:', error);
        setCurrentStatus([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedDepartmentFilter]);

  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = currentStatus.filter(item => {
    if (!viewableDepts.includes(item.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return item.department === selectedDepartmentFilter;
  });

  const inventoryByPart = departmentFiltered.reduce((acc, item) => {
    if (!acc[item.partNumber]) {
      acc[item.partNumber] = { partNumber: item.partNumber, totalQuantity: 0, locations: {}, department: item.department };
    }
    acc[item.partNumber].totalQuantity += item.quantity;
    if (!acc[item.partNumber].locations[item.currentLocation]) {
      acc[item.partNumber].locations[item.currentLocation] = { totalQty: 0, itemCount: 0 };
    }
    acc[item.partNumber].locations[item.currentLocation].totalQty += item.quantity;
    acc[item.partNumber].locations[item.currentLocation].itemCount += 1;
    return acc;
  }, {});

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleExport = () => {
    const dataToExport = filteredAndSorted.map(item => {
      const locDetails = Object.entries(item.locations)
        .map(([loc, data]) => `${loc}: ${data.totalQty}: ${data.itemCount}`)
        .join(' | ');
      const baseData = { 'Part Number': item.partNumber, 'Total Quantity': item.totalQuantity, 'Locations': locDetails };
      if (showDeptColumn) baseData.Department = item.department;
      return baseData;
    });
    exportToExcel(dataToExport, `Inventory_ByPart_${currentUser.department || 'All'}`);
  };

  const filteredAndSorted = Object.values(inventoryByPart)
    .filter(item =>
      item.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
      Object.keys(item.locations).some(loc => loc.toLowerCase().includes(filterText.toLowerCase())) ||
      (item.department && item.department.toLowerCase().includes(filterText.toLowerCase()))
    )
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (sortField === 'totalQuantity') {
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
  const paginatedParts = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);
  const totalPartNumbers = filteredAndSorted.length;
  const totalQuantity = filteredAndSorted.reduce((sum, item) => sum + (parseInt(item.totalQuantity, 10) || 0), 0);

  useEffect(() => { setCurrentPage(1); }, [selectedDepartmentFilter, filterText, rowsPerPage]);
  useEffect(() => { if (currentPage > totalPages) setCurrentPage(totalPages); }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) return <DatabaseLoader message="Loading inventory from database..." />;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
        <h2 className="text-xl font-bold text-gray-800">
          Inventory by Part Number in: <DepartmentFilterDropdown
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

      <div className="mb-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <input
            type="text"
            placeholder="Filter by Part Number, Location, or Department..."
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-4">
          <p className="text-sm font-semibold text-blue-700">Total Part Number</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalPartNumbers)}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-4">
          <p className="text-sm font-semibold text-green-700">Total Quantity</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalQuantity)}</p>
        </div>
      </div>

      <div className="mb-4 text-sm text-gray-600">
        Showing <span className="font-bold text-indigo-600">{filteredAndSorted.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + rowsPerPage, filteredAndSorted.length)}</span> of <span className="font-bold">{filteredAndSorted.length}</span> filtered part numbers
        <span className="ml-2">from <span className="font-bold">{Object.keys(inventoryByPart).length}</span> total part numbers</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('partNumber')}>Part Number <SortIcon field="partNumber" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('totalQuantity')}>Total Quantity <SortIcon field="totalQuantity" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Locations [Locator : Qty : Bin]</th>
              {showDeptColumn && (
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('department')}>Department <SortIcon field="department" /></th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedParts.map((item, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{item.partNumber}</td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-bold">{formatNumber(item.totalQuantity)}</span>
                </td>
                <td className="px-4 py-2 text-sm">
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(item.locations).map(([loc, data], idx) => (
                      <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-mono">
                        [{loc} : {formatNumber(data.totalQty)} : {formatNumber(data.itemCount)}]
                      </span>
                    ))}
                  </div>
                </td>
                {showDeptColumn && <td className="px-4 py-2 text-sm">{item.department}</td>}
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
        {filteredAndSorted.length === 0 && filterText && <p className="text-center text-gray-500 py-8">No items match your filter</p>}
        {Object.keys(inventoryByPart).length === 0 && <p className="text-center text-gray-500 py-8">No inventory data</p>}
      </div>
    </div>
  );
};

export default InventoryByPartPage;
