/**
 * Redux Selectors
 * Helper functions to extract data from state
 */

// User selectors
export const selectUser = (state) => state.common.user;
export const selectIsAuthenticated = (state) => state.common.isAuthenticated || false;
export const selectIsAdmin = (state) => state.common.user?.is_staff || false;

// Cart selectors
export const selectCart = (state) => state.common.cart || [];

export const selectCartCount = (state) => {
  const cart = state.common.cart || [];
  return cart.reduce((count, item) => count + item.quantity, 0);
};

export const selectCartTotal = (state) => {
  const cart = state.common.cart || [];
  return cart.reduce((total, item) => {
    return total + parseFloat(item.price) * item.quantity;
  }, 0);
};

// Loading selector
export const selectLoading = (state) => state.common.loading;

