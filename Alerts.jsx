import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getActiveAlerts,
  getAlertById,
  resolveAlert,
  getAlertStats
} from '../../services/alertService';
import { getUserRole, isManager } from '../../services/authService';
import './Alerts.css';

function Alerts() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ACTIVE');
  const [searchTerm, setSearchTerm] = useState('');
  const [showSidebar, setShowSidebar] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    lowStock: 0,
    outOfStock: 0,
    resolved: 0
  });

  const userRole = getUserRole();
  const canResolve = isManager();

  useEffect(() => {
    loadAlerts();
  }, []);

  useEffect(() => {
    filterAlerts();
  }, [alerts, filterType, filterStatus, searchTerm]);

  const loadAlerts = async () => {
    try {
      const response = await getActiveAlerts();
      const alertsData = response.data;
      
      // Sort by timestamp (newest first) - Stack behavior
      const sortedAlerts = alertsData.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      );
      
      setAlerts(sortedAlerts);
      
      // Calculate stats (Rule 4: Alert Statistics)
      const statsData = {
        total: sortedAlerts.filter(a => !a.resolved).length,
        lowStock: sortedAlerts.filter(a => !a.resolved && a.alertType === 'LOW_STOCK').length,
        outOfStock: sortedAlerts.filter(a => !a.resolved && a.alertType === 'OUT_OF_STOCK').length,
        resolved: sortedAlerts.filter(a => a.resolved).length
      };
      setStats(statsData);
      
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAlerts = () => {
    let filtered = [...alerts];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(a =>
        a.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.message?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Type filter (Rule 4: Alert Types)
    if (filterType !== 'ALL') {
      filtered = filtered.filter(a => a.alertType === filterType);
    }

    // Status filter
    if (filterStatus === 'ACTIVE') {
      filtered = filtered.filter(a => !a.resolved);
    } else if (filterStatus === 'RESOLVED') {
      filtered = filtered.filter(a => a.resolved);
    }

    setFilteredAlerts(filtered);
  };

  const getAlertInfo = (alertType) => {
    // Rule 4: Alert Type Classification
    switch (alertType) {
      case 'LOW_STOCK':
        return {
          icon: '⚠️',
          label: 'LOW STOCK',
          color: 'orange',
          priority: 'MEDIUM',
          description: 'Stock level is below minimum threshold'
        };
      case 'OUT_OF_STOCK':
        return {
          icon: '🔴',
          label: 'OUT OF STOCK',
          color: 'red',
          priority: 'HIGH',
          description: 'Product is completely out of stock'
        };
      default:
        return {
          icon: 'ℹ️',
          label: 'INFO',
          color: 'blue',
          priority: 'LOW',
          description: 'General information'
        };
    }
  };

  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
    
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleResolveAlert = async (alert) => {
    if (!canResolve) {
      alert('Only Managers and Admins can resolve alerts');
      return;
    }

    const confirmMsg = `Are you sure you want to resolve this alert for "${alert.productName}"?\n\nMake sure the stock has been replenished.`;
    
    if (!window.confirm(confirmMsg)) {
      return;
    }

    try {
      await resolveAlert(alert.alertId);
      await loadAlerts();
      if (showModal) {
        setShowModal(false);
      }
    } catch (error) {
      alert('Failed to resolve alert: ' + (error.response?.data?.message || error.message));
    }
  };

  const viewAlertDetails = (alert) => {
    setSelectedAlert(alert);
    setShowModal(true);
  };

  return (
    <div className="alerts-container">
      {/* Mobile Sidebar */}
      <div className={`mobile-sidebar ${showSidebar ? 'active' : ''}`}>
        <div className="sidebar-overlay" onClick={() => setShowSidebar(false)}></div>
        <div className="sidebar-content">
          <div className="sidebar-header">
            <div className="logo">
              <span className="logo-icon">📦</span>
              <h2>Inventra</h2>
            </div>
            <button className="close-sidebar" onClick={() => setShowSidebar(false)}>✕</button>
          </div>

          <nav className="sidebar-nav">
            <a href="/dashboard" className="nav-item">
              <span className="nav-icon">📊</span>
              <span>Dashboard</span>
            </a>
            <a href="/products" className="nav-item">
              <span className="nav-icon">📦</span>
              <span>Products</span>
            </a>
            <a href="/alerts" className="nav-item active">
              <span className="nav-icon">🔔</span>
              <span>Alerts</span>
            </a>
            <a href="/transactions" className="nav-item">
              <span className="nav-icon">📝</span>
              <span>Transactions</span>
            </a>
          </nav>
        </div>
      </div>

      {/* Top Bar */}
      <div className="alerts-topbar">
        <div className="topbar-left">
          <button className="menu-btn" onClick={() => setShowSidebar(true)}>
            ☰
          </button>
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            ← Back to Dashboard
          </button>
          <div className="page-title">
            <h1>Alert Center 🔔</h1>
            <p className="page-subtitle">Stack-based intelligent alert system</p>
          </div>
        </div>
        
        {stats.total > 0 && (
          <div className="alert-count-badge">
            <span className="badge-icon">🔔</span>
            <span className="badge-count">{stats.total}</span>
            <span className="badge-text">Active Alerts</span>
          </div>
        )}
      </div>

      {/* Rule 6: Stack Info Banner */}
      <div className="stack-info-banner">
        <div className="banner-icon">📚</div>
        <div className="banner-content">
          <h4>🎯 Stack-Based Alert System (LIFO)</h4>
          <p>
            <strong>Rule 6 Implementation:</strong> Alerts use Stack data structure (Last-In-First-Out). 
            Duplicate alerts for the same product are prevented using <code>Stack.peek()</code> - 
            only new alerts for different products are pushed. This prevents alert flooding!
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="alerts-stats">
        <div className="stat-card stat-card-hover" onClick={() => { setFilterStatus('ACTIVE'); setFilterType('ALL'); }}>
          <div className="stat-icon red">🔔</div>
          <div className="stat-details">
            <h3>Active Alerts</h3>
            <p className="stat-number">{stats.total}</p>
            <span className="stat-label">Requires attention</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover" onClick={() => { setFilterStatus('ACTIVE'); setFilterType('LOW_STOCK'); }}>
          <div className="stat-icon orange">⚠️</div>
          <div className="stat-details">
            <h3>Low Stock</h3>
            <p className="stat-number">{stats.lowStock}</p>
            <span className="stat-label">Below threshold</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover" onClick={() => { setFilterStatus('ACTIVE'); setFilterType('OUT_OF_STOCK'); }}>
          <div className="stat-icon red">🔴</div>
          <div className="stat-details">
            <h3>Out of Stock</h3>
            <p className="stat-number">{stats.outOfStock}</p>
            <span className="stat-label">Critical priority</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover" onClick={() => setFilterStatus('RESOLVED')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-details">
            <h3>Resolved</h3>
            <p className="stat-number">{stats.resolved}</p>
            <span className="stat-label">Completed actions</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="alerts-filters">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by product name or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Alert Type</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="ALL">All Types</option>
            <option value="LOW_STOCK">Low Stock Only</option>
            <option value="OUT_OF_STOCK">Out of Stock Only</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ACTIVE">Active Alerts</option>
            <option value="RESOLVED">Resolved Alerts</option>
            <option value="ALL">All Alerts</option>
          </select>
        </div>
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="loading-state">
          <div className="spinner-large"></div>
          <p>Loading alerts...</p>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            {filterStatus === 'ACTIVE' ? '🎉' : '📋'}
          </div>
          <h3>
            {filterStatus === 'ACTIVE' 
              ? 'No Active Alerts!' 
              : 'No Alerts Found'}
          </h3>
          <p>
            {filterStatus === 'ACTIVE'
              ? 'All products are well-stocked. Great job!'
              : 'Try adjusting your filters or search criteria'}
          </p>
        </div>
      ) : (
        <div className="alerts-list">
          {filteredAlerts.map((alert, index) => {
            const alertInfo = getAlertInfo(alert.alertType);
            return (
              <div 
                key={alert.alertId} 
                className={`alert-card alert-card-${alertInfo.color} ${alert.resolved ? 'alert-resolved' : ''}`}
              >
                {/* Stack Position Indicator (Rule 6) */}
                <div className="stack-position">
                  <span className="stack-badge">
                    Stack Position: {index + 1}
                  </span>
                  {index === 0 && (
                    <span className="top-stack-badge">
                      📌 TOP (peek)
                    </span>
                  )}
                </div>

                <div className="alert-card-header">
                  <div className="alert-icon-large">
                    {alertInfo.icon}
                  </div>
                  <div className="alert-header-info">
                    <div className="alert-badges">
                      <span className={`alert-type-badge badge-${alertInfo.color}`}>
                        {alertInfo.label}
                      </span>
                      <span className={`priority-badge priority-${alertInfo.priority.toLowerCase()}`}>
                        {alertInfo.priority} PRIORITY
                      </span>
                      {alert.resolved && (
                        <span className="resolved-badge">
                          ✓ RESOLVED
                        </span>
                      )}
                    </div>
                    <h3 className="alert-product-name">{alert.productName || 'Unknown Product'}</h3>
                    <p className="alert-message">{alert.message}</p>
                  </div>
                </div>

                <div className="alert-details-grid">
                  <div className="detail-item">
                    <span className="detail-label">🆔 Alert ID</span>
                    <span className="detail-value">#{alert.alertId}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">📦 Product ID</span>
                    <span className="detail-value">#{alert.productId}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">📊 Current Stock</span>
                    <span className="detail-value stock-value">{alert.currentStock || 0}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">⚠️ Min Level</span>
                    <span className="detail-value min-value">{alert.minStockLevel || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">🕐 Created</span>
                    <span className="detail-value">{formatTimeAgo(alert.timestamp)}</span>
                  </div>
                  {alert.resolved && alert.resolvedAt && (
                    <div className="detail-item">
                      <span className="detail-label">✓ Resolved</span>
                      <span className="detail-value">{formatTimeAgo(alert.resolvedAt)}</span>
                    </div>
                  )}
                </div>

                <div className="alert-actions">
                  <button 
                    className="btn-view-details"
                    onClick={() => viewAlertDetails(alert)}
                  >
                    <span>👁️</span>
                    <span>View Details</span>
                  </button>
                  
                  {!alert.resolved && canResolve && (
                    <button 
                      className="btn-resolve"
                      onClick={() => handleResolveAlert(alert)}
                    >
                      <span>✓</span>
                      <span>Resolve Alert</span>
                    </button>
                  )}
                  
                  <button 
                    className="btn-view-product"
                    onClick={() => navigate('/products')}
                  >
                    <span>📦</span>
                    <span>View Product</span>
                  </button>
                </div>

                {/* Rule 5: Threshold Information */}
                {!alert.resolved && (
                  <div className="threshold-info">
                    <div className="threshold-bar">
                      <div 
                        className="threshold-fill"
                        style={{ 
                          width: `${Math.min(((alert.currentStock || 0) / (alert.minStockLevel || 1)) * 100, 100)}%`,
                          background: alert.alertType === 'OUT_OF_STOCK' 
                            ? 'linear-gradient(90deg, #f56565, #e53e3e)'
                            : 'linear-gradient(90deg, #ed8936, #dd6b20)'
                        }}
                      ></div>
                    </div>
                    <p className="threshold-text">
                      <strong>Rule 5:</strong> Alert triggered when stock ({alert.currentStock || 0}) 
                      {alert.alertType === 'OUT_OF_STOCK' ? ' = 0' : ` ≤ threshold (${alert.minStockLevel})`}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Alert Details Modal */}
      {showModal && selectedAlert && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🔍 Alert Details</h2>
              <button className="btn-close-modal" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              <div className="alert-detail-section">
                <h3>📋 Basic Information</h3>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-key">Alert ID:</span>
                    <span className="detail-val">#{selectedAlert.alertId}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Product Name:</span>
                    <span className="detail-val">{selectedAlert.productName}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Product ID:</span>
                    <span className="detail-val">#{selectedAlert.productId}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Alert Type:</span>
                    <span className="detail-val">{getAlertInfo(selectedAlert.alertType).label}</span>
                  </div>
                </div>
              </div>

              <div className="alert-detail-section">
                <h3>📊 Stock Information</h3>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-key">Current Stock:</span>
                    <span className="detail-val stock-highlight">{selectedAlert.currentStock || 0} units</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Minimum Level:</span>
                    <span className="detail-val min-highlight">{selectedAlert.minStockLevel || 'N/A'} units</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Stock Deficit:</span>
                    <span className="detail-val deficit-highlight">
                      {Math.max(0, (selectedAlert.minStockLevel || 0) - (selectedAlert.currentStock || 0))} units needed
                    </span>
                  </div>
                </div>
              </div>

              <div className="alert-detail-section">
                <h3>⏰ Timeline</h3>
                <div className="detail-grid">
                  <div className="detail-row">
                    <span className="detail-key">Alert Created:</span>
                    <span className="detail-val">{new Date(selectedAlert.timestamp).toLocaleString('en-IN')}</span>
                  </div>
                  {selectedAlert.resolved && selectedAlert.resolvedAt && (
                    <div className="detail-row">
                      <span className="detail-key">Resolved At:</span>
                      <span className="detail-val">{new Date(selectedAlert.resolvedAt).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="alert-detail-section">
                <h3>💬 Message</h3>
                <p className="alert-full-message">{selectedAlert.message}</p>
              </div>

              {!selectedAlert.resolved && canResolve && (
                <div className="modal-actions">
                  <button 
                    className="btn-resolve-large"
                    onClick={() => handleResolveAlert(selectedAlert)}
                  >
                    <span>✓</span>
                    <span>Mark as Resolved</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Alerts;
