import { authAPI, inventoryAPI, transactionsAPI, usersAPI, departmentsAPI, departmentGroupsAPI } from './services/api';
import React, { useState, useEffect, useRef } from 'react';
import {Camera, UserCircle , QrCode, LogOut, Users, History, Package, MapPin, TrendingUp, Download, Trash2, Settings } from 'lucide-react';

// Custom Modal Component
const CustomModal = ({ isOpen, onClose, onConfirm, title, message, type = 'info', showCancel = false }) => {
  if (!isOpen) return null;

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return { icon: '✓', iconBg: 'bg-green-100', iconColor: 'text-green-600', buttonBg: 'bg-green-600 hover:bg-green-700' };
      case 'error':
        return { icon: '✕', iconBg: 'bg-red-100', iconColor: 'text-red-600', buttonBg: 'bg-red-600 hover:bg-red-700' };
      case 'warning':
        return { icon: '⚠', iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600', buttonBg: 'bg-yellow-600 hover:bg-yellow-700' };
      case 'confirm':
        return { icon: '?', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', buttonBg: 'bg-blue-600 hover:bg-blue-700' };
      default:
        return { icon: 'ℹ', iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', buttonBg: 'bg-[#112140] hover:bg-indigo-700' };
    }
  };

  const styles = getTypeStyles();

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-4 transform transition-all scale-100 opacity-100">
        <div className="flex flex-col items-center">
          <div className={`${styles.iconBg} ${styles.iconColor} rounded-full w-16 h-16 flex items-center justify-center text-3xl font-bold mb-4`}>
            {styles.icon}
          </div>
          {title && <h3 className="text-xl font-bold text-gray-800 mb-2 text-center">{title}</h3>}
          <p className="text-gray-600 text-center mb-6">{message}</p>
          <div className="flex gap-3 w-full">
            {showCancel && (
              <button onClick={onClose} className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition">
                Cancel
              </button>
            )}
            <button onClick={() => { if (onConfirm) onConfirm(); onClose(); }} className={`flex-1 px-6 py-3 text-white rounded-lg font-semibold transition ${styles.buttonBg}`}>
              {showCancel ? 'Confirm' : 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Parse QR code
const parseQRCode = (qrCode) => {
  if (qrCode.includes(',')) {
    const groups = qrCode.split(',');
    if (groups.length >= 6) {
      return { itemId: qrCode, partNumber: groups[2].trim(), quantity: parseInt(groups[5].trim()) || 1 };
    }
  }
  if (qrCode.includes('.')) {
    const groups = qrCode.split('.');
    if (groups.length >= 2) {
      return { itemId: qrCode, partNumber: groups[0].trim(), quantity: parseInt(groups[1].trim()) || 1 };
    }
  }
  return null;
};

const getViewableDepartments = (user, departments, groupsData) => {
  if (!user) return [];
  if (user.viewAccess === 'all') return departments || [];
  if (user.viewAccess === 'own') return [user.department];
  if (groupsData && groupsData[user.viewAccess]) return groupsData[user.viewAccess];
  return [user.department];
};

const hasMultiDepartmentAccess = (user, groupsData) => {
  if (!user) return false;
  if (user.viewAccess === 'all') return true;
  if (user.viewAccess === 'own') return false;
  if (groupsData && groupsData[user.viewAccess]) return groupsData[user.viewAccess].length > 1;
  return false;
};

const escapeCsvValue = (value) => {
  const stringValue = value == null ? '' : String(value);
  return /[",\r\n]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
};

const formatCsvRow = (row) => row.map(escapeCsvValue).join(',');

const parseCsvLine = (line) => {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current);
  return values;
};

const normalizeScanCsvColumns = (columns) => {
  if (columns.length <= 8) return columns;
  return [
    columns.slice(0, columns.length - 7).join(','),
    ...columns.slice(-7)
  ];
};

const exportToExcel = (data, filename) => {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }
  const headers = Object.keys(data[0]);
  const csvContent = [
    formatCsvRow(headers),
    ...data.map(row => formatCsvRow(headers.map(header => row[header] ?? '')))
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const formatNumber = (value) => {
  const number = parseInt(value, 10);
  if (!Number.isFinite(number)) return value;
  return number.toLocaleString('en-US');
};

const BANGKOK_TIME_ZONE = 'Asia/Bangkok';

const getBangkokDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BANGKOK_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date).reduce((acc, part) => {
    if (part.type !== 'literal') {
      acc[part.type] = part.value;
    }
    return acc;
  }, {});

  return `${parts.year}-${parts.month}-${parts.day}`;
};

const getCsvDateFromFileName = (fileName) => {
  const match = (fileName || '').match(/_(\d{4}-\d{2}-\d{2})[ T]/);
  return match ? match[1] : getBangkokDateString();
};

const getScannedAtFromCsvTime = (timeValue, fallbackDate) => {
  const trimmed = (timeValue || '').trim();
  if (!trimmed) return null;

  const fullDate = new Date(trimmed);
  if (!Number.isNaN(fullDate.getTime())) return fullDate.toISOString();

  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const seconds = match[3] || '00';
  const meridiem = match[4]?.toUpperCase();

  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  return `${fallbackDate}T${String(hours).padStart(2, '0')}:${minutes}:${seconds}+07:00`;
};

const MOLDING_AND_TRIMING_DEPARTMENT = '842 - MOLDING AND TRIMING';

const isMoldingAndTrimingDepartment = (department) =>
  (department || '').trim().toUpperCase() === MOLDING_AND_TRIMING_DEPARTMENT;

const isPigmentLocator = (value) => /^PIGMENT-[A-Z0-9]+-[A-Z0-9]+$/.test(value);

const isStandardLocator = (value) => /^[A-Z]\d{3}$/.test(value);

const isLocatorScan = (value, department) =>
  value === 'OUT' ||
  (isMoldingAndTrimingDepartment(department)
    ? isPigmentLocator(value)
    : isStandardLocator(value));

const getLocatorHelpText = (department) =>
  isMoldingAndTrimingDepartment(department)
    ? 'Scan Locator first (PIGMENT-A1-01 or OUT)'
    : 'Scan Locator first (A001, B204, or OUT)';

const DepartmentFilterDropdown = ({ currentUser, selectedDepartment, onSelectDepartment, departments, groupsData }) => {
  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  if (viewableDepts.length <= 1) return <span className="text-indigo-600 font-bold">{viewableDepts[0] || 'No Department'}</span>;
  return (
    <select value={selectedDepartment} onChange={(e) => onSelectDepartment(e.target.value)} className="text-bg-[#0A1428] font-bold bg-white border-2 border-[#112140] rounded-lg px-3 py-1 focus:outline-none focus:border-[#1c2638] cursor-pointer">
      <option value="all">All Departments ({viewableDepts.length})</option>
      <option disabled>────────────</option>
      {viewableDepts.map(dept => <option key={dept} value={dept}>{dept}</option>)}
    </select>
  );
};

const DatabaseLoader = ({ message }) => (
  <div className="bg-white rounded-lg shadow-md p-6">
    <div className="flex flex-col items-center justify-center py-8 gap-4">
      <div className="loader" aria-hidden="true"></div>
      <p className="text-center text-gray-500">{message}</p>
    </div>
  </div>
);

const SubmissionOverlay = ({ isOpen, title, completed, total }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-45 backdrop-blur-sm px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl p-8">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="loader" aria-hidden="true"></div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">{title}</h3>
            <p className="mt-2 text-gray-600">กำลังบันทึกข้อมูล...</p>
          </div>
          <div className="w-full rounded-xl bg-gray-100 px-4 py-3">
            <p className="text-sm text-gray-500">ตอนนี้เรียบร้อยแล้ว</p>
            <p className="text-3xl font-bold text-[#112140]">
              {formatNumber(completed)} / {formatNumber(total)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('login');
  const [scanInput, setScanInput] = useState('');
  const [currentLocator, setCurrentLocator] = useState('');
  const [scanFeedback, setScanFeedback] = useState([]);
  const [submitProgress, setSubmitProgress] = useState({ completed: 0, total: 0, title: 'รอสักครู่น้าา' });
  const ITEM_UPLOAD_TIMEOUT_MS = 60000;
  const [pendingScans, setPendingScans] = useState([]); // ← ADD THIS
  const [isSubmitting, setIsSubmitting] = useState(false); // ← ADD THIS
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
    const checkExistingLogin = () => {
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
    };
    checkExistingLogin();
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
      //setScanFeedback([]);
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
    try {
      // Store scan locally instead of submitting immediately
      const scannedAt = new Date();
      const timeString = scannedAt.toLocaleTimeString('en-US', { timeZone: BANGKOK_TIME_ZONE });
      
      const newScan = {
        itemId,
        partNumber,
        quantity,
        locator: currentLocator,
        department: currentUser.department,
        scannedBy: currentUser.id,
        status,
        time: timeString,
        scannedAt: scannedAt.toISOString()
      };

      setPendingScans(prev => [newScan, ...prev]); // Store locally
      setScanFeedback(prev => [{ time: timeString, locator: currentLocator, itemId, partNumber, quantity, status }, ...prev]);
      setScanInput('');
    } catch (error) {
      console.error('Scan error:', error);
      showModal({ title: 'Scan Failed', message: 'Failed to process the scan. Please try again.', type: 'error' });
      setScanInput('');
    }
  };

  const handleScanKeyPress = (e) => {
    if (e.key === 'Enter') handleScan(scanInput);
  };

  const handleClearInventory = async () => {
    showModal({
      title: 'Clear Inventory?',
      message: currentUser.role === 'Admin' ? 'This will clear ALL inventory data. This action cannot be undone.' : `This will clear all inventory for ${currentUser.department}. This action cannot be undone.`,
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
        
        // AUTO-EXPORT TO CSV BEFORE SUBMITTING
        const today = new Date();
        const departmentCode = (currentUser.department || 'DEP').replace(/\s+/g, '').slice(0, 3).toUpperCase();
        const dateTimeStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')} ${String(today.getHours()).padStart(2, '0')}-${String(today.getMinutes()).padStart(2, '0')}`;
        const fileName = `Frontline_${departmentCode}_${dateTimeStr}.csv`;
        
        const headers = ['ItemId', 'PartNumber', 'Quantity', 'Locator', 'Department', 'ScannedBy', 'Status', 'Time'];
        
        const newRows = pendingScans.map(scan => [
          scan.itemId,
          scan.partNumber,
          scan.quantity,
          scan.locator,
          scan.department,
          scan.scannedBy,
          scan.status,
          scan.time
        ]);

        let csvContent;

        // Download CSV
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // NOW SUBMIT TO DATABASE
        let successCount = 0;
        let failCount = 0;

        for (const scan of pendingScans) {
          try {
            await inventoryAPI.scan({
              itemId: scan.itemId,
              partNumber: scan.partNumber,
              quantity: scan.quantity,
              locator: scan.locator,
              department: scan.department,
              scannedBy: scan.scannedBy,
              status: scan.status,
              scannedAt: scan.scannedAt
            });
            successCount++;
          } catch (error) {
            if (error.code === 'ECONNABORTED') {
              console.error(`Submit timeout after ${ITEM_UPLOAD_TIMEOUT_MS}ms:`, error);
            } else {
              console.error('Submit error:', error);
            }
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
        
        // Skip header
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

        // Upload all items to database
        setIsSubmitting(true);
        setSubmitProgress({ completed: 0, total: importedScans.length, title: 'Importing Scans' });
        let successCount = 0;
        let errorCount = 0;

        for (const scan of importedScans) {
          try {
            await inventoryAPI.scan({
              itemId: scan.itemId,
              partNumber: scan.partNumber,
              quantity: scan.quantity,
              locator: scan.locator,
              department: scan.department,
              scannedBy: scan.scannedBy,
              status: scan.status,
              scannedAt: scan.scannedAt
            });
            successCount++;
          } catch (error) {
            if (error.code === 'ECONNABORTED') {
              console.error(`Import timeout after ${ITEM_UPLOAD_TIMEOUT_MS}ms:`, error);
            } else {
              console.error('Import error:', error);
            }
            errorCount++;
          } finally {
            setSubmitProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
          }
        }

        setIsSubmitting(false);
        setSubmitProgress({ completed: 0, total: 0, title: 'รอสักครู่น้าา' });

        // Show result
        const message = errorCount > 0 
          ? `✓ Uploaded: ${successCount}\n✗ Errors: ${errorCount}\nEach item times out after ${ITEM_UPLOAD_TIMEOUT_MS / 1000} seconds.`
          : `✓ All ${successCount} items uploaded successfully!`;

        showModal({ 
          title: 'Import Complete', 
          message: message, 
          type: successCount > 0 ? 'success' : 'error' 
        });

        // Reset file input
        event.target.value = '';

      } catch (error) {
        console.error('CSV parse error:', error);
        showModal({ title: 'Import Failed', message: 'Failed to read CSV file. Please check file format.', type: 'error' });
        setIsSubmitting(false);
      }
    };

    reader.readAsText(file);
  };

  

  

  if (showPasswordPrompt) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <CustomModal
          isOpen={modalState.isOpen}
          onClose={hideModal}
          onConfirm={modalState.onConfirm}
          title={modalState.title}
          message={modalState.message}
          type={modalState.type}
          showCancel={modalState.showCancel}
        />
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

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const canScan = ['Admin', 'Prod Lead', 'Operator'].includes(currentUser.role);
  const canManageUsers = ['Admin', 'Prod Lead'].includes(currentUser.role);
  const canManageDepartments = currentUser.role === 'Admin';
  const canClearInventory = ['Admin', 'Prod Lead', 'Operator'].includes(currentUser.role);
  const isGuest = currentUser.role === 'Guest';

  return (
    <div className="min-h-screen bg-gray-50">
      <CustomModal isOpen={modalState.isOpen} onClose={hideModal} onConfirm={modalState.onConfirm} title={modalState.title} message={modalState.message} type={modalState.type} showCancel={modalState.showCancel} />
      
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
              {canScan && (
                <button onClick={() => { setCurrentPage('scan'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'scan' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  <QrCode size={20} />Scan
                </button>
              )}
              <button onClick={() => { setCurrentPage('inventory'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventory' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                <Package size={20} />Inventory
              </button>
              <button onClick={() => { setCurrentPage('inventoryByPart'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventoryByPart' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                <TrendingUp size={20} />By Part Number
              </button>
              <button onClick={() => { setCurrentPage('inventoryByLocator'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'inventoryByLocator' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                <MapPin size={20} />By Locator
              </button>
              <button onClick={() => { setCurrentPage('history'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'history' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                <History size={20} />History
              </button>
              {canManageUsers && (
                <button onClick={() => { setCurrentPage('users'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'users' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  <Users size={20} />Users
                </button>
              )}
              {canManageDepartments && (
                <button onClick={() => { setCurrentPage('departments'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'departments' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  <Settings size={20} />Departments
                </button>
              )}
              {canManageDepartments && (
                <button onClick={() => { setCurrentPage('departmentGroups'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg font-semibold transition ${currentPage === 'departmentGroups' ? 'bg-[#112140] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  <Users size={20} />Dept Groups
                </button>
              )}
              
              {/* Logout button at the end of the list */}
              <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 font-semibold mt-4">
                <LogOut size={20} />Logout
              </button>
            </div>
          </div>
        </>
      )}

      <div className="mx-auto w-full max-w-[1800px] px-4 py-6 xl:px-6 2xl:px-8">
        <div className="hidden lg:flex gap-2 mb-6 flex-wrap">
          {canScan && (<button onClick={() => setCurrentPage('scan')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'scan' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><QrCode size={18} />Scan</button>)}
          <button onClick={() => setCurrentPage('inventory')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventory' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Package size={18} />Inventory</button>
          <button onClick={() => setCurrentPage('inventoryByPart')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventoryByPart' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><TrendingUp size={18} />By Part Number</button>
          <button onClick={() => setCurrentPage('inventoryByLocator')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'inventoryByLocator' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><MapPin size={18} />By Locator</button>
          <button onClick={() => setCurrentPage('history')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'history' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><History size={18} />History</button>
          {canManageUsers && (<button onClick={() => setCurrentPage('users')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'users' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Users size={18} />Users</button>)}
          {canManageDepartments && (<button onClick={() => setCurrentPage('departments')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'departments' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Settings size={18} />Departments</button>)}
          {canManageDepartments && (<button onClick={() => setCurrentPage('departmentGroups')} className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${currentPage === 'departmentGroups' ? 'bg-[#112140] text-white' : 'bg-white text-gray-700 hover:bg-gray-200'}`}><Users size={18} />Dept Groups</button>)}
        </div>

        {currentPage === 'scan' && canScan && <ScanPage scanInput={scanInput} setScanInput={setScanInput} handleScanKeyPress={handleScanKeyPress} currentLocator={currentLocator} locatorHelpText={getLocatorHelpText(currentUser?.department)} scanFeedback={scanFeedback} scanInputRef={scanInputRef} pendingScans={pendingScans} handleSubmitAll={handleSubmitAllScans} handleClearAll={handleClearAllScans} isSubmitting={isSubmitting} handleImportCSV={handleImportCSV} submitProgress={submitProgress} />}
        {currentPage === 'inventory' && <InventoryPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} onClearInventory={handleClearInventory} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'inventoryByPart' && <InventoryByPartPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'inventoryByLocator' && <InventoryByLocatorPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'history' && <HistoryPage currentUser={currentUser} selectedDepartmentFilter={selectedDepartmentFilter} onSelectDepartment={setSelectedDepartmentFilter} departments={allDepartments} groupsData={departmentGroupsData} />}
        {currentPage === 'users' && <UsersPage currentUser={currentUser} allDepartments={allDepartments} departmentGroupsData={departmentGroupsData} showModal={showModal} />}
        {currentPage === 'departments' && <DepartmentsPage showModal={showModal} />}
        {currentPage === 'departmentGroups' && <DepartmentGroupsPage showModal={showModal} />}
      </div>
    </div>
  );
};

const LoginPage = ({ onLogin }) => {
  const [input, setInput] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);
  const handleKeyPress = (e) => { if (e.key === 'Enter') { onLogin(input); setInput(''); } };
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-12 w-full max-w-2xl">
        <div className="text-center">
          <UserCircle className="mx-auto mb-6 text-[#112140]" size={80} />
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Frontline Inventory System</h1>
          <div className="bg-gradient-to-r from-[#112140] to-[#303640] text-white rounded-lg p-8 mt-8">
            <p className="text-2xl font-semibold mb-2">Please scan your Employee card</p>
            <p className="text-sm text-indigo-100">Press Enter to continue with guest</p>
            {input && (
              <div className="bg-white bg-opacity-20 rounded-lg p-4 mt-6 backdrop-blur-sm">
                <p className="text-sm font-semibold mb-1">Scanning...</p>
                <p className="text-3xl font-mono">{input}</p>
              </div>
            )}
          </div>
        </div>
        <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={handleKeyPress} onBlur={(e) => e.target.focus()} className="absolute opacity-0 pointer-events-none" autoFocus tabIndex={-1} />
      </div>
    </div>
  );
};

const ScanPage = ({ scanInput, setScanInput, handleScanKeyPress, currentLocator, locatorHelpText, scanFeedback, scanInputRef, pendingScans, handleSubmitAll, handleClearAll, isSubmitting, handleImportCSV, submitProgress }) => {
  const fileInputRef = useRef(null);
  
  useEffect(() => {
    const focusInput = () => {
      if (scanInputRef?.current) {
        scanInputRef.current.focus();
      }
    };

    // Focus on mount
    focusInput();

    // Refocus when page becomes active again
    window.addEventListener('focus', focusInput);

    return () => {
      window.removeEventListener('focus', focusInput);
    };
  }, [scanInputRef]);
  
  return (
    <div className="space-y-6">
      <SubmissionOverlay
        isOpen={isSubmitting}
        title={submitProgress?.title || 'รอสักครู่น้าา'}
        completed={submitProgress?.completed || 0}
        total={submitProgress?.total || 0}
      />

      {/* Import Button - At the very top */}
      <div className="flex justify-center">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 bg-[#112140] text-white px-6 py-3 rounded-lg hover:bg-[#0D1A33] transition font-semibold shadow-lg"
          disabled={isSubmitting}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Import
        </button>
      </div>

      {/* Hidden file input for CSV import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleImportCSV}
        className="hidden"
      />

      <div className="bg-gradient-to-r from-[#112140] to-[#303640] rounded-lg shadow-lg p-8 text-white">
        <div className="flex items-center justify-between mb-6">
          <div><h2 className="text-3xl font-bold mb-2">ลุยกันเลยย</h2></div>
          <QrCode size={64} className="opacity-80" />
        </div>
        <div className="bg-white bg-opacity-20 rounded-lg p-6 backdrop-blur-sm">
          <div className="text-center">
            <p className="text-lg font-semibold mb-2">Locator ปัจจุบัน:</p>
            <p className="text-5xl font-bold mb-4">{currentLocator || 'ยังไม่ระบุ'}</p>
            {!currentLocator && <p className="text-indigo-100">{locatorHelpText}</p>}
          </div>
          {scanInput && (
            <div className="bg-white bg-opacity-30 rounded-lg p-4 mt-4">
              <p className="text-sm font-semibold mb-1">Scanning...</p>
              <p className="text-2xl font-mono">{scanInput}</p>
            </div>
          )}
        </div>
      </div>
      <input
        ref={scanInputRef}
        type="text"
        value={scanInput}
        onChange={(e) => setScanInput(e.target.value)}
        onKeyPress={handleScanKeyPress}
        className="absolute opacity-0 pointer-events-none"
        tabIndex={-1}
        onBlur={() => {
          setTimeout(() => {
            if (scanInputRef?.current) {
              scanInputRef.current.focus();
            }
          }, 10);
        }}
      />
      
      {/* Pending Scans Warning Banner */}
      {pendingScans && pendingScans.length > 0 && (
        <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
          <div className="flex flex-col gap-4">
            <div>
              <p className="font-bold text-yellow-800 text-lg">⚠️ {pendingScans.length} ข้อมูลที่แสกนมา (ยังไม่บันทึก)</p>
              <p className="text-sm text-yellow-700">กดที่ปุ่ม "ส่งจ้า" เพื่อส่งข้อมูล</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleClearAll}
                className="flex items-center justify-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition font-semibold"
                disabled={isSubmitting}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="hidden lg:inline">Clear All</span>
                <span className="lg:hidden">ล้างการแสกน</span>
              </button>
              <button
                onClick={handleSubmitAll}
                className="flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition font-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>⏳ <span className="hidden lg:inline">Submitting...</span><span className="lg:hidden">รอสักครู่...</span></>
                ) : (
                  <>✓ <span className="hidden lg:inline">ส่งจ้า</span><span className="lg:hidden">ส่งจ้า</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {scanFeedback.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">QR Code ที่แสกนมาแล้ว</h3>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Time</th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Locator</th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Part Number</th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Quantity</th>
                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {scanFeedback.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm">{item.time}</td>
                    <td className="px-4 py-2 text-sm">{item.locator}</td>
                    <td className="px-4 py-2 text-sm font-mono whitespace-nowrap">{item.partNumber}</td>
                    <td className="px-4 py-2 text-sm">{formatNumber(item.quantity)}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        item.status === 'OUT' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {item.status === 'OUT' ? 'OUT' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const InventoryPage = ({ currentUser, selectedDepartmentFilter, onSelectDepartment, onClearInventory, departments, groupsData }) => {
  const [currentStatus, setCurrentStatus] = useState([]);
  const [sortField, setSortField] = useState('currentLocation');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const canClearInventory = ['Admin', 'Prod Lead', 'Operator'].includes(currentUser.role);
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
      const baseData = {
        Location: item.currentLocation,
        'Part Number': item.partNumber,
        Quantity: item.quantity,
        'Last Update': new Date(item.lastUpdated).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }),
        'Last Employee': item.lastEmployeeId,
        'Item ID': item.itemId
      };
      if (showDeptColumn) {
        baseData.Department = item.department;
      }
      return baseData;
    });
    exportToExcel(dataToExport, `Inventory_${currentUser.department || 'All'}`);
  };

  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = currentStatus.filter(item => {
    if (!viewableDepts.includes(item.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return item.department === selectedDepartmentFilter;
  });

  const filteredAndSorted = departmentFiltered
    .filter(item => 
      item.itemId.toLowerCase().includes(filterText.toLowerCase()) ||
      item.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
      item.currentLocation.toLowerCase().includes(filterText.toLowerCase()) ||
      item.lastEmployeeId.toLowerCase().includes(filterText.toLowerCase()) ||
      (item.department && item.department.toLowerCase().includes(filterText.toLowerCase()))
    )
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      
      if (sortField === 'quantity') {
        aVal = parseInt(aVal);
        bVal = parseInt(bVal);
      } else if (sortField === 'lastUpdated') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      } else {
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
      }
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const totalBins = filteredAndSorted.length;
  const totalQuantity = filteredAndSorted.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedInventory = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDepartmentFilter, filterText, rowsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) {
    return <DatabaseLoader message="Loading inventory from database..." />;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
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
          <button
            onClick={onClearInventory}
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            <Trash2 size={18} />
            <span className="hidden lg:inline">Clear Inventory</span>
            <span className="lg:hidden">Clear</span>
          </button>
        )}
        <button
          onClick={handleExport}
          className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
          <Download size={18} />
          <span className="hidden lg:inline">Export to Excel</span>
          <span className="lg:hidden">Excel</span>
        </button>
      </div>
    </div>
      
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-4">
          <p className="text-sm font-semibold text-blue-700">Total Bin</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{formatNumber(totalBins)}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-4">
          <p className="text-sm font-semibold text-green-700">Total Quantity</p>
          <p className="mt-1 text-3xl font-bold text-[#112140]">{totalQuantity.toLocaleString('en-US')}</p>
        </div>
      </div>

      <div className="mb-4 text-sm text-gray-600">
        Showing <span className="font-bold text-indigo-600">{filteredAndSorted.length === 0 ? 0 : startIndex + 1}-{Math.min(startIndex + rowsPerPage, filteredAndSorted.length)}</span> of <span className="font-bold">{filteredAndSorted.length}</span> filtered bins
        <span className="ml-2">
          from <span className="font-bold">{departmentFiltered.length}</span> department bins
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('currentLocation')}
              >
                Location <SortIcon field="currentLocation" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('partNumber')}
              >
                Part Number <SortIcon field="partNumber" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('quantity')}
              >
                Quantity <SortIcon field="quantity" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('lastUpdated')}
              >
                Last Update <SortIcon field="lastUpdated" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('lastEmployeeId')}
              >
                Last Employee <SortIcon field="lastEmployeeId" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('itemId')}
              >
                Item ID <SortIcon field="itemId" />
              </th>
              {showDeptColumn && (
                <th 
                  className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                  onClick={() => handleSort('department')}
                >
                  Department <SortIcon field="department" />
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedInventory.map((status, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-sm">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                    {status.currentLocation}
                  </span>
                </td>
                <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{status.partNumber}</td>
                <td className="px-4 py-2 text-sm">{formatNumber(status.quantity)}</td>
                <td className="px-4 py-2 text-sm">{new Date(status.lastUpdated).toLocaleString('en-US', { timeZone: 'Asia/Bangkok' })}</td>
                <td className="px-4 py-2 text-sm">{status.lastEmployeeId}</td>
                <td className="px-4 py-2 text-sm font-mono text-xs">{status.itemId}</td>
                {showDeptColumn && <td className="px-4 py-2 text-sm">{status.department}</td>}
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
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter(page =>
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
                )
                .map((page, index, pages) => {
                  const previousPage = pages[index - 1];
                  return (
                    <React.Fragment key={page}>
                      {index > 0 && page - previousPage > 1 && (
                        <span className="px-1 text-gray-400">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition ${
                          currentPage === page
                            ? 'bg-[#112140] text-white'
                            : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Last
              </button>
            </div>
          </div>
        )}
        {filteredAndSorted.length === 0 && filterText && (
          <p className="text-center text-gray-500 py-8">No items match your filter</p>
        )}
        {departmentFiltered.length === 0 && (
          <p className="text-center text-gray-500 py-8">No items in inventory</p>
        )}
      </div>
    </div>
  );
};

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
      acc[item.partNumber] = {
        partNumber: item.partNumber,
        totalQuantity: 0,
        locations: {},
        department: item.department
      };
    }
    acc[item.partNumber].totalQuantity += item.quantity;
    
    if (!acc[item.partNumber].locations[item.currentLocation]) {
      acc[item.partNumber].locations[item.currentLocation] = {
        totalQty: 0,
        itemCount: 0
      };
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
      
      const baseData = {
        'Part Number': item.partNumber,
        'Total Quantity': item.totalQuantity,
        'Locations': locDetails
      };
      
      if (showDeptColumn) {
        baseData.Department = item.department;
      }
      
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
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedParts = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);
  const totalPartNumbers = filteredAndSorted.length;
  const totalQuantity = filteredAndSorted.reduce((sum, item) => sum + (parseInt(item.totalQuantity, 10) || 0), 0);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDepartmentFilter, filterText, rowsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) {
    return <DatabaseLoader message="Loading inventory from database..." />;
  }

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
        <button
          onClick={handleExport}
          className="w-full lg:w-auto flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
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
        <span className="ml-2">
          from <span className="font-bold">{Object.keys(inventoryByPart).length}</span> total part numbers
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('partNumber')}
              >
                Part Number <SortIcon field="partNumber" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('totalQuantity')}
              >
                Total Quantity <SortIcon field="totalQuantity" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Locations [Locator : Qty : Bin]</th>
              {showDeptColumn && (
                <th 
                  className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                  onClick={() => handleSort('department')}
                >
                  Department <SortIcon field="department" />
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedParts.map((item, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-sm font-semibold whitespace-nowrap">{item.partNumber}</td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-bold">
                    {formatNumber(item.totalQuantity)}
                  </span>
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
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter(page =>
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
                )
                .map((page, index, pages) => {
                  const previousPage = pages[index - 1];
                  return (
                    <React.Fragment key={page}>
                      {index > 0 && page - previousPage > 1 && (
                        <span className="px-1 text-gray-400">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition ${
                          currentPage === page
                            ? 'bg-[#112140] text-white'
                            : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Last
              </button>
            </div>
          </div>
        )}
        {filteredAndSorted.length === 0 && filterText && (
          <p className="text-center text-gray-500 py-8">No items match your filter</p>
        )}
        {Object.keys(inventoryByPart).length === 0 && (
          <p className="text-center text-gray-500 py-8">No inventory data</p>
        )}
      </div>
    </div>
  );
};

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

  // UPDATED handleExport: export aggregated rows (per locator + part)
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

        if (showDeptColumn) {
          baseData.Departments = (part.departments && part.departments.join('; ')) || '';
        }

        dataToExport.push(baseData);
      });
    });
    exportToExcel(dataToExport, `Inventory_ByLocator_${currentUser.department || 'All'}`);
  };

  // permission + department filtering (unchanged)
  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  const departmentFiltered = currentStatus.filter(item => {
    if (!viewableDepts.includes(item.department)) return false;
    if (selectedDepartmentFilter === 'all') return true;
    return item.department === selectedDepartmentFilter;
  });

  // text filtering (unchanged behavior)
  const textFiltered = filterText
    ? departmentFiltered.filter(item =>
        item.partNumber.toLowerCase().includes(filterText.toLowerCase()) ||
        item.currentLocation.toLowerCase().includes(filterText.toLowerCase()) ||
        (item.department && item.department.toLowerCase().includes(filterText.toLowerCase()))
      )
    : departmentFiltered;

  // === NEW: group by locator -> partNumber and aggregate totalQty & bins ===
  // locatorMap: { [locator]: { locator, partsMap: { [partNumber]: { partNumber, totalQty, bins, departments:Set } } } }
  const locatorMap = textFiltered.reduce((acc, item) => {
    const loc = item.currentLocation || 'Unknown';
    const pn = item.partNumber || 'Unknown';
    const qty = Number.isFinite(item.quantity) ? Number(item.quantity) : 0;
    const dept = item.department || '';

    if (!acc[loc]) acc[loc] = { locator: loc, partsMap: {} };

    if (!acc[loc].partsMap[pn]) {
      acc[loc].partsMap[pn] = { partNumber: pn, totalQty: 0, bins: 0, departments: new Set() };
    }

    acc[loc].partsMap[pn].totalQty += qty;
    acc[loc].partsMap[pn].bins += 1; // each inventory record counts as one bin
    if (dept) acc[loc].partsMap[pn].departments.add(dept);

    return acc;
  }, {});

  // Convert locatorMap -> filteredAndSorted array of { locator, parts: [...] }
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

    if (sortDirection === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  const totalLocators = filteredAndSorted.length;
  const totalPartNumbers = new Set(textFiltered.map(item => item.partNumber || 'Unknown')).size;
  const totalQuantity = filteredAndSorted.reduce(
    (sum, loc) => sum + loc.parts.reduce((partSum, part) => partSum + (parseInt(part.totalQty, 10) || 0), 0),
    0
  );

  if (loading) {
    return <DatabaseLoader message="Loading inventory from database..." />;
  }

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
          <button
            onClick={handleExport}
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
          >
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
                    {showDeptColumn && (
                      <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Departments</th>
                    )}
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
        {filteredAndSorted.length === 0 && filterText && (
          <p className="text-center text-gray-500 py-8">No items match your filter</p>
        )}
        {Object.keys(locatorMap).length === 0 && (
          <p className="text-center text-gray-500 py-8">No inventory data</p>
        )}
      </div>
    </div>
  );
};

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
        if (startDate) {
          filters.startDateTime = `${startDate}T${startTime}:00`;
        }
        if (endDate) {
          filters.endDateTime = `${endDate}T${endTime}:59`;
        }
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
      if (showDeptColumn) {
        baseData.Department = txn.department;
      }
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
    let startDateTime = null;
    if (startDate) {
      startDateTime = new Date(`${startDate}T${startTime}:00`);
    }
    let endDateTime = null;
    if (endDate) {
      endDateTime = new Date(`${endDate}T${endTime}:59`);
    }
    if (startDateTime && endDateTime) {
      return txnDate >= startDateTime && txnDate <= endDateTime;
    } else if (startDateTime) {
      return txnDate >= startDateTime;
    } else if (endDateTime) {
      return txnDate <= endDateTime;
    }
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
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedTransactions = filteredAndSorted.slice(startIndex, startIndex + rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDepartmentFilter, filterText, startDate, endDate, startTime, endTime, rowsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  const setQuickRange = (range) => {
    const now = new Date();
    const today = getBangkokDateString(now);
    
    switch(range) {
      case 'today':
        setStartDate(today);
        setEndDate(today);
        setStartTime('00:00');
        setEndTime('23:59');
        break;
      case 'yesterday':
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = getBangkokDateString(yesterday);
        setStartDate(yesterdayStr);
        setEndDate(yesterdayStr);
        setStartTime('00:00');
        setEndTime('23:59');
        break;
      case 'week':
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        setStartDate(getBangkokDateString(weekAgo));
        setEndDate(today);
        setStartTime('00:00');
        setEndTime('23:59');
        break;
      case 'month':
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        setStartDate(getBangkokDateString(monthAgo));
        setEndDate(today);
        setStartTime('00:00');
        setEndTime('23:59');
        break;
      default:
        break;
    }
    setCurrentPage(1);
  };

  if (loading) {
    return <DatabaseLoader message="Loading transaction history from database..." />;
  }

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
        <button
          onClick={handleExport}
          className="w-full lg:w-auto flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
        >
          <Download size={18} />
          <span className="hidden lg:inline">Export to Excel</span>
          <span className="lg:hidden">Excel</span>
        </button>
      </div>

      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setQuickRange('today')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">
              Today
            </button>
            <button onClick={() => setQuickRange('yesterday')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">
              Yesterday
            </button>
            <button onClick={() => setQuickRange('week')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">
              Last 7 Days
            </button>
            <button onClick={() => setQuickRange('month')} className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition text-sm font-semibold">
              Last 30 Days
            </button>
            <button onClick={handleClearFilters} className="px-3 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition text-sm font-semibold">
              Clear Filters
            </button>
          </div>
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
          <span className="ml-2">
            from <span className="font-bold">{departmentFiltered.length}</span> department transactions
          </span>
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
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('timestamp')}>
                Timestamp <SortIcon field="timestamp" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('employeeId')}>
                Employee ID <SortIcon field="employeeId" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('location')}>
                Location <SortIcon field="location" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('partNumber')}>
                Part Number <SortIcon field="partNumber" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('quantity')}>
                Quantity <SortIcon field="quantity" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('status')}>
                Status <SortIcon field="status" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Item ID</th>
              {showDeptColumn && (
                <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('department')}>
                  Department <SortIcon field="department" />
                </th>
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
                  }`}>
                    {txn.status}
                  </span>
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
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter(page =>
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
                )
                .map((page, index, pages) => {
                  const previousPage = pages[index - 1];
                  return (
                    <React.Fragment key={page}>
                      {index > 0 && page - previousPage > 1 && (
                        <span className="px-1 text-gray-400">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold transition ${
                          currentPage === page
                            ? 'bg-[#112140] text-white'
                            : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  );
                })}
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Last
              </button>
            </div>
          </div>
        )}
        {filteredAndSorted.length === 0 && (filterText || startDate || endDate) && (
          <p className="text-center text-gray-500 py-8">No transactions match your filters</p>
        )}
        {departmentFiltered.length === 0 && (
          <p className="text-center text-gray-500 py-8">No transactions yet</p>
        )}
      </div>
    </div>
  );
};
const UsersPage = ({ currentUser, allDepartments, departmentGroupsData, showModal }) => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentGroups, setDepartmentGroups] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [newUser, setNewUser] = useState({ id: '', name: '', role: 'Operator', department: '', viewAccess: 'own', password: '' });
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const usersData = await usersAPI.getAll();
        setUsers(usersData);
        setDepartments(allDepartments);
        setDepartmentGroups(departmentGroupsData);
      } catch (error) {
        console.error('Error loading users data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [allDepartments, departmentGroupsData]);

  const handleAddUser = async () => {
    if (!newUser.id || !newUser.name || !newUser.role || !newUser.department) {
      showModal({ title: 'Missing Information', message: 'Please fill in all required fields.', type: 'warning' });
      return;
    }

    if (users.find(u => u.id === newUser.id)) {
      showModal({ title: 'Duplicate ID', message: 'This Employee ID already exists. Please use a different ID.', type: 'error' });
      return;
    }

    if (currentUser.role === 'Prod Lead') {
      if (!['Prod Lead', 'Operator'].includes(newUser.role)) {
        showModal({ title: 'Permission Denied', message: 'Prod Leaders can only create Prod Lead and Operator accounts.', type: 'error' });
        return;
      }
    }

    try {
      const userToAdd = {
        id: newUser.id,
        name: newUser.name,
        role: newUser.role,
        department: newUser.department,
        viewAccess: newUser.role === 'Operator' ? 'own' : newUser.viewAccess,
        passwordHash: newUser.role === 'Operator' ? null : (newUser.password || '1234'),
        isActive: true
      };

      const createdUser = await usersAPI.create(userToAdd);
      setUsers([...users, createdUser]);
      setNewUser({ id: '', name: '', role: 'Operator', department: '', viewAccess: 'own', password: '' });
      setShowAddForm(false);
      showModal({ title: 'Success!', message: `User "${createdUser.name}" has been created successfully.`, type: 'success' });
    } catch (error) {
      console.error('Error creating user:', error);
      showModal({ title: 'Error', message: 'Failed to create user. Please try again.', type: 'error' });
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setNewUser({ ...user, password: '' });
    setShowAddForm(true);
  };

  const handleUpdateUser = async () => {
    if (!newUser.id || !newUser.name || !newUser.role || !newUser.department) {
      showModal({ title: 'Missing Information', message: 'Please fill in all required fields.', type: 'warning' });
      return;
    }

    if (currentUser.role === 'Prod Lead') {
      if (!['Prod Lead', 'Operator'].includes(newUser.role)) {
        showModal({ title: 'Permission Denied', message: 'Prod Leaders can only edit Prod Lead and Operator accounts.', type: 'error' });
        return;
      }
    }

    try {
      const updateData = {
        name: newUser.name,
        role: newUser.role,
        department: newUser.department,
        viewAccess: newUser.role === 'Operator' ? 'own' : newUser.viewAccess,
        isActive: true
      };

      if (newUser.password) {
        updateData.passwordHash = newUser.password;
      }

      const updatedUser = await usersAPI.update(editingUser.id, updateData);
      setUsers(users.map(u => u.id === editingUser.id ? updatedUser : u));
      setNewUser({ id: '', name: '', role: 'Operator', department: '', viewAccess: 'own', password: '' });
      setEditingUser(null);
      setShowAddForm(false);
      showModal({ title: 'Success!', message: `User "${updatedUser.name}" has been updated successfully.`, type: 'success' });
    } catch (error) {
      console.error('Error updating user:', error);
      showModal({ title: 'Error', message: 'Failed to update user. Please try again.', type: 'error' });
    }
  };

  const handleDeleteUser = async (user) => {
    if (currentUser.role === 'Prod Lead') {
      if (!['Prod Lead', 'Operator'].includes(user.role)) {
        showModal({ title: 'Permission Denied', message: 'Prod Leaders can only delete Prod Lead and Operator accounts.', type: 'error' });
        return;
      }
    }

    showModal({
      title: 'Delete User?',
      message: `Are you sure you want to delete "${user.name}"? This action cannot be undone.`,
      type: 'confirm',
      showCancel: true,
      onConfirm: async () => {
        try {
          await usersAPI.delete(user.id);
          setUsers(users.filter(u => u.id !== user.id));
          showModal({ title: 'Deleted', message: `User "${user.name}" has been deleted successfully.`, type: 'success' });
        } catch (error) {
          console.error('Error deleting user:', error);
          showModal({ title: 'Error', message: 'Failed to delete user. Please try again.', type: 'error' });
        }
      }
    });
  };

  const handleCancelEdit = () => {
    setNewUser({ id: '', name: '', role: 'Operator', department: '', viewAccess: 'own', password: '' });
    setEditingUser(null);
    setShowAddForm(false);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredAndSorted = users
    .filter(user => 
      (user.id || '').toLowerCase().includes(filterText.toLowerCase()) ||
      (user.name || '').toLowerCase().includes(filterText.toLowerCase()) ||
      (user.role || '').toLowerCase().includes(filterText.toLowerCase()) ||
      (user.department || '').toLowerCase().includes(filterText.toLowerCase())
    )
    .sort((a, b) => {
      let aVal = String(a[sortField] || '').toLowerCase();
      let bVal = String(b[sortField] || '').toLowerCase();
      
      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="text-gray-400">⇅</span>;
    return <span>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  const availableRoles = currentUser.role === 'Admin'
    ? ['Admin', 'Prod Lead', 'PPIC', 'Operator']
    : ['Prod Lead', 'Operator'];

  const getViewAccessLabel = (viewAccess) => {
    if (viewAccess === 'all') return 'All Departments';
    if (viewAccess === 'own') return 'Own Department Only';
    return viewAccess;
  };

  if (loading) {
    return <DatabaseLoader message="Loading users from database..." />;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">User Management</h2>
        <button
          onClick={() => {
            if (showAddForm && !editingUser) {
              setShowAddForm(false);
            } else {
              setShowAddForm(true);
              setEditingUser(null);
              setNewUser({ id: '', name: '', role: 'Operator', department: '', viewAccess: 'own', password: '' });
            }
          }}
          className="bg-[#112140] text-white px-4 py-2 rounded-lg hover: bg-[#0D1A33] transition"
        >
          {(showAddForm && !editingUser) ? 'Cancel' : 'Add User'}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-gray-800">{editingUser ? 'Edit User' : 'Add New User'}</h3>
          <input
            type="text"
            placeholder="Employee ID"
            value={newUser.id}
            onChange={(e) => setNewUser({...newUser, id: e.target.value})}
            disabled={!!editingUser}
            className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-200"
          />
          <input
            type="text"
            placeholder="Name"
            value={newUser.name}
            onChange={(e) => setNewUser({...newUser, name: e.target.value})}
            className="w-full px-3 py-2 border rounded-lg"
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({...newUser, role: e.target.value})}
            className="w-full px-3 py-2 border rounded-lg"
          >
            <option value="">Select Role</option>
            {availableRoles.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
          <select
            value={newUser.department}
            onChange={(e) => setNewUser({...newUser, department: e.target.value})}
            className="w-full px-3 py-2 border rounded-lg"
          >
            <option value="">Select Home Department</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
          
          {newUser.role !== 'Operator' && currentUser.role === 'Admin' && (
            <select
              value={newUser.viewAccess}
              onChange={(e) => setNewUser({...newUser, viewAccess: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="own">Own Department Only</option>
              {Object.keys(departmentGroups).map(groupName => (
                <option key={groupName} value={groupName}>{groupName}</option>
              ))}
              <option value="all">All Departments</option>
            </select>
          )}
          
          {newUser.role !== 'Operator' && (
            <input
              type="password"
              placeholder={editingUser ? "New Password (leave blank to keep current)" : "Password (default: 1234)"}
              value={newUser.password}
              onChange={(e) => setNewUser({...newUser, password: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
            />
          )}
          <div className="flex gap-2">
            <button
              onClick={editingUser ? handleUpdateUser : handleAddUser}
              className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
            >
              {editingUser ? 'Update User' : 'Create User'}
            </button>
            {editingUser && (
              <button
                onClick={handleCancelEdit}
                className="flex-1 bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mb-4">
        <input
          type="text"
          placeholder="Filter by Employee ID, Name, Role, or Department..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('id')}
              >
                Employee ID <SortIcon field="id" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('name')}
              >
                Name <SortIcon field="name" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('role')}
              >
                Role <SortIcon field="role" />
              </th>
              <th 
                className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200"
                onClick={() => handleSort('department')}
              >
                Home Department <SortIcon field="department" />
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">View Access</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Password</th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map((user, index) => (
              <tr key={index} className="border-b hover:bg-gray-50">
                <td className="px-4 py-2 text-sm">{user.id}</td>
                <td className="px-4 py-2 text-sm">{user.name}</td>
                <td className="px-4 py-2 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    user.role === 'Admin' ? 'bg-gray-700 text-white' :
                    user.role === 'Prod Lead' ? 'bg-blue-100 text-blue-800' :
                    user.role === 'PPIC' ? 'bg-yellow-100 text-yellow-800' :
                    user.role === 'Operator' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-4 py-2 text-sm">{user.department}</td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">
                    {getViewAccessLabel(user.viewAccess)}
                  </span>
                </td>
                <td className="px-4 py-2 text-sm">{user.passwordHash ? 'Yes' : 'No'}</td>
                <td className="px-4 py-2 text-sm">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditUser(user)}
                      className="text-blue-600 hover:text-blue-800 font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user)}
                      className="text-red-600 hover:text-red-800 font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAndSorted.length === 0 && filterText && (
          <p className="text-center text-gray-500 py-8">No users match your filter</p>
        )}
      </div>
    </div>
  );
};

const DepartmentsPage = ({ showModal }) => {
  const [departments, setDepartments] = useState([]);
  const [newDept, setNewDept] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await departmentsAPI.getAll();
        setDepartments(data.map(d => d.name));
      } catch (error) {
        console.error('Error loading departments:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddDepartment = async () => {
    if (!newDept.trim()) {
      showModal({ title: 'Missing Information', message: 'Please enter a department name.', type: 'warning' });
      return;
    }

    if (departments.includes(newDept.trim())) {
      showModal({ title: 'Duplicate Department', message: 'This department already exists.', type: 'error' });
      return;
    }

    try {
      await departmentsAPI.create(newDept.trim(), '');
      const updatedDepts = await departmentsAPI.getAll();
      setDepartments(updatedDepts.map(d => d.name));
      setNewDept('');
      setShowAddForm(false);
      showModal({ title: 'ข้อมูลเข้าเรียบร้่อยแล้วจ้า!', message: `Department "${newDept.trim()}" has been created.`, type: 'success' });
    } catch (error) {
      console.error('Error creating department:', error);
      showModal({ title: 'Error', message: 'Failed to create department. Please try again.', type: 'error' });
    }
  };

  const handleEditDepartment = (dept) => {
    setEditingDept(dept);
    setEditValue(dept);
  };

  const handleUpdateDepartment = async (oldName) => {
    if (!editValue.trim()) {
      showModal({ title: 'Missing Information', message: 'Please enter a department name.', type: 'warning' });
      return;
    }

    if (editValue.trim() !== oldName && departments.includes(editValue.trim())) {
      showModal({ title: 'Duplicate Department', message: 'This department already exists.', type: 'error' });
      return;
    }

    try {
      const deptData = await departmentsAPI.getByName(oldName);
      await departmentsAPI.update(deptData.id, { name: editValue.trim() });
      const updatedDepts = await departmentsAPI.getAll();
      setDepartments(updatedDepts.map(d => d.name));
      setEditingDept(null);
      setEditValue('');
      showModal({ title: 'Success!', message: `Department has been updated to "${editValue.trim()}".`, type: 'success' });
    } catch (error) {
      console.error('Error updating department:', error);
      showModal({ title: 'Error', message: 'Failed to update department. Please try again.', type: 'error' });
    }
  };

  const handleDeleteDepartment = async (dept) => {
    showModal({
      title: 'Delete Department?',
      message: `Are you sure you want to delete "${dept}"? This cannot be undone.`,
      type: 'confirm',
      showCancel: true,
      onConfirm: async () => {
        try {
          const deptData = await departmentsAPI.getByName(dept);
          await departmentsAPI.delete(deptData.id);
          const updatedDepts = await departmentsAPI.getAll();
          setDepartments(updatedDepts.map(d => d.name));
          showModal({ title: 'Deleted', message: `Department "${dept}" has been deleted.`, type: 'success' });
        } catch (error) {
          console.error('Error deleting department:', error);
          showModal({ title: 'Error', message: 'Failed to delete department. It may have users assigned to it.', type: 'error' });
        }
      }
    });
  };

  const handleCancelEdit = () => {
    setEditingDept(null);
    setEditValue('');
  };

  if (loading) {
    return <DatabaseLoader message="Loading departments from database..." />;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Department Management</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-[#112140] text-white px-4 py-2 rounded-lg hover: bg-[#0D1A33] transition"
        >
          {showAddForm ? 'Cancel' : 'Add Department'}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
          <input
            type="text"
            placeholder="Department Name (e.g., AnP BAI, PIM, DC)"
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg"
          />
          <button
            onClick={handleAddDepartment}
            className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
          >
            Add Department
          </button>
        </div>
      )}

      <div className="space-y-2">
        {departments.map((dept, index) => (
          <div key={index} className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
            {editingDept === dept ? (
              <div className="flex gap-2 items-center flex-1">
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-lg"
                  autoFocus
                />
                <button
                  onClick={() => handleUpdateDepartment(dept)}
                  className="text-green-600 hover:text-green-800 font-semibold px-3"
                >
                  Save
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="text-gray-600 hover:text-gray-800 font-semibold px-3"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <span className="font-semibold text-gray-800">{dept}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditDepartment(dept)}
                    className="text-blue-600 hover:text-blue-800 font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteDepartment(dept)}
                    className="text-red-600 hover:text-red-800 font-semibold"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
        {departments.length === 0 && (
          <p className="text-center text-gray-500 py-8">No departments yet</p>
        )}
      </div>
    </div>
  );
};

const DepartmentGroupsPage = ({ showModal }) => {
  const [departmentGroups, setDepartmentGroups] = useState({});
  const [departments, setDepartments] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [groupName, setGroupName] = useState('');
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [groupsData, deptsData] = await Promise.all([
          departmentGroupsAPI.getAll(),
          departmentsAPI.getAll()
        ]);
        const groupsObj = {};
        groupsData.forEach(g => { groupsObj[g.groupName] = g.departments; });
        setDepartmentGroups(groupsObj);
        setDepartments(deptsData.map(d => d.name));
      } catch (error) {
        console.error('Error loading groups:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddGroup = async () => {
    if (!groupName.trim()) {
      showModal({ title: 'Missing Information', message: 'Please enter a group name.', type: 'warning' });
      return;
    }

    if (departmentGroups[groupName.trim()]) {
      showModal({ title: 'Duplicate Group', message: 'This group already exists.', type: 'error' });
      return;
    }

    if (selectedDepts.length === 0) {
      showModal({ title: 'No Departments Selected', message: 'Please select at least one department.', type: 'warning' });
      return;
    }

    try {
      await departmentGroupsAPI.create(groupName.trim(), selectedDepts);
      const updatedGroups = await departmentGroupsAPI.getAll();
      const groupsObj = {};
      updatedGroups.forEach(g => { groupsObj[g.groupName] = g.departments; });
      setDepartmentGroups(groupsObj);
      setGroupName('');
      setSelectedDepts([]);
      setShowAddForm(false);
      showModal({ title: 'Success!', message: `Group "${groupName.trim()}" has been created.`, type: 'success' });
    } catch (error) {
      console.error('Error creating group:', error);
      showModal({ title: 'Error', message: 'Failed to create group. Please try again.', type: 'error' });
    }
  };

  const handleEditGroup = (name) => {
    setEditingGroup(name);
    setGroupName(name);
    setSelectedDepts(departmentGroups[name] || []);
    setShowAddForm(true);
  };

  const handleUpdateGroup = async () => {
    if (!groupName.trim()) {
      showModal({ title: 'Missing Information', message: 'Please enter a group name.', type: 'warning' });
      return;
    }

    if (selectedDepts.length === 0) {
      showModal({ title: 'No Departments Selected', message: 'Please select at least one department.', type: 'warning' });
      return;
    }

    try {
      const groupData = await departmentGroupsAPI.getByName(editingGroup);
      await departmentGroupsAPI.update(groupData.id, {
        groupName: groupName.trim(),
        departments: selectedDepts
      });
      const updatedGroups = await departmentGroupsAPI.getAll();
      const groupsObj = {};
      updatedGroups.forEach(g => { groupsObj[g.groupName] = g.departments; });
      setDepartmentGroups(groupsObj);
      setGroupName('');
      setSelectedDepts([]);
      setEditingGroup(null);
      setShowAddForm(false);
      showModal({ title: 'Success!', message: `Group has been updated.`, type: 'success' });
    } catch (error) {
      console.error('Error updating group:', error);
      showModal({ title: 'Error', message: 'Failed to update group. Please try again.', type: 'error' });
    }
  };

  const handleDeleteGroup = async (name) => {
    showModal({
      title: 'Delete Group?',
      message: `Delete group "${name}"? Users with this group will be set to "Own Department Only".`,
      type: 'confirm',
      showCancel: true,
      onConfirm: async () => {
        try {
          const groupData = await departmentGroupsAPI.getByName(name);
          await departmentGroupsAPI.delete(groupData.id);
          const updatedGroups = await departmentGroupsAPI.getAll();
          const groupsObj = {};
          updatedGroups.forEach(g => { groupsObj[g.groupName] = g.departments; });
          setDepartmentGroups(groupsObj);
          showModal({ title: 'Deleted', message: `Group "${name}" has been deleted.`, type: 'success' });
        } catch (error) {
          console.error('Error deleting group:', error);
          showModal({ title: 'Error', message: 'Failed to delete group. Please try again.', type: 'error' });
        }
      }
    });
  };

  const handleCancelEdit = () => {
    setGroupName('');
    setSelectedDepts([]);
    setEditingGroup(null);
    setShowAddForm(false);
  };

  const toggleDepartment = (dept) => {
    if (selectedDepts.includes(dept)) {
      setSelectedDepts(selectedDepts.filter(d => d !== dept));
    } else {
      setSelectedDepts([...selectedDepts, dept]);
    }
  };

  if (loading) {
    return <DatabaseLoader message="Loading groups from database..." />;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Department Groups</h2>
        <button
          onClick={() => {
            if (showAddForm && !editingGroup) {
              handleCancelEdit();
            } else {
              setShowAddForm(true);
              setEditingGroup(null);
              setGroupName('');
              setSelectedDepts([]);
            }
          }}
          className="bg-[#112140] text-white px-4 py-2 rounded-lg hover:bg-[#0D1A33] transition"
        >
          {(showAddForm && !editingGroup) ? 'Cancel' : 'Add Group'}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-gray-800">{editingGroup ? 'Edit Group' : 'Add New Group'}</h3>
          <input
            type="text"
            placeholder="Group Name (e.g., AnP-All, Production-All)"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg"
          />
          <div className="border rounded-lg p-3">
            <p className="text-sm font-semibold text-gray-700 mb-2">Select Departments:</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {departments.map(dept => (
                <label key={dept} className="flex items-center gap-2 cursor-pointer hover:bg-white p-2 rounded">
                  <input
                    type="checkbox"
                    checked={selectedDepts.includes(dept)}
                    onChange={() => toggleDepartment(dept)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">{dept}</span>
                </label>
              ))}
            </div>
            {selectedDepts.length > 0 && (
              <div className="mt-2 pt-2 border-t">
                <p className="text-xs text-gray-600">
                  Selected: {selectedDepts.join(', ')}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={editingGroup ? handleUpdateGroup : handleAddGroup}
            className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
          >
            {editingGroup ? 'Update Group' : 'Create Group'}
          </button>
          {editingGroup && (
            <button
              onClick={handleCancelEdit}
              className="w-full bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      <div className="space-y-3">
        {Object.keys(departmentGroups).map((groupName) => (
          <div key={groupName} className="border rounded-lg p-4 bg-gray-50">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold text-indigo-600 text-lg">{groupName}</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {departmentGroups[groupName].length} department(s)
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEditGroup(groupName)}
                  className="text-blue-600 hover:text-blue-800 font-semibold text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteGroup(groupName)}
                  className="text-red-600 hover:text-red-800 font-semibold text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {departmentGroups[groupName].map(dept => (
                <span key={dept} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                  {dept}
                </span>
              ))}
            </div>
          </div>
        ))}
        {Object.keys(departmentGroups).length === 0 && (
          <p className="text-center text-gray-500 py-8">No department groups yet. Create one to allow users to view multiple departments.</p>
        )}
      </div>
    </div>
  );
};

export default App;
