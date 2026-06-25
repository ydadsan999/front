import React, { useEffect, useRef } from 'react';
import { QrCode } from 'lucide-react';
import SubmissionOverlay from './SubmissionOverlay';
import { formatNumber } from '../utils/dateUtils';

const ScanPage = ({
  scanInput,
  setScanInput,
  handleScanKeyPress,
  currentLocator,
  locatorHelpText,
  scanFeedback,
  scanInputRef,
  pendingScans,
  handleSubmitAll,
  handleClearAll,
  isSubmitting,
  handleImportCSV,
  submitProgress,
}) => {
  const fileInputRef = useRef(null);

  useEffect(() => {
    const focusInput = () => {
      if (scanInputRef?.current) {
        scanInputRef.current.focus();
      }
    };

    focusInput();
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

      {/* Import Button */}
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

      {/* Locator display */}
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

      {/* Hidden scan input */}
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
                  <><span>⏳</span> <span className="hidden lg:inline">Submitting...</span><span className="lg:hidden">รอสักครู่...</span></>
                ) : (
                  <><span>✓</span> <span>ส่งจ้า</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scan feedback table */}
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

export default ScanPage;
