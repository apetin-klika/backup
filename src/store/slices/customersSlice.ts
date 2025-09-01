import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { mockCustomers } from '../../data/mockCustomers';
import type { Customer } from '../../types/customer';

interface CustomersState {
  customers: Customer[];
}

const initialState: CustomersState = {
  customers: mockCustomers,
};

const customersSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    addCustomer: (state, action: PayloadAction<Customer>) => {
      state.customers.push(action.payload);
    },
    deleteCustomer: (state, action: PayloadAction<string>) => {
      state.customers = state.customers.filter((customer) => customer.id !== action.payload);
    },
    updateCustomer: (state, action: PayloadAction<Customer>) => {
      const index = state.customers.findIndex((customer) => customer.id === action.payload.id);
      if (index !== -1) {
        state.customers[index] = action.payload;
      }
    },
    setCustomers: (state, action: PayloadAction<Customer[]>) => {
      state.customers = action.payload;
    },
  },
});

export const { addCustomer, deleteCustomer, updateCustomer, setCustomers } = customersSlice.actions;
export default customersSlice.reducer;
