/**
 * Authentication Utilities
 * Helper functions for login, register, logout
 */

import axiosInstance from '../api/axios';

export const loginUser = async (email, password) => {
  try {
    const response = await axiosInstance.post('/auth/login/', {
      email,
      password,
    });

    if (response.data.success) {
      const { user, tokens } = response.data;
      
      // Save to localStorage
      localStorage.setItem('accessToken', tokens.access);
      localStorage.setItem('refreshToken', tokens.refresh);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user };
    }
    
    return { success: false, message: response.data.message };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Login failed',
    };
  }
};

export const registerUser = async (userData) => {
  try {
    const response = await axiosInstance.post('/auth/register/', userData);

    if (response.data.success) {
      const { user, tokens } = response.data;
      
      // Save to localStorage
      localStorage.setItem('accessToken', tokens.access);
      localStorage.setItem('refreshToken', tokens.refresh);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user };
    }
    
    return { success: false, errors: response.data.errors };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || 'Registration failed',
      errors: error.response?.data?.errors || {},
    };
  }
};

export const logoutUser = () => {
  // Clear localStorage
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

