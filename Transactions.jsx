import { useState, useEffect } from 'react';
import { 
  getAllTransactions, 
  getActionInfo, 
  exportTransactionsCSV 
} from '../../services/transactionService';
import { getUserRole, isManager } from '../../services/authService';
import './Transactions.css';

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterUser, setFilterUser] = useState('ALL');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [exporting, setExporting] = useState(false);
  const userRole = getUserRole();
  const currentUserEmail = localStorage.getItem('userEmail');

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const response = await getAllTransactions();
      let data = response.data;
      
      // Filter transactions based on role
      if (userRole === 'USER') {
        data = data.filter(t => t.userId === currentUserEmail);
      }
      
      setTransactions(data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    if (!isManager()) {
      alert('Only Managers and Admins can export transaction data');
      return;
    }
    
    setExporting(true);
    try {
      const response = await exportTransactionsCSV();
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert('Error exporting transactions');
    } finally {
      setExporting(false);
    }
  };

  const formatDateTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`;
    return formatDateTime(timestamp);
  };

  const users = ['ALL', ...new Set(transactions.map(t => t.userId))];
  const actions = ['ALL', 'PRODUCT_ADDED', 'PRODUCT_UPDATED', 'PRODUCT_DELETED', 'STOCK_IN', 'STOCK_OUT', 'ALERT_RESOLVED'];

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = 
      transaction.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.userId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = filterAction === 'ALL' || transaction.action === filterAction;
    const matchesUser = filterUser === 'ALL' || transaction.userId === filterUser;

    let matchesDate = true;
    if (dateRange.start && dateRange.end) {
      const tDate = new Date(transaction.timestamp);
      matchesDate = tDate >= new Date(dateRange.start) && tDate <= new Date(dateRange.end);
    }

    return matchesSearch && matchesAction && matchesUser && matchesDate;
  });

  const stats = {
    total: transactions.length,
    today: transactions.filter(t => {
      const tDate = new Date(t.timestamp);
      const today = new Date();
      return tDate.toDateString() === today.toDateString();
    }).length,
    thisWeek: transactions.filter(t => {
      const tDate = new Date(t.timestamp);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      return tDate >= weekAgo;
    }).length
  };

  return (
    <div className="transactions-page">
      <div className="transactions-header">
        <div>
          <h1>Transaction History</h1>
          <p className="page-subtitle">
            {userRole === 'USER' 
              ? 'Your personal transaction history'
              : 'Complete audit trail of all system operations'}
          </p>
          {userRole !== 'USER' && (
            <span className="role-badge role-manager">👔 {userRole} ACCESS</span>
          )}
        </div>
        {isManager() && (
          <button className="btn-export" onClick={handleExportCSV} disabled={exporting}>
            {exporting ? (
              <>
                <span className="spinner"></span> Exporting...
              </>
            ) : (
              <>
                <span>📥</span> Export CSV
              </>
            )}
          </button>
        )}
      </div>

      <div className="transaction-stats">
        <div className="stat-card stat-card-hover">
          <div className="stat-icon blue">📝</div>
          <div className="stat-details">
            <h3>Total Transactions</h3>
            <p className="stat-number">{stats.total}</p>
            <span className="stat-label">All time records</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover">
          <div className="stat-icon green">📅</div>
          <div className="stat-details">
            <h3>Today</h3>
            <p className="stat-number">{stats.today}</p>
            <span className="stat-label">Recent activity</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover">
          <div className="stat-icon purple">📊</div>
          <div className="stat-details">
            <h3>This Week</h3>
            <p className="stat-number">{stats.thisWeek}</p>
            <span className="stat-label">Last 7 days</span>
          </div>
        </div>

        <div className="stat-card stat-card-hover">
          <div className="stat-icon orange">🔍</div>
          <div className="stat-details">
            <h3>Filtered Results</h3>
            <p className="stat-number">{filteredTransactions.length}</p>
            <span className="stat-label">Current view</span>
          </div>
        </div>
      </div>

      <div className="transaction-filters">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by name, user, or details..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Action Type</label>
          <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)}>
            {actions.map(action => (
              <option key={action} value={action}>
                {action === 'ALL' ? 'All Actions' : getActionInfo(action).label}
              </option>
            ))}
          </select>
        </div>

        {isManager() && (
          <div className="filter-group">
            <label>User Filter</label>
            <select value={filterUser} onChange={(e) => setFilterUser(e.target.value)}>
              {users.map(user => (
                <option key={user} value={user}>{user === 'ALL' ? 'All Users' : user}</option>
              ))}
            </select>
          </div>
        )}

        <div className="filter-group date-range">
          <label>From Date</label>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
          />
          <label>To Date</label>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner-large"></div>
          <p>Loading transactions...</p>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>No Transactions Found</h3>
          <p>Try adjusting your filters or search criteria</p>
        </div>
      ) : (
        <div className="transactions-timeline">
          {filteredTransactions.map(transaction => {
            const actionInfo = getActionInfo(transaction.action);
            return (
              <div key={transaction.transactionId} className="transaction-item">
                <div className={`transaction-icon transaction-icon-hover ${actionInfo.color}`}>
                  <span className="icon-emoji">{actionInfo.icon}</span>
                </div>

                <div className="transaction-line"></div>

                <div className="transaction-content-wrapper">
                  <div className="transaction-content transaction-content-hover">
                    <div className="transaction-header-row">
                      <div className="header-left">
                        <span className={`action-badge action-badge-${actionInfo.color}`}>
                          {actionInfo.label}
                        </span>
                        <h3 className="entity-name">{transaction.entityName}</h3>
                      </div>
                      <span className="transaction-time" title={formatDateTime(transaction.timestamp)}>
                        🕐 {formatTimeAgo(transaction.timestamp)}
                      </span>
                    </div>

                    <p className="transaction-details">{transaction.details}</p>

                    <div className="transaction-meta">
                      <div className="meta-item">
                        <span className="meta-label">👤 User</span>
                        <span className="meta-value">{transaction.userId}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">🔢 Transaction ID</span>
                        <span className="meta-value">#{transaction.transactionId}</span>
                      </div>
                    </div>

                    {(transaction.oldValue || transaction.newValue) && (
                      <div className="value-comparison">
                        {transaction.oldValue && (
                          <div className="value-box old-value value-box-hover">
                            <span className="value-label">📤 Before</span>
                            <span className="value-text">{transaction.oldValue}</span>
                          </div>
                        )}
                        {transaction.oldValue && transaction.newValue && (
                          <span className="value-arrow">→</span>
                        )}
                        {transaction.newValue && (
                          <div className="value-box new-value value-box-hover">
                            <span className="value-label">📥 After</span>
                            <span className="value-text">{transaction.newValue}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Transactions;
