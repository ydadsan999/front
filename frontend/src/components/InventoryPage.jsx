import React, { useState, useEffect } from 'react';
import { Download, Trash2, AlertTriangle, AlertCircle } from 'lucide-react';
import { inventoryAPI } from '../services/api';
import { exportToExcel } from '../utils/csvUtils';
import { formatNumber } from '../utils/dateUtils';
import { getViewableDepartments, hasMultiDepartmentAccess } from '../utils/inventoryUtils';
import DepartmentFilterDropdown from './DepartmentFilterDropdown';
import DatabaseLoader from './DatabaseLoader';

// ── Mock expiry data — key คือ PartNumber (แก้ไขตามข้อมูลจริงได้เลย) ──────
// TODO: ในอนาคตดึงจาก QR field[4] หรือ DB
const MOCK_EXPIRY_DATA = {
  '0030-5284M': { mfgDate: '2021-04-02', expiryMonths: 12 },
  '0030-0035M': { mfgDate: '2026-03-26', expiryMonths: 12 },
  '0030-0014E': { mfgDate: '2026-01-15', expiryMonths: 12 },
  '0030-0038':  { mfgDate: '2025-06-01', expiryMonths: 12 },
  'JCB88-4799T':{ mfgDate: '2026-01-22', expiryMonths: 18 },
  '0045-7821K': { mfgDate: '2026-05-10', expiryMonths: 12 },
  '0012-9963P': { mfgDate: '2024-11-01', expiryMonths: 12 },
  '0078-3310A': { mfgDate: '2026-04-01', expiryMonths: 12 },
  '0099-4472C': { mfgDate: '2025-12-15', expiryMonths: 12 },
};

const getMockExpiry = (partNumber) => {
  const data = MOCK_EXPIRY_DATA[partNumber];
  if (!data) return { mfgDate: null, expiryDate: null };
  const expiry = new Date(data.mfgDate);
  expiry.setMonth(expiry.getMonth() + data.expiryMonths);
  return {
    mfgDate: data.mfgDate,
    expiryDate: expiry.toISOString().split('T')[0],
  };
};

// ── Expiry status helper ──────────────────────────────────────────────────────
const WARN_DAYS = 90; // แจ้งเตือนล่วงหน้า 90 วัน

const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  const diffMs = expiry - today;
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0)   return { level: 'expired',  label: `หมดอายุแล้ว ${Math.abs(diffDays)} วัน`,  color: 'bg-red-100 text-red-700 border border-red-300' };
  if (diffDays === 0) return { level: 'expired',  label: 'หมดอายุวันนี้!',                         color: 'bg-red-100 text-red-700 border border-red-300' };
  if (diffDays <= WARN_DAYS) return { level: 'warning', label: `เหลือ ${diffDays} วัน`,            color: 'bg-yellow-100 text-yellow-700 border border-yellow-300' };
  return { level: 'ok', label: `เหลือ ${diffDays} วัน`, color: 'bg-green-100 text-green-700 border border-green-300' };
};

