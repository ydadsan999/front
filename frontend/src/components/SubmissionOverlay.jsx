import React from 'react';
import { formatNumber } from '../utils/dateUtils';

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

export default SubmissionOverlay;
