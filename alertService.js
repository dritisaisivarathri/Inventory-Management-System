// Alert stack to prevent duplicates (Rule 6)
let alertStack = [];

const USE_MOCK = true;

// Mock alerts data
let mockAlerts = [
  {
    alertId: 1,
    productId: 2,
    productName: 'Logitech Mouse',
    alertType: 'LOW_STOCK',
    message: 'Stock level is below minimum threshold. Current stock: 3 units.',
    currentStock: 3,
    minStockLevel: 5,
    timestamp: new Date(Date.now() - 18000000).toISOString(), // 5 hours ago
    resolved: false
  },
  {
    alertId: 2,
    productId: 3,
    productName: 'Dell Monitor 24 inch',
    alertType: 'OUT_OF_STOCK',
    message: 'Product is out of stock. Immediate restocking required.',
    currentStock: 0,
    minStockLevel: 3,
    timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
    resolved: false
  }
];

let nextAlertId = 3;

// Rule 6: Stack-based alert system with duplicate prevention
export const checkLowStockAlerts = (products) => {
  if (!products || products.length === 0) return;

  products.forEach(product => {
    // Rule 4 & 5: Check threshold and trigger alerts
    if (product.stockQuantity <= product.minStockLevel) {
      const alertType = product.stockQuantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
      
      // Rule 6: Stack.peek() - Check if alert already exists for this product
      const existingAlert = alertStack.find(
        a => a.productId === product.productId && !a.resolved
      );

      if (!existingAlert) {
        // Push to stack only if not duplicate
        const newAlert = {
          alertId: nextAlertId++,
          productId: product.productId,
          productName: product.name,
          alertType: alertType,
          message: alertType === 'OUT_OF_STOCK' 
            ? `Product "${product.name}" is out of stock. Immediate restocking required.`
            : `Stock level for "${product.name}" is below minimum threshold. Current: ${product.stockQuantity}, Min: ${product.minStockLevel}`,
          currentStock: product.stockQuantity,
          minStockLevel: product.minStockLevel,
          timestamp: new Date().toISOString(),
          resolved: false
        };

        alertStack.push(newAlert); // Stack push
        mockAlerts.push(newAlert);
        
        // Store in localStorage
        localStorage.setItem('alertStack', JSON.stringify(alertStack));
      }
    } else {
      // Auto-resolve alerts when stock is replenished (Rule 5)
      const alertIndex = alertStack.findIndex(
        a => a.productId === product.productId && !a.resolved
      );
      
      if (alertIndex !== -1) {
        alertStack[alertIndex].resolved = true;
        alertStack[alertIndex].resolvedAt = new Date().toISOString();
        
        const mockIndex = mockAlerts.findIndex(a => a.alertId === alertStack[alertIndex].alertId);
        if (mockIndex !== -1) {
          mockAlerts[mockIndex].resolved = true;
          mockAlerts[mockIndex].resolvedAt = new Date().toISOString();
        }
        
        localStorage.setItem('alertStack', JSON.stringify(alertStack));
      }
    }
  });
};

// Get all alerts (active and resolved)
export const getAllAlerts = () => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: mockAlerts });
      }, 500);
    });
  }
  return Promise.resolve({ data: [] });
};

// Get only active alerts
export const getActiveAlerts = () => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: mockAlerts });
      }, 500);
    });
  }
  return Promise.resolve({ data: [] });
};

// Get alert by ID
export const getAlertById = (id) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const alert = mockAlerts.find(a => a.alertId === parseInt(id));
        if (alert) {
          resolve({ data: alert });
        } else {
          reject({ message: 'Alert not found' });
        }
      }, 300);
    });
  }
  return Promise.reject({ message: 'Alert not found' });
};

// Resolve alert (Rule 5)
export const resolveAlert = (id) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const alert = mockAlerts.find(a => a.alertId === parseInt(id));
        if (alert) {
          alert.resolved = true;
          alert.resolvedAt = new Date().toISOString();
          
          // Update stack
          const stackIndex = alertStack.findIndex(a => a.alertId === parseInt(id));
          if (stackIndex !== -1) {
            alertStack[stackIndex].resolved = true;
            alertStack[stackIndex].resolvedAt = new Date().toISOString();
            localStorage.setItem('alertStack', JSON.stringify(alertStack));
          }
          
          // Log transaction
          if (typeof window !== 'undefined') {
            const transactionService = require('./transactionService');
            transactionService.logTransaction({
              userId: localStorage.getItem('userEmail') || 'user@inventra.com',
              action: 'ALERT_RESOLVED',
              entityType: 'ALERT',
              entityId: alert.alertId,
              entityName: alert.productName,
              details: `Alert resolved: ${alert.message}`,
              oldValue: 'Active',
              newValue: 'Resolved'
            });
          }
          
          resolve({ data: alert });
        } else {
          reject({ message: 'Alert not found' });
        }
      }, 500);
    });
  }
  return Promise.reject({ message: 'Alert not found' });
};

// Get active alerts count
export const getActiveAlertsCount = () => {
  const activeAlerts = mockAlerts.filter(a => !a.resolved);
  return activeAlerts.length;
};

// Get alert statistics
export const getAlertStats = () => {
  const active = mockAlerts.filter(a => !a.resolved);
  const resolved = mockAlerts.filter(a => a.resolved);
  const lowStock = active.filter(a => a.alertType === 'LOW_STOCK');
  const outOfStock = active.filter(a => a.alertType === 'OUT_OF_STOCK');

  return {
    total: active.length,
    lowStock: lowStock.length,
    outOfStock: outOfStock.length,
    resolved: resolved.length
  };
};

// Initialize alert stack from localStorage
if (typeof window !== 'undefined') {
  const savedStack = localStorage.getItem('alertStack');
  if (savedStack) {
    try {
      alertStack = JSON.parse(savedStack);
    } catch (e) {
      alertStack = [];
    }
  }
}

// Export all functions
export default {
  checkLowStockAlerts,
  getAllAlerts,
  getActiveAlerts,
  getAlertById,
  resolveAlert,
  getActiveAlertsCount,
  getAlertStats
};
