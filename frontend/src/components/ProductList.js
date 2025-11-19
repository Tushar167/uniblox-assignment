/**
 * ProductList Component
 * Displays all products in a grid layout
 * Using Redux for state management
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import axiosInstance from '../api/axios';
import { updateUserAction } from '../redux/actions';
import { selectCart } from '../redux/selectors';
import './ProductList.css';

const ProductList = () => {
  const dispatch = useDispatch();
  const cart = useSelector(selectCart);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('');

  useEffect(() => {
    fetchProducts();
  }, [category]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const url = category ? `/products/?category=${category}` : '/products/';
      const response = await axiosInstance.get(url);
      
      if (response.data.success) {
        setProducts(response.data.products);
      }
    } catch (err) {
      setError('Failed to load products');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    
    let newCart;
    if (existingItem) {
      newCart = cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      newCart = [...cart, { ...product, quantity: 1 }];
    }
    
    dispatch(updateUserAction({ cart: newCart }));
    alert(`${product.title} added to cart!`);
  };

  if (loading) {
    return <div className="loading">Loading products...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="product-list-container">
      <h1>Our Products</h1>
      
      <div className="filter-section">
        <label>Filter by Category:</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          <option value="electronics">Electronics</option>
          <option value="jewelery">Jewelery</option>
          <option value="men's clothing">Men's Clothing</option>
          <option value="women's clothing">Women's Clothing</option>
        </select>
      </div>

      <div className="products-grid">
        {products.map((product) => (
          <div key={product.id} className="product-card">
            <Link to={`/product/${product.id}`}>
              <img src={product.image} alt={product.title} />
            </Link>
            <div className="product-info">
              <h3>{product.title.substring(0, 50)}...</h3>
              <p className="category">{product.category}</p>
              <p className="price">${parseFloat(product.price).toFixed(2)}</p>
              <p className="stock">Stock: {product.stock_quantity}</p>
              <div className="product-actions">
                <Link to={`/product/${product.id}`} className="btn-view">
                  View Details
                </Link>
                <button
                  onClick={() => handleAddToCart(product)}
                  className="btn-add-cart"
                  disabled={product.stock_quantity === 0}
                >
                  {product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductList;

