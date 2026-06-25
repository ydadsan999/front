import React, { useState, useEffect, useRef } from 'react';
import { QrCode, LogOut, Users, History, Package, MapPin, TrendingUp, Settings, RefreshCw } from 'lucide-react';
import { authAPI, inventoryAPI, departmentsAPI, departmentGroupsAPI } from './services/api';

// Utils
import { BANGKOK_TIME_ZONE, getCsvDateFromFileName, getScannedAtFromCsvTime } from './utils/dateUtils';
import { parseQRCode, isLocatorScan, getLocatorHelpText } from './utils/inventoryUtils';
import { parseCsvLine, normalizeScanCsvColumns } from './utils/csvUtils';

// Components
import CustomModal from './components/CustomModal';
import LoginPage from './components/LoginPage';
import ScanPage from './components/ScanPage';
import InventoryPage from './components/InventoryPage';
import InventoryByPartPage from './components/InventoryByPartPage';
import InventoryByLocatorPage from './components/InventoryByLocatorPage';
import HistoryPage from './components/HistoryPage';
import UsersPage from './components/UsersPage';
import DepartmentsPage from './components/DepartmentsPage';
import DepartmentGroupsPage from './components/DepartmentGroupsPage';
import ReQuantityPage from './components/ReQuantityPage';

