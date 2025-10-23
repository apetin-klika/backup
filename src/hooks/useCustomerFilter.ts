import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export const useCustomerFilter = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [customerFilter, setCustomerFilter] = useState(() => {
    // Initialize from URL parameters
    return searchParams.get('customerId') || '';
  });
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState(customerFilter);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerFilter(customerFilter);
    }, 300);

    return () => clearTimeout(timer);
  }, [customerFilter]);

  // Update URL parameters when customer filter changes
  useEffect(() => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (customerFilter) {
      newSearchParams.set('customerId', customerFilter);
    } else {
      newSearchParams.delete('customerId');
    }
    setSearchParams(newSearchParams, { replace: true });
  }, [customerFilter, searchParams, setSearchParams]);

  useEffect(() => {
    const newSearchParams = new URLSearchParams(searchParams);
    if (customerFilter) {
      newSearchParams.set('customerId', customerFilter);
    } else {
      newSearchParams.delete('customerId');
    }
    setSearchParams(newSearchParams, { replace: true });
  }, [customerFilter, searchParams, setSearchParams]);

  return {
    customerFilter,
    setCustomerFilter,
    debouncedCustomerFilter,
  };
};
