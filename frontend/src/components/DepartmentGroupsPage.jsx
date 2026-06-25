import React, { useState, useEffect } from 'react';
import { departmentGroupsAPI, departmentsAPI } from '../services/api';
import DatabaseLoader from './DatabaseLoader';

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
      await departmentGroupsAPI.update(groupData.id, { groupName: groupName.trim(), departments: selectedDepts });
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

  if (loading) return <DatabaseLoader message="Loading groups from database..." />;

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
                  <input type="checkbox" checked={selectedDepts.includes(dept)} onChange={() => toggleDepartment(dept)} className="w-4 h-4" />
                  <span className="text-sm">{dept}</span>
                </label>
              ))}
            </div>
            {selectedDepts.length > 0 && (
              <div className="mt-2 pt-2 border-t">
                <p className="text-xs text-gray-600">Selected: {selectedDepts.join(', ')}</p>
              </div>
            )}
          </div>
          <button onClick={editingGroup ? handleUpdateGroup : handleAddGroup} className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
            {editingGroup ? 'Update Group' : 'Create Group'}
          </button>
          {editingGroup && (
            <button onClick={handleCancelEdit} className="w-full bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition">Cancel</button>
          )}
        </div>
      )}

      <div className="space-y-3">
        {Object.keys(departmentGroups).map((gName) => (
          <div key={gName} className="border rounded-lg p-4 bg-gray-50">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold text-indigo-600 text-lg">{gName}</h3>
                <p className="text-sm text-gray-600 mt-1">{departmentGroups[gName].length} department(s)</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleEditGroup(gName)} className="text-blue-600 hover:text-blue-800 font-semibold text-sm">Edit</button>
                <button onClick={() => handleDeleteGroup(gName)} className="text-red-600 hover:text-red-800 font-semibold text-sm">Delete</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {departmentGroups[gName].map(dept => (
                <span key={dept} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">{dept}</span>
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

export default DepartmentGroupsPage;
