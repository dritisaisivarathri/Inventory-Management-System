import axios from 'axios';
import { logTransaction } from './transactionService';


const API_URL = 'http://localhost:8080/api/products';
const USE_MOCK = true; // Set to false when backend is ready

// Mock product data
let mockProducts = [
  {
    productId: 1,
    sku: 'LAP-HP-001',
    name: 'HP Laptop 15s',
    category: 'Electronics',
    unitPrice: 45000,
    stockQuantity: 25,
    minStockLevel: 10
  },
  {
    productId: 2,
    sku: 'MOU-LOG-002',
    name: 'Logitech Mouse',
    category: 'Accessories',
    unitPrice: 800,
    stockQuantity: 5,
    minStockLevel: 15
  },
  {
    productId: 3,
    sku: 'MON-DEL-003',
    name: 'Dell Monitor 24"',
    category: 'Electronics',
    unitPrice: 12000,
    stockQuantity: 0,
    minStockLevel: 5
  },
  {
    productId: 4,
    sku: 'KEY-COR-004',
    name: 'Corsair Keyboard',
    category: 'Accessories',
    unitPrice: 3500,
    stockQuantity: 18,
    minStockLevel: 8
  }
];

let nextId = 5;

export const getAllProducts = () => {
  if (USE_MOCK) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ data: mockProducts });
      }, 500);
    });
  }
  return axios.get(API_URL);
};

export const getProductById = (id) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const product = mockProducts.find(p => p.productId === parseInt(id));
        if (product) {
          resolve({ data: product });
        } else {
          reject({ message: 'Product not found' });
        }
      }, 500);
    });
  }
  return axios.get(`${API_URL}/${id}`);
};

export const addProduct = (productData) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const duplicate = mockProducts.find(p => p.sku === productData.sku);
        if (duplicate) {
          reject({ message: 'Error: Duplicate SKU. Product already exists.' });
          return;
        }
        
        const newProduct = {
          ...productData,
          productId: nextId++,
          stockQuantity: parseInt(productData.stockQuantity) || 0
        };
        mockProducts.push(newProduct);
        
        // Log transaction
        logTransaction({
          userId: localStorage.getItem('userEmail') || 'user@inventra.com',
          action: 'PRODUCT_ADDED',
          entityType: 'PRODUCT',
          entityId: newProduct.productId,
          entityName: newProduct.name,
          details: `Product added to inventory with SKU: ${newProduct.sku}`,
          oldValue: null,
          newValue: `Stock: ${newProduct.stockQuantity}, Price: ₹${newProduct.unitPrice}`
        });
        
        resolve({ data: newProduct });
      }, 800);
    });
  }
  return axios.post(API_URL, productData);
};


export const updateProduct = (id, productData) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = mockProducts.findIndex(p => p.productId === parseInt(id));
        if (index !== -1) {
          const oldProduct = { ...mockProducts[index] };
          mockProducts[index] = { ...mockProducts[index], ...productData };
          
          // Log transaction
          logTransaction({
            userId: localStorage.getItem('userEmail') || 'user@inventra.com',
            action: 'PRODUCT_UPDATED',
            entityType: 'PRODUCT',
            entityId: parseInt(id),
            entityName: mockProducts[index].name,
            details: 'Product details updated',
            oldValue: `Price: ₹${oldProduct.unitPrice}`,
            newValue: `Price: ₹${mockProducts[index].unitPrice}`
          });
          
          resolve({ data: mockProducts[index] });
        } else {
          reject({ message: 'Product not found' });
        }
      }, 800);
    });
  }
  return axios.put(`${API_URL}/${id}`, productData);
};
export const deleteProduct = (id) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const index = mockProducts.findIndex(p => p.productId === parseInt(id));
        if (index !== -1) {
          const product = mockProducts[index];
          
          // Log transaction
          logTransaction({
            userId: localStorage.getItem('userEmail') || 'user@inventra.com',
            action: 'PRODUCT_DELETED',
            entityType: 'PRODUCT',
            entityId: parseInt(id),
            entityName: product.name,
            details: 'Product removed from inventory',
            oldValue: `Stock: ${product.stockQuantity}, SKU: ${product.sku}`,
            newValue: null
          });
          
          mockProducts.splice(index, 1);
          resolve({ data: { message: 'Product deleted successfully' } });
        } else {
          reject({ message: 'Product not found' });
        }
      }, 500);
    });
  }
  return axios.delete(`${API_URL}/${id}`);
};

export const stockIn = (id, quantity) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const product = mockProducts.find(p => p.productId === parseInt(id));
        if (product) {
          const oldStock = product.stockQuantity;
          product.stockQuantity += parseInt(quantity);
          
          // Log transaction
          logTransaction({
            userId: localStorage.getItem('userEmail') || 'user@inventra.com',
            action: 'STOCK_IN',
            entityType: 'PRODUCT',
            entityId: parseInt(id),
            entityName: product.name,
            details: `Stock increased by ${quantity} units`,
            oldValue: oldStock.toString(),
            newValue: product.stockQuantity.toString()
          });
          
          resolve({ data: product });
        } else {
          reject({ message: 'Product not found' });
        }
      }, 500);
    });
  }
  return axios.post(`${API_URL}/${id}/stock-in`, { quantity });
};


export const stockOut = (id, quantity) => {
  if (USE_MOCK) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const product = mockProducts.find(p => p.productId === parseInt(id));
        if (product) {
          if (product.stockQuantity < parseInt(quantity)) {
            reject({ message: 'Error: Insufficient stock' });
            return;
          }
          
          const oldStock = product.stockQuantity;
          product.stockQuantity -= parseInt(quantity);
          
          // Log transaction
          logTransaction({
            userId: localStorage.getItem('userEmail') || 'user@inventra.com',
            action: 'STOCK_OUT',
            entityType: 'PRODUCT',
            entityId: parseInt(id),
            entityName: product.name,
            details: `Stock decreased by ${quantity} units`,
            oldValue: oldStock.toString(),
            newValue: product.stockQuantity.toString()
          });
          
          resolve({ data: product });
        } else {
          reject({ message: 'Product not found' });
        }
      }, 500);
    });
  }
  return axios.post(`${API_URL}/${id}/stock-out`, { quantity });
};