const ITEM_UPLOAD_TIMEOUT_MS = 60000;

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('login');
  const [scanInput, setScanInput] = useState('');
  const [currentLocator, setCurrentLocator] = useState('');
  const [scanFeedback, setScanFeedback] = useState([]);
  const [submitProgress, setSubmitProgress] = useState({ completed: 0, total: 0, title: 'รอสักครู่น้าา' });
  const [pendingScans, setPendingScans] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [pendingUser, setPendingUser] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState('all');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [allDepartments, setAllDepartments] = useState([]);
  const [departmentGroupsData, setDepartmentGroupsData] = useState({});
  const [modalState, setModalState] = useState({ isOpen: false, title: '', message: '', type: 'info', showCancel: false, onConfirm: null });
  const scanInputRef = useRef(null);

  const showModal = ({ title = '', message, type = 'info', showCancel = false, onConfirm = null }) => {
    setModalState({ isOpen: true, title, message, type, showCancel, onConfirm });
  };
  const hideModal = () => setModalState(prev => ({ ...prev, isOpen: false }));

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('currentUser');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
        setCurrentPage(user.role === 'Guest' ? 'inventory' : 'scan');
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('currentUser');
      }
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const loadData = async () => {
      try {
        const [depts, groups] = await Promise.all([departmentsAPI.getAll(), departmentGroupsAPI.getAll()]);
        setAllDepartments(depts.map(d => d.name));
        const groupsObj = {};
        groups.forEach(g => { groupsObj[g.groupName] = g.departments; });
        setDepartmentGroupsData(groupsObj);
      } catch (error) {
        console.error('Error loading data:', error);
        setAllDepartments([]);
        setDepartmentGroupsData({});
      }
    };
    loadData();
  }, [currentUser]);

  useEffect(() => {
    if (currentPage === 'scan' && scanInputRef.current) {
      scanInputRef.current.focus();
    }
  }, [currentPage, scanFeedback]);

  const handleLogin = async (scannedId) => {
    try {
      const result = await authAPI.login(scannedId);
      if (result.requiresPassword) {
        setPendingUser(result.user);
        setShowPasswordPrompt(true);
      } else if (result.token) {
        localStorage.setItem('token', result.token);
        localStorage.setItem('currentUser', JSON.stringify(result.user));
        setCurrentUser(result.user);
        setCurrentPage(result.user.role === 'Guest' ? 'inventory' : 'scan');
        if (result.user.role === 'Guest') {
          showModal({ title: 'Welcome Guest!', message: `Welcome! You're logged in as a guest. You can view inventory data but cannot make changes.`, type: 'info' });
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      showModal({ title: 'Login Failed', message: 'Unable to connect to the server. Please check if the API is running.', type: 'error' });
    }
  };

  const handlePasswordSubmit = async () => {
    try {
      const result = await authAPI.verifyPassword(pendingUser.id, passwordInput);
      if (result.token) {
        localStorage.setItem('token', result.token);
        localStorage.setItem('currentUser', JSON.stringify(result.user));
        setCurrentUser(result.user);
        setCurrentPage('scan');
        setShowPasswordPrompt(false);
        setPasswordInput('');
        setPendingUser(null);
      }
    } catch (error) {
      console.error('Password verification error:', error);
      showModal({ title: 'Incorrect Password', message: 'The password you entered is incorrect. Please try again.', type: 'error' });
      setPasswordInput('');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentPage('login');
    setCurrentLocator('');
    setScanFeedback([]);
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
  };

  const handleScan = async (value) => {
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) return;
    if (/^\d+$/.test(trimmed)) {
      showModal({ title: 'Invalid Scan', message: 'Employee ID detected. Please use the login page to scan your badge.', type: 'warning' });
      setScanInput('');
      return;
    }
    if (isLocatorScan(trimmed, currentUser?.department)) {
      setCurrentLocator(trimmed);
      setScanInput('');
      return;
    }
    if (!currentLocator) {
      showModal({ title: 'No Locator Set', message: getLocatorHelpText(currentUser?.department), type: 'warning' });
      setScanInput('');
      return;
    }
    const parsed = parseQRCode(value.trim());
    if (!parsed) {
      showModal({ title: 'Invalid QR Code', message: 'The QR code format is not recognized. Please scan a valid item code.', type: 'error' });
      setScanInput('');
      return;
    }
    const { itemId, partNumber, quantity } = parsed;
    const status = currentLocator === 'OUT' ? 'OUT' : 'Stored';
    const scannedAt = new Date();
    const timeString = scannedAt.toLocaleTimeString('en-US', { timeZone: BANGKOK_TIME_ZONE });
    const newScan = {
      itemId, partNumber, quantity, locator: currentLocator,
      department: currentUser.department, scannedBy: currentUser.id,
      status, time: timeString, scannedAt: scannedAt.toISOString()
    };
    setPendingScans(prev => [newScan, ...prev]);
    setScanFeedback(prev => [{ time: timeString, locator: currentLocator, itemId, partNumber, quantity, status }, ...prev]);
    setScanInput('');
  };

  const handleScanKeyPress = (e) => {
    if (e.key === 'Enter') handleScan(scanInput);
  };

  const handleClearInventory = async () => {
    showModal({
      title: 'Clear Inventory?',
      message: currentUser.role === 'Admin'
        ? 'This will clear ALL inventory data. This action cannot be undone.'
        : `This will clear all inventory for ${currentUser.department}. This action cannot be undone.`,
      type: 'confirm',
      showCancel: true,
      onConfirm: async () => {
        try {
          const dept = currentUser.role === 'Admin' ? 'ALL' : currentUser.department;
          await inventoryAPI.clearInventory(dept, currentUser.id);
          showModal({ title: 'Success', message: 'Inventory cleared successfully!', type: 'success' });
          window.location.reload();
        } catch (error) {
          console.error('Clear error:', error);
          showModal({ title: 'Error', message: 'Failed to clear inventory. Please try again.', type: 'error' });
        }
      }
    });
  };

  const handleSubmitAllScans = async () => {
    if (pendingScans.length === 0) {
      showModal({ title: 'No Scans', message: 'No scans to submit.', type: 'warning' });
      return;
    }
    showModal({
      title: 'Submit All Scans?',
      message: `Submit ${pendingScans.length} scans?`,
      type: 'confirm',
      showCancel: true,
      onConfirm: async () => {
        setIsSubmitting(true);
        setSubmitProgress({ completed: 0, total: pendingScans.length, title: 'รอสักครู่น้าา' });

        const today = new Date();
        const departmentCode = (currentUser.department || 'DEP').replace(/\s+/g, '').slice(0, 3).toUpperCase();
        const dateTimeStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')} ${String(today.getHours()).padStart(2, '0')}-${String(today.getMinutes()).padStart(2, '0')}`;
        const fileName = `Frontline_${departmentCode}_${dateTimeStr}.csv`;

        const headers = ['ItemId', 'PartNumber', 'Quantity', 'Locator', 'Department', 'ScannedBy', 'Status', 'Time'];
        const newRows = pendingScans.map(scan => [
          scan.itemId, scan.partNumber, scan.quantity, scan.locator,
          scan.department, scan.scannedBy, scan.status, scan.time
        ]);
        const csvContent = [headers.join(','), ...newRows.map(row => row.join(','))].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        let successCount = 0;
        let failCount = 0;
        for (const scan of pendingScans) {
          try {
            await inventoryAPI.scan({
              itemId: scan.itemId, partNumber: scan.partNumber, quantity: scan.quantity,
              locator: scan.locator, department: scan.department, scannedBy: scan.scannedBy,
              status: scan.status, scannedAt: scan.scannedAt
            });
            successCount++;
          } catch (error) {
            console.error('Submit error:', error);
            failCount++;
          } finally {
            setSubmitProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
          }
        }

        setIsSubmitting(false);
        setSubmitProgress({ completed: 0, total: 0, title: 'รอสักครู่น้าาา' });

        if (failCount === 0) {
          showModal({ title: 'เรียบร้อยแล้วจ้าาา', message: `ข้อมูล ${successCount} ครั้งแสกนถูกบันทึกเรียบร้อยแล้วจ้า`, type: 'success' });
          setPendingScans([]);
          setScanFeedback([]);
        } else {
          showModal({
            title: 'Partial Success',
            message: `${successCount} succeeded, ${failCount} failed. Each item times out after ${ITEM_UPLOAD_TIMEOUT_MS / 1000} seconds. CSV exported to ${fileName}.`,
            type: 'warning'
          });
        }
      }
    });
  };

  const handleClearAllScans = () => {
    if (pendingScans.length === 0) return;
    showModal({
      title: 'Clear All Scans?',
      message: `Delete all ${pendingScans.length} pending scans?`,
      type: 'confirm',
      showCancel: true,
      onConfirm: () => {
        setPendingScans([]);
        setScanFeedback([]);
        showModal({ title: 'Cleared!', message: 'All pending scans cleared.', type: 'success' });
      }
    });
  };

  const handleImportCSV = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target.result;
        const lines = text.split('\n').filter(line => line.trim());
        const dataLines = lines.slice(1);
        const csvDate = getCsvDateFromFileName(file.name);
        const importedScans = dataLines.map(line => {
          const [itemId, partNumber, quantity, locator, department, scannedBy, status, time] =
            normalizeScanCsvColumns(parseCsvLine(line));
          return {
            itemId: (itemId || '').trim(),
            partNumber: (partNumber || '').trim(),
            quantity: parseInt(quantity, 10),
            locator: (locator || '').trim(),
            department: (department || '').trim(),
            scannedBy: (scannedBy || '').trim(),
            status: (status || '').trim(),
            time: (time || '').trim(),
            scannedAt: getScannedAtFromCsvTime(time, csvDate)
          };
        });
        if (importedScans.length === 0) {
          showModal({ title: 'Empty File', message: 'No data found in CSV file.', type: 'warning' });
          return;
        }
        setIsSubmitting(true);
        setSubmitProgress({ completed: 0, total: importedScans.length, title: 'Importing Scans' });
        let successCount = 0;
        let errorCount = 0;
        for (const scan of importedScans) {
          try {
            await inventoryAPI.scan({
              itemId: scan.itemId, partNumber: scan.partNumber, quantity: scan.quantity,
              locator: scan.locator, department: scan.department, scannedBy: scan.scannedBy,
              status: scan.status, scannedAt: scan.scannedAt
            });
            successCount++;
          } catch (error) {
            console.error('Import error:', error);
            errorCount++;
          } finally {
            setSubmitProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
          }
        }
        setIsSubmitting(false);
        setSubmitProgress({ completed: 0, total: 0, title: 'รอสักครู่น้าา' });
        const message = errorCount > 0
          ? `✓ Uploaded: ${successCount}\n✗ Errors: ${errorCount}\nEach item times out after ${ITEM_UPLOAD_TIMEOUT_MS / 1000} seconds.`
          : `✓ All ${successCount} items uploaded successfully!`;
        showModal({ title: 'Import Complete', message, type: successCount > 0 ? 'success' : 'error' });
        event.target.value = '';
      } catch (error) {
        console.error('CSV parse error:', error);
        showModal({ title: 'Import Failed', message: 'Failed to read CSV file. Please check file format.', type: 'error' });
        setIsSubmitting(false);
      }
    };
    reader.readAsText(file);
  };

  // ── Password prompt screen ──────────────────────────────────────────────────
  if (showPasswordPrompt) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <CustomModal isOpen={modalState.isOpen} onClose={hideModal} onConfirm={modalState.onConfirm} title={modalState.title} message={modalState.message} type={modalState.type} showCancel={modalState.showCancel} />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Password Required</h2>
            <p className="text-gray-600 mb-4 text-center">{pendingUser.name} ({pendingUser.role})</p>
            <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()} placeholder="Enter password" className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg mb-4 text-lg focus:outline-none focus:border-blue-500" autoFocus />
            <div className="flex gap-3">
              <button onClick={handlePasswordSubmit} className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition">Login</button>
              <button onClick={() => { setShowPasswordPrompt(false); setPendingUser(null); setPasswordInput(''); }} className="flex-1 bg-gray-300 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-400 transition">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) return <LoginPage onLogin={handleLogin} />;

  const canScan = ['Admin', 'Prod Lead', 'Operator'].includes(currentUser.role);
  const canManageUsers = ['Admin', 'Prod Lead'].includes(currentUser.role);
  const canManageDepartments = currentUser.role === 'Admin';
  const canReQuantity = currentUser.role === 'Admin' || currentUser.department === 'PIM';

  return (
    <div className="min-h-screen bg-gray-50">
      <CustomModal isOpen={modalState.isOpen} onClose={hideModal} onConfirm={modalState.onConfirm} title={modalState.title} message={modalState.message} type={modalState.type} showCancel={modalState.showCancel} />

      {/* Navbar */}
      <nav className="bg-[#112140] text-white shadow-lg">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-4 xl:px-6 2xl:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="lg:hidden text-white hover:bg-indigo-700 p-2 rounded-lg transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <div className="flex items-center gap-3">
                <img src="/logo-mbk.png" alt="MBK Logo" className="hidden lg:block h-14" />
                <h1 className="text-xl lg:text-2xl font-bold">Frontline Inventory System</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm">
                {currentUser.name} ({currentUser.role})
                {currentUser.department && ` - ${currentUser.department}`}
              </span>
              <button onClick={handleLogout} className="flex items-center gap-2 bg-[#0D1A33] px-4 py-2 rounded-lg hover:bg-[#0A1428] transition">
                <LogOut size={18} />Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="fixed left-0 top-0 h-full w-64 bg-white shadow-xl z-50 lg:hidden overflow-y-auto">
            <div className="p-4 bg-[#112140] text-white">
              <div className="flex justify-between items-center mb-2">
                <h2 className="font-bold text-lg">Menu</h2>
                <button onClick={() => setIsMobileMenuOpen(false)}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
              <p className="text-sm font-semibold">{currentUser.name}</p>
              <p className="text-sm text-indigo-200">{currentUser.role}</p>
              <p className="text-sm text-indigo-200">{currentUser.department}</p>
            </div>
            <div className="p-4 space-y-2 pb-20">
              {canScan && <button onClick={() => { setCurrentPage('scan'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'scan' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><QrCode size={20} />Scan</button>}
              {canReQuantity && <button onClick={() => { setCurrentPage('reQuantity'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'reQuantity' ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white opacity-70 hover:opacity-100'}`}><RefreshCw size={20} />Re-Qty</button>}
              <button onClick={() => { setCurrentPage('inventory'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventory' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><Package size={20} />Inventory</button>
              <button onClick={() => { setCurrentPage('inventoryByPart'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventoryByPart' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><TrendingUp size={20} />By Part Number</button>
              <button onClick={() => { setCurrentPage('inventoryByLocator'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventoryByLocator' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><MapPin size={20} />By Locator</button>
              <button onClick={() => { setCurrentPage('history'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'history' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><History size={20} />History</button>
              {canManageUsers && <button onClick={() => { setCurrentPage('users'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'users' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><Users size={20} />Users</button>}
              {canManageDepartments && <button onClick={() => { setCurrentPage('departments'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'departments' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><Settings size={20} />Departments</button>}
              {canManageDepartments && <button onClick={() => { setCurrentPage('departmentGroups'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'departmentGroups' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><Users size={20} />Dept Groups</button>}
              <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 font-semibold mt-4"><LogOut size={20} />Logout</button>
            </div>
          </div>
        </>
      )}

      <div className="mx-auto w-full max-w-[1800px] px-4 py-6 xl:px-6 2xl:px-8">
        {/* Desktop Tab Bar */}
        <div className="hidden lg:flex gap-2 mb-6 flex-wrap">
          {canScan && <button onClick={() => setCurrentPage('scan')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'scan' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><QrCode size={18} />Scan</button>}
          {canReQuantity && <button onClick={() => setCurrentPage('reQuantity')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'reQuantity' ? 'bg-blue-600 text-white' : 'bg-blue-600 text-white opacity-70 hover:opacity-100'}`}><RefreshCw size={18} />Re-Qty</button>}
          <button onClick={() => setCurrentPage('inventory')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventory' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Package size={18} />Inventory</button>
          <button onClick={() => setCurrentPage('inventoryByPart')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventoryByPart' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><TrendingUp size={18} />By Part Number</button>
          <button onClick={() => setCurrentPage('inventoryByLocator')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventoryByLocator' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><MapPin size={18} />By Locator</button>
          <button onClick={() => setCurrentPage('history')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'history' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><History size={18} />History</button>
          {canManageUsers && <button onClick={() => setCurrentPage('users')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'users' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Users size={18} />Users</button>}
          {canManageDepartments && <button onClick={() => setCurrentPage('departments')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'departments' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Settings size={18} />Departments</button>}
          {canManageDepartments && <button onClick={() => setCurrentPage('departmentGroups')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'departmentGroups' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Users size={18} />Dept Groups</button>}
        </div>

        {/* Page Router */}
        {currentPage === 'scan' && canScan && (
          <ScanPage
            scanInput={scanInput} setScanInput={setScanInput}
            handleScanKeyPress={handleScanKeyPress}
            currentLocator={currentLocator}
            locatorHelpText={getLocatorHelpText(currentUser?.department)}
            scanFeedback={scanFeedback} scanInputRef={scanInputRef}
            pendingScans={pendingScans}
            handleSubmitAll={handleSubmitAllScans}
            handleClearAll={handleClearAllScans}
            isSubmitting={isSubmitting}
            handleImportCSV={handleImportCSV}
            submitProgress={submitProgress}
          />
        )}
        {currentPage === 'inventory' && <InventoryPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} onClearInventory={handleClearInventory} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'inventoryByPart' && <InventoryByPartPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'inventoryByLocator' && <InventoryByLocatorPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'history' && <HistoryPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'users' && <UsersPage currentUser={currentUser} allDepartments={allDepartments} departmentGroupsData={departmentGroupsData} showModal={showModal} />}
        {currentPage === 'departments' && <DepartmentsPage showModal={showModal} />}
        {currentPage === 'departmentGroups' && <DepartmentGroupsPage showModal={showModal} />}
        {currentPage === 'reQuantity' && canReQuantity && <ReQuantityPage />}
      </div>
    </div>
  );
};

export default App;
