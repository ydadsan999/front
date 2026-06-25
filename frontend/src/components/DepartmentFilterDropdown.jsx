import React from 'react';
import { getViewableDepartments } from '../utils/inventoryUtils';

const DepartmentFilterDropdown = ({ currentUser, selectedDepartment, onSelectDepartment, departments, groupsData }) => {
  const viewableDepts = getViewableDepartments(currentUser, departments, groupsData);
  if (viewableDepts.length <= 1) {
    return <span className="text-indigo-600 font-bold">{viewableDepts[0] || 'No Department'}</span>;
  }
  return (
    <select
      value={selectedDepartment}
      onChange={(e) => onSelectDepartment(e.target.value)}
      className="text-bg-[#0A1428] font-bold bg-white border-2 border-[#112140] rounded-lg px-3 py-1 focus:outline-none focus:border-[#1c2638] cursor-pointer"
    >
      <option value="all">All Departments ({viewableDepts.length})</option>
      <option disabled>────────────</option>
      {viewableDepts.map(dept => (
        <option key={dept} value={dept}>{dept}</option>
      ))}
    </select>
  );
};

export default DepartmentFilterDropdown;
