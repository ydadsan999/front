import React, { useState, useEffect } from 'react';
import { departmentsAPI } from '../services/api';
import DatabaseLoader from './DatabaseLoader';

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

  if (loading) return <DatabaseLoader message="Loading departments from database..." />;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-800">Department Management</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-[#112140] text-white px-4 py-2 rounded-lg hover:bg-[#0D1A33] transition"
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
          <button onClick={handleAddDepartment} className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
            Add Department
          </button>
        </div>
      )}

      <div className="space-y-2">
        {departments.map((dept, index) => (
          <div key={index} className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
            {editingDept === dept ? (
              <div className="flex gap-2 items-center flex-1">
                <input type="text" value={editValue} onChange={(e) => setEditValue(e.target.value)} className="flex-1 px-3 py-2 border rounded-lg" autoFocus />
                <button onClick={() => handleUpdateDepartment(dept)} className="text-green-600 hover:text-green-800 font-semibold px-3">Save</button>
                <button onClick={handleCancelEdit} className="text-gray-600 hover:text-gray-800 font-semibold px-3">Cancel</button>
              </div>
            ) : (
              <>
                <span className="font-semibold text-gray-800">{dept}</span>
                <div className="flex gap-2">
                  <button onClick={() => handleEditDepartment(dept)} className="text-blue-600 hover:text-blue-800 font-semibold">Edit</button>
                  <button onClick={() => handleDeleteDepartment(dept)} className="text-red-600 hover:text-red-800 font-semibold">Delete</button>
                </div>
              </>
            )}
          </div>
        ))}
        {departments.length === 0 && <p className="text-center text-gray-500 py-8">No departments yet</p>}
      </div>
    </div>
  );
};

export default DepartmentsPage;
