/**
 * ProductDetail Component
 * Displays detailed information about a single product
 * Using Redux for state management
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axiosInstance from '../api/axios';
import { updateUserAction } from '../redux/actions';
import { selectCart } from '../redux/selectors';
import './ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector(selectCart);
  
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(`/products/${id}/`);
      
      if (response.data.success) {
        setProduct(response.data.product);
      }
    } catch (err) {
      setError('Failed to load product details');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (product) {
      const existingItem = cart.find(item => item.id === product.id);
      
      let newCart;
      if (existingItem) {
        newCart = cart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        newCart = [...cart, { ...product, quantity }];
      }
      
      dispatch(updateUserAction({ cart: newCart }));
      alert(`${quantity} x ${product.title} added to cart!`);
      navigate('/cart');
    }
  };

  if (loading) {
    return <div className="loading">Loading product...</div>;
  }

  if (error || !product) {
    return <div className="error">{error || 'Product not found'}</div>;
  }

  return (
    <div className="product-detail-container">
      <button onClick={() => navigate(-1)} className="back-button">
        ← Back to Products
      </button>

      <div className="product-detail">
        <div className="product-image">
          <img src={product.image} alt={product.title} />
        </div>

        <div className="product-details">
          <h1>{product.title}</h1>
          <p className="category">{product.category}</p>
          <p className="price">${parseFloat(product.price).toFixed(2)}</p>
          
          <div className="stock-info">
            <p>Availability: 
              <span className={product.stock_quantity > 0 ? 'in-stock' : 'out-of-stock'}>
                {product.stock_quantity > 0 ? ` In Stock (${product.stock_quantity} available)` : ' Out of Stock'}
              </span>
            </p>
          </div>

          <div className="description">
            <h3>Description</h3>
            <p>{product.description}</p>
          </div>

          <div className="quantity-selector">
            <label>Quantity:</label>
            <div className="quantity-controls">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max={product.stock_quantity}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 1;
                  setQuantity(Math.min(Math.max(1, val), product.stock_quantity));
                }}
              />
              <button
                onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                disabled={quantity >= product.stock_quantity}
              >
                +
              </button>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            className="btn-add-to-cart"
            disabled={product.stock_quantity === 0}
          >
            {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;

