import React, { useState, useEffect } from 'react';
import { usersAPI } from '../services/api';
import DatabaseLoader from './DatabaseLoader';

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
      if (newUser.password) updateData.passwordHash = newUser.password;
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
      if (sortDirection === 'asc') return aVal > bVal ? 1 : -1;
      else return aVal < bVal ? 1 : -1;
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

  if (loading) return <DatabaseLoader message="Loading users from database..." />;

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
          className="bg-[#112140] text-white px-4 py-2 rounded-lg hover:bg-[#0D1A33] transition"
        >
          {(showAddForm && !editingUser) ? 'Cancel' : 'Add User'}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
          <h3 className="font-semibold text-gray-800">{editingUser ? 'Edit User' : 'Add New User'}</h3>
          <input type="text" placeholder="Employee ID" value={newUser.id} onChange={(e) => setNewUser({ ...newUser, id: e.target.value })} disabled={!!editingUser} className="w-full px-3 py-2 border rounded-lg disabled:bg-gray-200" />
          <input type="text" placeholder="Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
            <option value="">Select Role</option>
            {availableRoles.map(role => <option key={role} value={role}>{role}</option>)}
          </select>
          <select value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
            <option value="">Select Home Department</option>
            {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
          </select>
          {newUser.role !== 'Operator' && currentUser.role === 'Admin' && (
            <select value={newUser.viewAccess} onChange={(e) => setNewUser({ ...newUser, viewAccess: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
              <option value="own">Own Department Only</option>
              {Object.keys(departmentGroups).map(groupName => <option key={groupName} value={groupName}>{groupName}</option>)}
              <option value="all">All Departments</option>
            </select>
          )}
          {newUser.role !== 'Operator' && (
            <input type="password" placeholder={editingUser ? "New Password (leave blank to keep current)" : "Password (default: 1234)"} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          )}
          <div className="flex gap-2">
            <button onClick={editingUser ? handleUpdateUser : handleAddUser} className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition">
              {editingUser ? 'Update User' : 'Create User'}
            </button>
            {editingUser && (
              <button onClick={handleCancelEdit} className="flex-1 bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition">Cancel</button>
            )}
          </div>
        </div>
      )}

      <div className="mb-4">
        <input type="text" placeholder="Filter by Employee ID, Name, Role, or Department..." value={filterText} onChange={(e) => setFilterText(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('id')}>Employee ID <SortIcon field="id" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('name')}>Name <SortIcon field="name" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('role')}>Role <SortIcon field="role" /></th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" onClick={() => handleSort('department')}>Home Department <SortIcon field="department" /></th>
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
                  }`}>{user.role}</span>
                </td>
                <td className="px-4 py-2 text-sm">{user.department}</td>
                <td className="px-4 py-2 text-sm">
                  <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{getViewAccessLabel(user.viewAccess)}</span>
                </td>
                <td className="px-4 py-2 text-sm">{user.passwordHash ? 'Yes' : 'No'}</td>
                <td className="px-4 py-2 text-sm">
                  <div className="flex gap-2">
                    <button onClick={() => handleEditUser(user)} className="text-blue-600 hover:text-blue-800 font-semibold">Edit</button>
                    <button onClick={() => handleDeleteUser(user)} className="text-red-600 hover:text-red-800 font-semibold">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredAndSorted.length === 0 && filterText && <p className="text-center text-gray-500 py-8">No users match your filter</p>}
      </div>
    </div>
  );
};

export default UsersPage;
