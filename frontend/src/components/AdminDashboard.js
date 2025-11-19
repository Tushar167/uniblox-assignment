/**
 * Admin Dashboard Component
 * Displays statistics and admin controls
 * Using Redux for state management
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axiosInstance from '../api/axios';
import { selectIsAdmin } from '../redux/selectors';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const isAdmin = useSelector(selectIsAdmin);
  
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      navigate('/');
      return;
    }
    
    fetchStatistics();
  }, [isAdmin, navigate]);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/admin/statistics/');
      
      if (response.data.success) {
        setStatistics(response.data.statistics);
      }
    } catch (err) {
      setError('Failed to load statistics. Make sure you are logged in as admin.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading statistics...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!statistics) {
    return null;
  }

  return (
    <div className="admin-dashboard">
      <h1>Admin Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Orders</h3>
          <p className="stat-value">{statistics.total_orders}</p>
        </div>

        <div className="stat-card">
          <h3>Total Items Sold</h3>
          <p className="stat-value">{statistics.total_items_purchased}</p>
        </div>

        <div className="stat-card">
          <h3>Total Revenue</h3>
          <p className="stat-value">${parseFloat(statistics.total_purchase_amount).toFixed(2)}</p>
        </div>

        <div className="stat-card">
          <h3>Total Discounts Given</h3>
          <p className="stat-value">${parseFloat(statistics.total_discount_amount).toFixed(2)}</p>
        </div>
      </div>

      <div className="discount-codes-section">
        <h2>Discount Codes</h2>
        
        {statistics.discount_codes.length === 0 ? (
          <p>No discount codes generated yet.</p>
        ) : (
          <div className="discount-codes-table">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount %</th>
                  <th>Generated for Order</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Used At</th>
                </tr>
              </thead>
              <tbody>
                {statistics.discount_codes.map((code) => (
                  <tr key={code.id}>
                    <td className="code-cell">{code.code}</td>
                    <td>{code.discount_percentage}%</td>
                    <td>Order #{code.generated_for_order}</td>
                    <td>
                      <span className={`status-badge ${code.is_used ? 'used' : 'available'}`}>
                        {code.is_used ? 'Used' : 'Available'}
                      </span>
                    </td>
                    <td>{new Date(code.created_at).toLocaleDateString()}</td>
                    <td>
                      {code.used_at 
                        ? new Date(code.used_at).toLocaleDateString() 
                        : '-'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <button onClick={fetchStatistics} className="btn-refresh">
        Refresh Statistics
      </button>
    </div>
  );
};

export default AdminDashboard;

