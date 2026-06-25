import React from 'react';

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
            <button
              onClick={() => { if (onConfirm) onConfirm(); onClose(); }}
              className={`flex-1 px-6 py-3 text-white rounded-lg font-semibold transition ${styles.buttonBg}`}
            >
              {showCancel ? 'Confirm' : 'OK'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomModal;
