/**
 * Cart Component
 * Displays shopping cart items and allows quantity updates
 * Using Redux for state management
 */

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { selectCart, selectCartTotal, selectIsAuthenticated } from '../redux/selectors';
import { updateUserAction } from '../redux/actions';
import './Cart.css';

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector(selectCart);
  const cartTotal = useSelector(selectCartTotal);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const handleRemoveFromCart = (productId) => {
    const newCart = cart.filter(item => item.id !== productId);
    dispatch(updateUserAction({ cart: newCart }));
  };

  const handleUpdateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    
    const newCart = cart.map(item =>
      item.id === productId ? { ...item, quantity } : item
    );
    dispatch(updateUserAction({ cart: newCart }));
  };

  const handleClearCart = () => {
    dispatch(updateUserAction({ cart: [] }));
  };

  if (cart.length === 0) {
    return (
      <div className="cart-container empty-cart">
        <h2>Your Cart is Empty</h2>
        <p>Add some products to get started!</p>
        <Link to="/" className="btn-continue-shopping">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-container">
      <h1>Shopping Cart</h1>

      <div className="cart-content">
        <div className="cart-items">
          {cart.map((item) => (
            <div key={item.id} className="cart-item">
              <img src={item.image} alt={item.title} />
              
              <div className="item-details">
                <h3>{item.title}</h3>
                <p className="item-category">{item.category}</p>
                <p className="item-price">${parseFloat(item.price).toFixed(2)} each</p>
              </div>

              <div className="item-quantity">
                <button
                  onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                  disabled={item.quantity <= 1}
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    handleUpdateQuantity(item.id, Math.max(1, val));
                  }}
                />
                <button onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}>
                  +
                </button>
              </div>

              <div className="item-subtotal">
                <p>${(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
              </div>

              <button
                className="btn-remove"
                onClick={() => handleRemoveFromCart(item.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <h2>Order Summary</h2>
          
          <div className="summary-row">
            <span>Items:</span>
            <span>{cart.length}</span>
          </div>
          
          <div className="summary-row">
            <span>Total Quantity:</span>
            <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
          </div>
          
          <div className="summary-row total">
            <span>Total:</span>
            <span>${cartTotal.toFixed(2)}</span>
          </div>

          {isAuthenticated ? (
            <button
              className="btn-checkout"
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
            </button>
          ) : (
            <div className="auth-prompt">
              <p>Please login to checkout</p>
              <button
                className="btn-checkout"
                onClick={() => navigate('/login', { state: { from: '/checkout', message: 'Please login to checkout' } })}
              >
                Login to Checkout
              </button>
            </div>
          )}

          <button
            className="btn-clear"
            onClick={() => {
              if (window.confirm('Clear all items from cart?')) {
                handleClearCart();
              }
            }}
          >
            Clear Cart
          </button>

          <Link to="/" className="btn-continue">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;