const ExpiryBadge = ({ expiryDate }) => {
  const status = getExpiryStatus(expiryDate);
  if (!status) return <span className="text-gray-300 text-xs">—</span>;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${status.color}`}>
      {status.level === 'expired' && '🔴 '}
      {status.level === 'warning' && '🟡 '}
      {status.level === 'ok'      && '🟢 '}
      {status.label}
    </span>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const InventoryPage = ({ currentUser, selectedDepartmentFilter, onSelectDepartment, onClearInventory, departments, groupsData }) => {
  const [currentStatus, setCurrentStatus] = useState([]);
  const [sortField, setSortField] = useState('currentLocation');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [showExpiredOnly, setShowExpiredOnly] = useState(false);

  const canClearInventory = ['Admin', 'Prod Lead', 'Operator'].includes(currentUser.role);
  const showDeptColumn = hasMultiDepartmentAccess(currentUser, groupsData);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const dept = selectedDepartmentFilter === 'all' ? null : selectedDepartmentFilter;
        const data = await inventoryAPI.getCurrentStatus(dept);
        // inject mock expiry data by partNumber
        const enriched = data.map(item => {
          const { mfgDate, expiryDate } = getMockExpiry(item.partNumber);
          return { ...item, mfgDate, expiryDate };
        });
        setCurrentStatus(enriched);
      } catch (error) {
        console.error('Error fetching inventory:', error);
        setCurrentStatus([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedDepartmentFilter]);

  const handleSort = (field) => {
    if (sortField === field) setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDirection('asc'); }
  };

  const handleExport = () => {
    const dataToExport = filteredAndSorted.map(item => {
      const base = {
        Location: item.currentLocation,
        'Part Number': item.partNumber,
        Quantity: item.quantity,
        'Last Update': new Date(item.lastUpdated).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }),
        'Last Employee': item.lastEmployeeId,
        'Mfg Date': item.mfgDate || '',
        'Expiry Date': item.expiryDate || '',
        'Item ID': item.itemId,
      };
      if (showDeptColumn) base.Department = item.department;
      return base;
    });
    exportToExcel(dataToExport, `Inventory_${currentUser.department || 'All'}`);
  };

  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = currentStatus.filter(item => {
    if (!viewableDepts.includes(item.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return item.department === selectedDepartmentFilter;
  });

  // สถิติแจ้งเตือน
  const expiredCount = departmentFiltered.filter(i => getExpiryStatus(i.expiryDate)?.level === 'expired').length;
  const warningCount = departmentFiltered.filter(i => getExpiryStatus(i.expiryDate)?.level === 'warning').length;

  const filteredAndSorted = departmentFiltered
    .filter(item => {
      if (showExpiredOnly) {
        const s = getExpiryStatus(item.expiryDate);
        if (!s || s.level === 'ok') return false;
      }
      return (
        item.itemId.toLowerCase().includes(filterText.toLowerCase()) ||
        item.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
        item.currentLocation.toLowerCase().includes(filterText.toLowerCase()) ||
        item.lastEmployeeId.toLowerCase().includes(filterText.toLowerCase()) ||
        (item.department && item.department.toLowerCase().includes(filterText.toLowerCase()))
      );
    })
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (sortField === 'quantity') { aVal = parseInt(aVal); bVal = parseInt(bVal); }
      else if (sortField === 'lastUpdated') { aVal = new Date(aVal).getTime(); bVal = new Date(bVal).getTime(); }
      else { aVal = String(aVal || '').toLowerCase(); bVal = String(bVal || '').toLowerCase(); }
      if (sortDirection === 'asc') return aVal > bVal ? 1 : -1;
      else return aVal < bVal ? 1 : -1;
    });

  const totalBins     = filteredAndSorted.length;
  const totalQuantity = filteredAndSorted.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
  const totalPages    = Math.max(1, Math.ceil(filteredAndSorted.length / rowsPerPage));
  const startIndex    = (currentPage - 1) * rowsPerPage;
  const paginatedInventory = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => { setCurrentPage(1); }, [selectedDepartmentFilter, filterText, rowsPerPage, showExpiredOnly]);
  useEffect(() => { if (currentPage > totalPages) setCurrentPage(totalPages); }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) return <DatabaseLoader message="Loading inventory from database..." />;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">

      {/* ── Header ── */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4">
        <h2 className="text-xl font-bold text-gray-800">
          All items in: <DepartmentFilterDropdown
            currentUser={currentUser}
            selectedDepartment={selectedDepartmentFilter}
            onSelectDepartment={onSelectDepartment}
            departments={departments}
            groupsData={groupsData}
          />
        </h2>
        <div className="flex gap-2 w-full lg:w-auto">
          {canClearInventory && (
            <button onClick={onClearInventory} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition">
              <Trash2 size={18} />
              <span className="hidden lg:inline">Clear Inventory</span>
              <span className="lg:hidden">Clear</span>
            </button>
          )}
          <button onClick={handleExport} className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
            <Download size={18} />
            <span className="hidden lg:inline">Export to Excel</span>
            <span className="lg:hidden">Excel</span>
          </button>
        </div>
      </div>

      {/* ── Expiry Alert Banners ── */}
      {expiredCount > 0 && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-300 rounded-lg px-4 py-3 mb-3">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <p className="text-red-700 font-semibold text-sm">
            มีสี <span className="text-lg font-bold">{expiredCount}</span> รายการ <span className="underline">หมดอายุแล้ว</span> — ควรนำออกหรือตรวจสอบด่วน
          </p>
          <button
            onClick={() => setShowExpiredOnly(v => !v)}
            className={`ml-auto text-xs px-3 py-1 rounded-full font-semibold border transition ${showExpiredOnly ? 'bg-red-600 text-white border-red-600' : 'text-red-600 border-red-400 hover:bg-red-100'}`}
          >
            {showExpiredOnly ? 'ดูทั้งหมด' : 'กรองเฉพาะปัญหา'}
          </button>
        </div>
      )}
      {warningCount > 0 && !showExpiredOnly && (
        <div className="flex items-center gap-3 bg-yellow-50 border border-yellow-300 rounded-lg px-4 py-3 mb-3">
          <AlertTriangle size={20} className="text-yellow-600 shrink-0" />
          <p className="text-yellow-700 font-semibold text-sm">
            มีสี <span className="text-lg font-bold">{warningCount}</span> รายการ <span className="underline">ใกล้หมดอายุ</span> (ภายใน {WARN_DAYS} วัน)
          </p>
        </div>
      )}

      {/* ── Filter + Rows ── */}
      <div className="mb-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <input
            type="text"
            placeholder="Filter by Location, Part Number, Item ID, Employee, or Department..."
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

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-4">
          <p className="text-sm font-semibold text-blue-700">Total Bin</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalBins)}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-4">
          <p className="text-sm font-semibold text-green-700">Total Quantity</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{totalQuantity.toLocaleString('en-US')}</p>
        </div>
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 cursor-pointer" onClick={() => setShowExpiredOnly(v => !v)}>
          <p className="text-sm font-semibold text-red-700">หมดอายุ 🔴</p>
          <p className="mt-1 text-3xl font-bold text-red-600">{formatNumber(expiredCount)}</p>
        </div>
        <div className="rounded-xl border border-yellow-100 bg-yellow-50 px-4 py-4">
          <p className="text-sm font-semibold text-yellow-700">ใกล้หมดอายุ 🟡</p>
          <p className="mt-1 text-3xl font-bold text-yellow-600">{formatNumber(warningCount)}</p>
        </div>
      </div>

      <div className="mb-4 text-sm text-gray-600">
        Showing <span className="font-bold text-indigo-600">{filteredAndSorted.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + rowsPerPage, filteredAndSorted.length)}</span> of <span className="font-bold">{filteredAndSorted.length}</span> filtered bins
        <span className="ml-2">from <span className="font-bold">{departmentFiltered.length}</span> department bins</span>
        {showExpiredOnly && <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold">กรอง: ปัญหาเท่านั้น</span>}
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('currentLocation')}>Location <SortIcon field="currentLocation" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('partNumber')}>Part Number <SortIcon field="partNumber" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('quantity')}>Quantity <SortIcon field="quantity" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('lastUpdated')}>Last Update <SortIcon field="lastUpdated" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('lastEmployeeId')}>Last Employee <SortIcon field="lastEmployeeId" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Mfg Date</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Expiry Date</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">สถานะอายุ</th>
              {showDeptColumn && <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('department')}>Department <SortIcon field="department" /></th>}
            </tr>
          </thead>
          <tbody>
            {paginatedInventory.map((status, index) => {
              const expiryStatus = getExpiryStatus(status.expiryDate);
              const rowBg =
                expiryStatus?.level === 'expired' ? 'bg-red-50' :
                expiryStatus?.level === 'warning' ? 'bg-yellow-50' : '';
              return (
                <tr key={index} className={`border-b hover:bg-gray-50 ${rowBg}`}>
                  <td className="px-4 py-2 text-sm">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">{status.currentLocation}</span>
                  </td>
                  <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{status.partNumber}</td>
                  <td className="px-4 py-2 text-sm">{formatNumber(status.quantity)}</td>
                  <td className="px-4 py-2 text-sm">{new Date(status.lastUpdated).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' })}</td>
                  <td className="px-4 py-2 text-sm">{status.lastEmployeeId}</td>
                  <td className="px-4 py-2 text-sm text-gray-600">{status.mfgDate || <span className="text-gray-300">—</span>}</td>
                  <td className="px-4 py-2 text-sm text-gray-600">{status.expiryDate || <span className="text-gray-300">—</span>}</td>
                  <td className="px-4 py-2 text-sm"><ExpiryBadge expiryDate={status.expiryDate} /></td>
                  {showDeptColumn && <td className="px-4 py-2 text-sm">{status.department}</td>}
                </tr>
              );
            })}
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
        {departmentFiltered.length === 0 && <p className="text-center text-gray-500 py-8">No items in inventory</p>}
      </div>
    </div>
  );
};

export default InventoryPage;
