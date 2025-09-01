import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { mockTenants } from '../../data/mockTenants';
import type { Tenant } from '../../types/tenant';

interface TenantsState {
  tenants: Tenant[];
}

const initialState: TenantsState = {
  tenants: mockTenants,
};

const tenantsSlice = createSlice({
  name: 'tenants',
  initialState,
  reducers: {
    addTenant: (state, action: PayloadAction<Tenant>) => {
      state.tenants.push(action.payload);
    },
    deleteTenant: (state, action: PayloadAction<string>) => {
      state.tenants = state.tenants.filter((tenant) => tenant.id !== action.payload);
    },
    updateTenant: (state, action: PayloadAction<Tenant>) => {
      const index = state.tenants.findIndex((tenant) => tenant.id === action.payload.id);
      if (index !== -1) {
        state.tenants[index] = action.payload;
      }
    },
    setTenants: (state, action: PayloadAction<Tenant[]>) => {
      state.tenants = action.payload;
    },
  },
});

export const { addTenant, deleteTenant, updateTenant, setTenants } = tenantsSlice.actions;
export default tenantsSlice.reducer;
