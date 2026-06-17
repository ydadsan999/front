import axios from 'axios';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';
const SCAN_REQUEST_TIMEOUT_MS = 60000;

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Authentication
export const authAPI = {
  login: async (badgeId) => {
    const response = await api.post('/auth/login', { badgeId });
    return response.data;
  },
  
  verifyPassword: async (userId, password) => {
    const response = await api.post('/auth/verify-password', { userId, password });
    return response.data;
  },
};

// Users
export const usersAPI = {
  getAll: async () => {
    const response = await api.get('/users');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
  
  create: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },
  
  update: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
};

// Inventory
export const inventoryAPI = {
  scan: async (scanData, options = {}) => {
    const response = await api.post('/inventory/scan', scanData, {
      timeout: options.timeout ?? SCAN_REQUEST_TIMEOUT_MS,
    });
    return response.data;
  },
  
  getCurrentStatus: async (department) => {
    const response = await api.get('/inventory/status', { 
      params: { department } 
    });
    return response.data;
  },
  
  getTransactions: async (filters) => {
    const response = await api.get('/inventory/transactions', { 
      params: filters 
    });
    return response.data;
  },
  
  clearInventory: async (department, employeeId) => {
    const response = await api.post('/inventory/clear', { department, employeeId });
    return response.data;
  },
  
  deleteStatus: async (id) => {
    const response = await api.delete(`/inventory/status/${id}`);
    return response.data;
  },
};

// Transactions
export const transactionsAPI = {
  getAll: async (filters = {}) => {
    const response = await api.get('/transactions', { params: filters });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },
  
  getSummary: async (department) => {
    const params = department && department !== 'all' ? { department } : {};
    const response = await api.get('/transactions/summary', { params });
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/transactions/${id}`);
    return response.data;
  },
};

// Departments
export const departmentsAPI = {
  getAll: async () => {
    const response = await api.get('/departments');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/departments/${id}`);
    return response.data;
  },
  
  getByName: async (name) => {
    const response = await api.get(`/departments/name/${name}`);
    return response.data;
  },
  
  create: async (name, description) => {
    const response = await api.post('/departments', { name, description });
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/departments/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/departments/${id}`);
    return response.data;
  },
};

// Department Groups
export const departmentGroupsAPI = {
  getAll: async () => {
    const response = await api.get('/departmentgroups');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/departmentgroups/${id}`);
    return response.data;
  },
  
  getByName: async (name) => {
    const response = await api.get(`/departmentgroups/name/${name}`);
    return response.data;
  },
  
  create: async (groupName, departments) => {
    const response = await api.post('/departmentgroups', { groupName, departments });
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/departmentgroups/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/departmentgroups/${id}`);
    return response.data;
  },
};

export default api;
