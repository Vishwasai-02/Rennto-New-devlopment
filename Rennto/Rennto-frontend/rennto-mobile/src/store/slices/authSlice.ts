import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  isAuthenticated: boolean;
  userRole: 'tenant' | 'owner' | null;
}

const initialState: AuthState = {
  isAuthenticated: false,
  userRole: null,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUserRole: (state, action: PayloadAction<'tenant' | 'owner' | null>) => {
      state.userRole = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.userRole = null;
    },
  },
});

export const { setUserRole, logout } = authSlice.actions;
export default authSlice.reducer;
