import axios from 'axios';

const API_URL = 'http://localhost:8080/api/transactions';
const USE_MOCK = true;

// Mock transactions data
let mockTransactions = [
  {
    transactionId: 1,
    userId: 'admin@inventra.com',
    action: 'PRODUCT_ADDED',
    entityType: 'PRODUCT',
    entityId: 1,
    entityName: 'HP Laptop 15s',
    details: 'Product added to inventory with SKU: LAP-HP-001',
    oldValue: null,
    newValue: 'Stock: 25, Price: ₹45000',
    timestamp: new Date(Date.now() - 7200000).toISOString() // 2 hours ago
  },
  {
    transactionId: 2,
    userId: 'manager@inventra.com',
    action: 'STOCK_IN',
    entityType: 'PRODUCT',
    entityId: 2,
    entityName: 'Logitech Mouse',
    details: 'Stock increased by 10 units',
    oldValue: '5',
    newValue: '15',
    timestamp: new Date(Date.now() - 14400000).toISOString() // 4 hours ago
  },
  {
    transactionId: 3,
    userId: 'user@inventra.com',
    action: 'STOCK_OUT',
    entityType: 'PRODUCT',
    entityId: 3,
    entityName: 'Dell Monitor 24"',
    details: 'Stock decreased by 3 units',
    oldValue: '3',
    newValue: '0',
    timestamp: new Date(Date.now() - 18000000).toISOString() // 5 hours ago
  },
  {
    transactionId: 4,
    userId: 'admin@inventra.com',
    action: 'PRODUCT_UPDATED',
    entityType: 'PRODUCT',
    entityId: 4,
    entityName: 'Corsair Keyboard',
    details: 'Product details updated',
    oldValue: 'Price: ₹3000',
    newValue: 'Price: ₹3500',
    timestamp: new Date(Date.now() - 86400000).toISOString() // 1 day ago
  },
  {
    transactionId: 5,
    userId: 'admin@inventra.com',
    action: 'PRODUCT_DELETED',
    entityType: 'PRODUCT',
    entityId: 10,
    entityName: 'Old Product XYZ',
    details: 'Product removed from inventory',
    oldValue: 'Stock: 0, SKU: OLD-001',
    newValue: null,
    timestamp: new Date(Date.now() - 172800000).toISOString() // 2 days ago
  },
  {
    transactionId: 6,
    userId: 'manager@inventra.com',
    action: 'STOCK_IN',
    entityType: 'PRODUCT',
    entityId: 1,
    entityName: 'HP Laptop 15s',
    details: 'Stock increased by 5 units',
    oldValue: '20',
    newValue: '25',
    timestamp: new Date(Date.now() - 259200000).toISOString() // 3 days ago
  },
  {
    transactionId: 7,
    userId: 'admin@inventra.com',
    action: 'ALERT_RESOLVED',
    entityType: 'ALERT',
    entityId: 5,
    entityName: 'Low Stock Alert',
    details: 'Alert for Logitech Mouse resolved',
    oldValue: 'Status: ACTIVE',
    newValue: 'Status: RESOLVED',
    timestamp: new Date(Date.now() - 345600000).toISOString() // 4 days ago
  }
];

let nextTransactionId = 8;

// Log a new transaction
export const logTransaction = (transactionData) => {
  const transaction = {
    transactionId: nextTransactionId++,
    timestamp: new Date().toISOString(),
    ...transactionData
  };
  mockTransactions.unshift(transaction); // Add to beginning
  return transaction;
};

export const getAllTransactions = () => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: mockTransactions });
      }, 500);
    });
  }
  return axios.get(API_URL);
};

export const getTransactionsByAction = (action) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const filtered = mockTransactions.filter(t => t.action === action);
        resolve({ data: filtered });
      }, 500);
    });
  }
  return axios.get(`${API_URL}/action/${action}`);
};

export const getTransactionsByUser = (userId) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const filtered = mockTransactions.filter(t => t.userId === userId);
        resolve({ data: filtered });
      }, 500);
    });
  }
  return axios.get(`${API_URL}/user/${userId}`);
};

export const getTransactionsByDateRange = (startDate, endDate) => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const filtered = mockTransactions.filter(t => {
          const tDate = new Date(t.timestamp);
          return tDate >= new Date(startDate) && tDate <= new Date(endDate);
        });
        resolve({ data: filtered });
      }, 500);
    });
  }
  return axios.get(`${API_URL}/date-range`, { params: { startDate, endDate } });
};

export const exportTransactionsCSV = () => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Generate CSV content
        const headers = ['Transaction ID', 'User', 'Action', 'Entity', 'Details', 'Old Value', 'New Value', 'Timestamp'];
        const rows = mockTransactions.map(t => [
          t.transactionId,
          t.userId,
          t.action,
          t.entityName,
          t.details,
          t.oldValue || 'N/A',
          t.newValue || 'N/A',
          new Date(t.timestamp).toLocaleString()
        ]);
        
        const csvContent = [
          headers.join(','),
          ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        resolve({ data: csvContent });
      }, 800);
    });
  }
  return axios.get(`${API_URL}/export/csv`);
};

// Helper function to get action color/icon
export const getActionInfo = (action) => {
  const actionMap = {
    'PRODUCT_ADDED': { icon: '➕', color: 'green', label: 'Product Added' },
    'PRODUCT_UPDATED': { icon: '✏️', color: 'blue', label: 'Product Updated' },
    'PRODUCT_DELETED': { icon: '🗑️', color: 'red', label: 'Product Deleted' },
    'STOCK_IN': { icon: '⬆️', color: 'green', label: 'Stock In' },
    'STOCK_OUT': { icon: '⬇️', color: 'orange', label: 'Stock Out' },
    'ALERT_RESOLVED': { icon: '✓', color: 'purple', label: 'Alert Resolved' },
    'ALERT_CREATED': { icon: '⚠️', color: 'orange', label: 'Alert Created' }
  };
  return actionMap[action] || { icon: '📝', color: 'gray', label: action };
};
