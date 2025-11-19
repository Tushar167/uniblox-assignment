// Load initial state from localStorage
const loadFromLocalStorage = () => {
  try {
    const user = localStorage.getItem('user');
    const cart = localStorage.getItem('cart');
    const accessToken = localStorage.getItem('accessToken');
    
    return {
      user: user ? JSON.parse(user) : null,
      cart: cart ? JSON.parse(cart) : [],
      isAuthenticated: !!(user && accessToken),
      loading: false,
    };
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    return {
      user: null,
      cart: [],
      isAuthenticated: false,
      loading: false,
    };
  }
};

const initialState = loadFromLocalStorage();

// Sync state to localStorage
const syncToLocalStorage = (state) => {
  try {
    if (state.user) {
      localStorage.setItem('user', JSON.stringify(state.user));
    } else {
      localStorage.removeItem('user');
    }
    
    if (state.cart) {
      localStorage.setItem('cart', JSON.stringify(state.cart));
    }
    
    if (!state.isAuthenticated) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  } catch (error) {
    console.error('Error syncing to localStorage:', error);
  }
};

export const commonReducer = (state = initialState, { type, payload }) => {
  switch (type) {
    case 'UPDATE_REDUX': {
      const newState = {
        ...state,
        ...payload
      };
      // Sync to localStorage
      syncToLocalStorage(newState);
      return newState;
    }
    default:
      return state;
  }
}

