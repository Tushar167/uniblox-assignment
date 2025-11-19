/**
 * Navbar Component
 * Using Redux for state management
 */

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectUser, selectIsAuthenticated, selectIsAdmin, selectCartCount } from '../redux/selectors';
import { updateUserAction } from '../redux/actions';
import { logoutUser } from '../utils/auth';
import './Navbar.css';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAdmin = useSelector(selectIsAdmin);
  const cartCount = useSelector(selectCartCount);

  const handleLogout = () => {
    logoutUser();
    dispatch(updateUserAction({ 
      user: null, 
      isAuthenticated: false,
      cart: []  // Clear cart on logout
    }));
    // Redirect to login page
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          🛍️ Uniblox Store
        </Link>

        <div className="nav-links">
          <Link to="/" className="nav-link">Products</Link>
          
          <Link to="/cart" className="nav-link cart-link">
            🛒 Cart
            {cartCount > 0 && (
              <span className="cart-badge">{cartCount}</span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="nav-link admin-link">
                  Admin
                </Link>
              )}
              <span className="nav-user">👤 {user?.username}</span>
              <button onClick={handleLogout} className="nav-link btn-logout">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/register" className="nav-link btn-register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

