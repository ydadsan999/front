import React from 'react';

const DatabaseLoader = ({ message }) => (
  <div className="bg-white rounded-lg shadow-md p-6">
    <div className="flex flex-col items-center justify-center py-8 gap-4">
      <div className="loader" aria-hidden="true"></div>
      <p className="text-center text-gray-500">{message}</p>
    </div>
  </div>
);

export default DatabaseLoader;
