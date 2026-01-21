import axios from 'axios';

const API_URL = 'http://localhost:8080/api/auth';
const USE_MOCK = true;

const mockUsers = [
  { email: 'admin@inventra.com', password: 'admin123', role: 'ADMIN', username: 'Admin User' },
  { email: 'manager@inventra.com', password: 'manager123', role: 'MANAGER', username: 'Manager User' },
  { email: 'user@inventra.com', password: 'user123', role: 'USER', username: 'Basic User' },
];

export const login = (credentials) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const user = mockUsers.find(
          u => u.email === credentials.email && u.password === credentials.password
        );
        
        if (user) {
          resolve({
            data: {
              token: 'mock-jwt-token-' + Date.now(),
              user: { email: user.email, role: user.role, username: user.username }
            }
          });
        } else {
          reject({ message: 'Invalid credentials' });
        }
      }, 1000);
    });
  }
  return axios.post(`${API_URL}/login`, credentials);
};

export const register = (userData) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        mockUsers.push(userData);
        resolve({ data: { message: 'User registered successfully' } });
      }, 1000);
    });
  }
  return axios.post(`${API_URL}/register`, userData);
};

export const forgotPassword = (email) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: { message: 'Reset link sent' } });
      }, 1000);
    });
  }
  return axios.post(`${API_URL}/forgot-password`, email);
};

export const resetPassword = (data) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: { message: 'Password reset successful' } });
      }, 1000);
    });
  }
  return axios.post(`${API_URL}/reset-password`, data);
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userRole');
  localStorage.removeItem('username');
  window.location.href = '/login';
};

export const getUserRole = () => {
  return localStorage.getItem('userRole') || 'USER';
};

export const isAdmin = () => {
  return getUserRole() === 'ADMIN';
};

export const isManager = () => {
  return getUserRole() === 'MANAGER' || getUserRole() === 'ADMIN';
};
