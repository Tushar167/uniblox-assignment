/**
 * Checkout Component
 * Handles order placement with optional discount code
 * Using Redux for state management
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axiosInstance from '../api/axios';
import { selectCart, selectCartTotal, selectIsAuthenticated } from '../redux/selectors';
import { updateUserAction } from '../redux/actions';
import './Checkout.css';

const Checkout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector(selectCart);
  const cartTotal = useSelector(selectCartTotal);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  
  const [discountCode, setDiscountCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [orderData, setOrderData] = useState(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout', message: 'Please login to checkout' } });
    }
  }, [isAuthenticated, navigate]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    
    if (cart.length === 0) {
      setError('Cart is empty');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Prepare checkout data
      const checkoutData = {
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity
        })),
        discount_code: discountCode.trim()
      };

      const response = await axiosInstance.post('/checkout/', checkoutData);

      if (response.data.success) {
        setOrderData(response.data);
        setSuccess(true);
        dispatch(updateUserAction({ cart: [] }));
      } else {
        setError(response.data.message || 'Checkout failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Checkout failed. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (success && orderData) {
    return (
      <div className="checkout-container success">
        <div className="success-card">
          <h1>✓ Order Placed Successfully!</h1>
          
          <div className="order-details">
            <h2>Order #{orderData.order.order_number}</h2>
            
            <div className="order-summary">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span>${parseFloat(orderData.order.total_amount).toFixed(2)}</span>
              </div>
              
              {orderData.order.discount_amount > 0 && (
                <div className="summary-row discount">
                  <span>Discount ({orderData.order.discount_code}):</span>
                  <span>-${parseFloat(orderData.order.discount_amount).toFixed(2)}</span>
                </div>
              )}
              
              <div className="summary-row total">
                <span>Total Paid:</span>
                <span>${parseFloat(orderData.order.final_amount).toFixed(2)}</span>
              </div>
            </div>

            {orderData.generated_discount_code && (
              <div className="discount-code-generated">
                <h3>🎉 You earned a discount code!</h3>
                <p>Use this code on your next purchase:</p>
                <div className="discount-code">{orderData.generated_discount_code}</div>
                <p className="discount-note">10% off your next order</p>
              </div>
            )}

            <div className="order-items">
              <h3>Order Items</h3>
              {orderData.order.items.map((item) => (
                <div key={item.id} className="order-item">
                  <span>{item.product_title}</span>
                  <span>Qty: {item.quantity}</span>
                  <span>${parseFloat(item.subtotal).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          <button onClick={() => navigate('/')} className="btn-continue">
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="checkout-container empty">
        <h2>Your cart is empty</h2>
        <button onClick={() => navigate('/')} className="btn-continue">
          Go Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h1>Checkout</h1>

      <div className="checkout-content">
        <div className="checkout-items">
          <h2>Order Items</h2>
          {cart.map((item) => (
            <div key={item.id} className="checkout-item">
              <img src={item.image} alt={item.title} />
              <div className="item-info">
                <h3>{item.title}</h3>
                <p>Quantity: {item.quantity}</p>
                <p className="item-price">
                  ${parseFloat(item.price).toFixed(2)} x {item.quantity} = 
                  ${(parseFloat(item.price) * item.quantity).toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="checkout-summary">
          <h2>Order Summary</h2>
          
          <div className="summary-details">
            <div className="summary-row">
              <span>Subtotal:</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <div className="summary-row total">
              <span>Total:</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
          </div>

          <form onSubmit={handleCheckout} className="checkout-form">
            <div className="form-group">
              <label>Discount Code (Optional)</label>
              <input
                type="text"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value)}
                placeholder="Enter discount code"
                disabled={loading}
              />
              <small>Enter a discount code if you have one</small>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              type="submit"
              className="btn-place-order"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Place Order'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="btn-back"
              disabled={loading}
            >
              Back to Cart
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Checkout;

