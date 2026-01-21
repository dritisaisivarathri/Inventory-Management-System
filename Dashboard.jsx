import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { logout, getUserRole } from '../../services/authService';
import { getActiveAlertsCount } from '../../services/alertService';
import { getAllProducts } from '../../services/productService';
import { checkLowStockAlerts } from '../../services/alertService';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();
  const userEmail = localStorage.getItem('userEmail') || 'User';
  const username = localStorage.getItem('username') || 'User';
  const userRole = getUserRole();
  const [alertCount, setAlertCount] = useState(0);
  const [showSidebar, setShowSidebar] = useState(false);
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStock: 0,
    inStock: 0,
    transactions: 1247
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await getAllProducts();
      const products = response.data;

      checkLowStockAlerts(products);

      const total = products.length;
      const lowStock = products.filter(p => p.stockQuantity > 0 && p.stockQuantity <= p.minStockLevel).length;
      const outOfStock = products.filter(p => p.stockQuantity === 0).length;
      const inStock = products.filter(p => p.stockQuantity > p.minStockLevel).length;

      setStats({
        totalProducts: total,
        lowStock: lowStock + outOfStock,
        inStock: inStock,
        transactions: 1247
      });

      const activeAlerts = getActiveAlertsCount();
      setAlertCount(activeAlerts);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      navigate('/login');
    }
  };

  const getRoleInfo = () => {
    switch(userRole) {
      case 'ADMIN':
        return { icon: '👑', label: 'Administrator', color: '#9f7aea' };
      case 'MANAGER':
        return { icon: '👔', label: 'Manager', color: '#667eea' };
      default:
        return { icon: '👤', label: 'User', color: '#48bb78' };
    }
  };

  const roleInfo = getRoleInfo();
  const canModifyProducts = userRole === 'ADMIN' || userRole === 'MANAGER';

  return (
    <div className="dashboard-container">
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

          <div className="role-indicator-mobile" style={{ backgroundColor: roleInfo.color }}>
            <span>{roleInfo.icon}</span>
            <span className="role-text">{roleInfo.label}</span>
          </div>

          <nav className="sidebar-nav">
            <a href="/dashboard" className="nav-item active">
              <span className="nav-icon">📊</span>
              <span>Dashboard</span>
            </a>
            <a href="/products" className="nav-item">
              <span className="nav-icon">📦</span>
              <span>Products</span>
              {!canModifyProducts && <span className="view-only-badge">View Only</span>}
            </a>
            <a href="/alerts" className="nav-item">
              <span className="nav-icon">🔔</span>
              <span>Alerts</span>
              {alertCount > 0 && (
                <span className="alert-badge-nav">{alertCount}</span>
              )}
            </a>
            <a href="/transactions" className="nav-item">
              <span className="nav-icon">📝</span>
              <span>Transactions</span>
              {userRole === 'USER' && <span className="view-only-badge">My Activity</span>}
            </a>
          </nav>

          <div className="sidebar-footer">
            <div className="user-info-sidebar">
              <div className="user-avatar-large">{username.charAt(0).toUpperCase()}</div>
              <div className="user-details">
                <p className="user-name-sidebar">{username}</p>
                <p className="user-email-sidebar">{userEmail}</p>
              </div>
            </div>
            <button className="logout-btn-sidebar" onClick={handleLogout}>
              <span className="nav-icon">🚪</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Top Bar */}
        <div className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" onClick={() => setShowSidebar(true)}>
              ☰
            </button>
            <div className="page-title-dash">
              <h1>Welcome Back, {username}! 👋</h1>
              <p className="topbar-subtitle">Here's what's happening with your inventory today</p>
            </div>
          </div>
          <div className="user-profile">
            <div className="notification-bell" onClick={() => navigate('/alerts')}>
              🔔
              {alertCount > 0 && <span className="notification-count">{alertCount}</span>}
            </div>
            <div className="user-avatar">{username.charAt(0).toUpperCase()}</div>
            <div className="user-info">
              <span className="user-name">{username}</span>
              <span className="user-role" style={{ color: roleInfo.color }}>
                {roleInfo.icon} {roleInfo.label}
              </span>
            </div>
          </div>
        </div>

        {/* Alert Banner (if alerts exist) */}
        {alertCount > 0 && (
          <div className="alert-banner" onClick={() => navigate('/alerts')}>
            <div className="banner-icon">⚠️</div>
            <div className="banner-content">
              <h4>⚡ Attention Required!</h4>
              <p>You have {alertCount} active inventory alert{alertCount > 1 ? 's' : ''}. Click to view details and take action.</p>
            </div>
            <button className="banner-btn">View Alerts →</button>
          </div>
        )}

        {/* Dashboard Cards */}
        <div className="dashboard-stats">
          <div className="stat-card stat-card-clickable" onClick={() => navigate('/products')}>
            <div className="stat-icon blue">📦</div>
            <div className="stat-details">
              <h3>Total Products</h3>
              <p className="stat-number">{stats.totalProducts}</p>
              <span className="stat-change positive">✓ Active inventory</span>
            </div>
            <div className="card-hover-indicator">→</div>
          </div>

          <div className="stat-card stat-card-clickable" onClick={() => navigate('/alerts')}>
            <div className="stat-icon orange">⚠️</div>
            <div className="stat-details">
              <h3>Low Stock Items</h3>
              <p className="stat-number">{stats.lowStock}</p>
              <span className="stat-change negative">⚠ Needs attention</span>
            </div>
            <div className="card-hover-indicator">→</div>
          </div>

          <div className="stat-card stat-card-clickable">
            <div className="stat-icon green">✓</div>
            <div className="stat-details">
              <h3>In Stock</h3>
              <p className="stat-number">{stats.inStock}</p>
              <span className="stat-change positive">
                ✓ {stats.totalProducts > 0 ? Math.round((stats.inStock / stats.totalProducts) * 100) : 0}% availability
              </span>
            </div>
            <div className="card-hover-indicator">→</div>
          </div>

          <div className="stat-card stat-card-clickable" onClick={() => navigate('/transactions')}>
            <div className="stat-icon purple">📝</div>
            <div className="stat-details">
              <h3>Transactions</h3>
              <p className="stat-number">{stats.transactions}</p>
              <span className="stat-change positive">✓ +8% this week</span>
            </div>
            <div className="card-hover-indicator">→</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h2>⚡ Quick Actions</h2>
          <div className="action-buttons">
            {canModifyProducts && (
              <button className="action-btn action-btn-primary" onClick={() => navigate('/products')}>
                <span className="action-icon">➕</span>
                <div className="action-text">
                  <span className="action-title">Add New Product</span>
                  <span className="action-subtitle">Add items to inventory</span>
                </div>
              </button>
            )}
            <button className="action-btn action-btn-warning" onClick={() => navigate('/alerts')}>
              <span className="action-icon">🔔</span>
              <div className="action-text">
                <span className="action-title">View Alerts</span>
                <span className="action-subtitle">{alertCount} active alerts</span>
              </div>
            </button>
            <button className="action-btn action-btn-info" onClick={() => navigate('/transactions')}>
              <span className="action-icon">📊</span>
              <div className="action-text">
                <span className="action-title">View Reports</span>
                <span className="action-subtitle">Transaction history</span>
              </div>
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="recent-activity">
          <h2>📋 Recent Activity</h2>
          <div className="activity-list">
            <div className="activity-item activity-item-hover">
              <div className="activity-icon green">✓</div>
              <div className="activity-details">
                <p className="activity-text">Product "HP Laptop 15s" stock updated successfully</p>
                <span className="activity-time">🕐 2 hours ago</span>
              </div>
            </div>
            <div className="activity-item activity-item-hover">
              <div className="activity-icon orange">⚠️</div>
              <div className="activity-details">
                <p className="activity-text">Low stock alert triggered for "Logitech Mouse"</p>
                <span className="activity-time">🕐 5 hours ago</span>
              </div>
            </div>
            <div className="activity-item activity-item-hover">
              <div className="activity-icon blue">📦</div>
              <div className="activity-details">
                <p className="activity-text">Stock updated for "Dell Monitor 24 inch"</p>
                <span className="activity-time">🕐 1 day ago</span>
              </div>
            </div>
          </div>
        </div>

        {/* Access Control Info */}
        {userRole === 'USER' && (
          <div className="access-info-banner">
            <div className="info-icon">ℹ️</div>
            <div className="info-content">
              <h4>User Access Level</h4>
              <p>You have view-only access. Contact an administrator for product modification permissions.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
