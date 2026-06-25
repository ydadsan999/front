// Inventory / QR / locator utility functions

export const parseQRCode = (qrCode) => {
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

export const getViewableDepartments = (user, departments, groupsData) => {
  if (!user) return [];
  if (user.viewAccess === 'all') return departments || [];
  if (user.viewAccess === 'own') return [user.department];
  if (groupsData && groupsData[user.viewAccess]) return groupsData[user.viewAccess];
  return [user.department];
};

export const hasMultiDepartmentAccess = (user, groupsData) => {
  if (!user) return false;
  if (user.viewAccess === 'all') return true;
  if (user.viewAccess === 'own') return false;
  if (groupsData && groupsData[user.viewAccess]) return groupsData[user.viewAccess].length > 1;
  return false;
};

export const MOLDING_AND_TRIMING_DEPARTMENT = '842 - MOLDING AND TRIMING';

export const isMoldingAndTrimingDepartment = (department) =>
  (department || '').trim().toUpperCase() === MOLDING_AND_TRIMING_DEPARTMENT;

export const isPigmentLocator = (value) => /^PIGMENT-[A-Z0-9]+-[A-Z0-9]+$/.test(value);

export const isStandardLocator = (value) => /^[A-Z]\d{3}$/.test(value);

export const isLocatorScan = (value, department) =>
  value === 'OUT' ||
  (isMoldingAndTrimingDepartment(department)
    ? isPigmentLocator(value)
    : isStandardLocator(value));

export const getLocatorHelpText = (department) =>
  isMoldingAndTrimingDepartment(department)
    ? 'Scan Locator first (PIGMENT-A1-01 or OUT)'
    : 'Scan Locator first (A001, B204, or OUT)';
