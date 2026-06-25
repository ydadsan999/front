import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { inventoryAPI } from '../services/api';
import { exportToExcel } from '../utils/csvUtils';
import { formatNumber } from '../utils/dateUtils';
import { getViewableDepartments, hasMultiDepartmentAccess } from '../utils/inventoryUtils';
import DepartmentFilterDropdown from './DepartmentFilterDropdown';
import DatabaseLoader from './DatabaseLoader';

const InventoryByLocatorPage = ({ currentUser, selectedDepartmentFilter, onSelectDepartment, departments, groupsData }) => {
  const [currentStatus, setCurrentStatus] = useState([]);
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);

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

  const handleExport = () => {
    const dataToExport = [];
    filteredAndSorted.forEach(loc => {
      loc.parts.forEach(part => {
        const baseData = {
          Locator: loc.locator,
          'Part Number': part.partNumber,
          'Total Quantity': part.totalQty,
          Bins: part.bins
        };
        if (showDeptColumn) baseData.Departments = (part.departments && part.departments.join('; ')) || '';
        dataToExport.push(baseData);
      });
    });
    exportToExcel(dataToExport, `Inventory_ByLocator_${currentUser.department || 'All'}`);
  };

  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = currentStatus.filter(item => {
    if (!viewableDepts.includes(item.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return item.department === selectedDepartmentFilter;
  });

  const textFiltered = filterText
    ? departmentFiltered.filter(item =>
        item.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
        item.currentLocation.toLowerCase().includes(filterText.toLowerCase()) ||
        (item.department && item.department.toLowerCase().includes(filterText.toLowerCase()))
      )
    : departmentFiltered;

  const locatorMap = textFiltered.reduce((acc, item) => {
    const loc = item.currentLocation || 'Unknown';
    const pn = item.partNumber || 'Unknown';
    const qty = Number.isFinite(item.quantity) ? Number(item.quantity) : 0;
    const dept = item.department || '';

    if (!acc[loc]) acc[loc] = { locator: loc, partsMap: {} };
    if (!acc[loc].partsMap[pn]) acc[loc].partsMap[pn] = { partNumber: pn, totalQty: 0, bins: 0, departments: new Set() };

    acc[loc].partsMap[pn].totalQty += qty;
    acc[loc].partsMap[pn].bins += 1;
    if (dept) acc[loc].partsMap[pn].departments.add(dept);
    return acc;
  }, {});

  const filteredAndSorted = Object.values(locatorMap).map(locObj => {
    const parts = Object.values(locObj.partsMap).map(p => ({
      partNumber: p.partNumber,
      totalQty: p.totalQty,
      bins: p.bins,
      departments: Array.from(p.departments)
    }));
    return { locator: locObj.locator, parts };
  }).sort((a, b) => {
    const aVal = a.locator.toLowerCase();
    const bVal = b.locator.toLowerCase();
    if (sortDirection === 'asc') return aVal > bVal ? 1 : -1;
    else return aVal < bVal ? 1 : -1;
  });

  const totalLocators = filteredAndSorted.length;
  const totalPartNumbers = new Set(textFiltered.map(item => item.partNumber || 'Unknown')).size;
  const totalQuantity = filteredAndSorted.reduce(
    (sum, loc) => sum + loc.parts.reduce((partSum, part) => partSum + (parseInt(part.totalQty, 10) || 0), 0),
    0
  );

  if (loading) return <DatabaseLoader message="Loading inventory from database..." />;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
        <h2 className="text-xl font-bold text-gray-800">
          Inventory by Locator in: <DepartmentFilterDropdown
            currentUser={currentUser}
            selectedDepartment={selectedDepartmentFilter}
            onSelectDepartment={onSelectDepartment}
            departments={departments}
            groupsData={groupsData}
          />
        </h2>
        <div className="flex gap-2 w-full lg:w-auto">
          <button
            onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
            className="flex-1 lg:flex-none px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition font-semibold text-sm"
          >
            Sort {sortDirection === 'asc' ? '↑' : '↓'}
          </button>
          <button onClick={handleExport} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
            <Download size={18} />
            <span className="hidden lg:inline">Export to Excel</span>
            <span className="lg:hidden">Excel</span>
          </button>
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Filter by Locator, Part Number, or Department..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-4">
          <p className="text-sm font-semibold text-blue-700">Total Locator</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalLocators)}</p>
        </div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-4">
          <p className="text-sm font-semibold text-indigo-700">Total Part Number</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalPartNumbers)}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-4">
          <p className="text-sm font-semibold text-green-700">Total Quantity</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalQuantity)}</p>
        </div>
      </div>

      <div className="space-y-4">
        {filteredAndSorted.map((loc) => (
          <div key={`loc-${loc.locator}`} className="border rounded-lg p-4 bg-gray-50">
            <h3 className="text-lg font-bold text-indigo-600 mb-3">
              📍 {loc.locator} ({loc.parts.length} Part number)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap">
                <thead className="bg-white">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Part Number</th>
                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Total Quantity</th>
                    <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Bin</th>
                    {showDeptColumn && <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Departments</th>}
                  </tr>
                </thead>
                <tbody>
                  {loc.parts.map((p) => (
                    <tr key={`loc-${loc.locator}-pn-${p.partNumber}`} className="border-b hover:bg-white">
                      <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{p.partNumber}</td>
                      <td className="px-4 py-2 text-sm">{formatNumber(p.totalQty)}</td>
                      <td className="px-4 py-2 text-sm">{formatNumber(p.bins)}</td>
                      {showDeptColumn && <td className="px-4 py-2 text-sm">{p.departments.join(', ')}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
        {filteredAndSorted.length === 0 && filterText && <p className="text-center text-gray-500 py-8">No items match your filter</p>}
        {Object.keys(locatorMap).length === 0 && <p className="text-center text-gray-500 py-8">No inventory data</p>}
      </div>
    </div>
  );
};

export default InventoryByLocatorPage;
