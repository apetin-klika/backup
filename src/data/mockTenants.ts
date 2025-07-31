import type { Tenant } from '../types/tenant';

export const mockTenants: Tenant[] = [
  {
    id: '1',
    title: 'FloodWatch Solutions Inc.',
    name: 'FloodWatch Solutions',
    email: 'contact@floodwatch.com',
    phone: '+1-555-0123',
    address: '123 Water Street',
    address2: 'Suite 400',
    city: 'New Orleans',
    state: 'Louisiana',
    zip: '70130',
    country: 'United States',
    region: 'North America',
    additionalInfo: 'Leading flood monitoring service provider for the Gulf Coast region.',
    searchText: 'floodwatch solutions inc new orleans louisiana flood monitoring',
    createdTime: { seconds: 1672531200, nanoseconds: 0 }, // Jan 1, 2023
    updatedTime: { seconds: 1704067200, nanoseconds: 0 }, // Jan 1, 2024
  },
  {
    id: '2',
    title: 'AquaGuard Technologies',
    name: 'AquaGuard Tech',
    email: 'info@aquaguard.tech',
    phone: '+1-555-0456',
    address: '456 Riverside Drive',
    address2: '',
    city: 'Miami',
    state: 'Florida',
    zip: '33101',
    country: 'United States',
    region: 'North America',
    additionalInfo: 'Smart water level monitoring systems for urban areas.',
    searchText: 'aquaguard technologies miami florida water level monitoring',
    createdTime: { seconds: 1675209600, nanoseconds: 0 }, // Feb 1, 2023
    updatedTime: { seconds: 1704153600, nanoseconds: 0 }, // Jan 2, 2024
  },
  {
    id: '3',
    title: 'European Water Dynamics',
    name: 'EWD Group',
    email: 'support@ewd-group.eu',
    phone: '+49-30-12345678',
    address: 'Unter den Linden 1',
    address2: '',
    city: 'Berlin',
    state: 'Berlin',
    zip: '10117',
    country: 'Germany',
    region: 'Europe',
    additionalInfo: 'Comprehensive flood prevention and monitoring solutions across European Union.',
    searchText: 'european water dynamics berlin germany flood prevention monitoring',
    createdTime: { seconds: 1677628800, nanoseconds: 0 }, // Mar 1, 2023
    updatedTime: { seconds: 1704240000, nanoseconds: 0 }, // Jan 3, 2024
  },
  {
    id: '4',
    title: 'Pacific Storm Solutions',
    name: 'PSS Australia',
    email: 'contact@pss.com.au',
    phone: '+61-2-9876-5432',
    address: '789 Harbour Bridge Road',
    address2: 'Level 15',
    city: 'Sydney',
    state: 'New South Wales',
    zip: '2000',
    country: 'Australia',
    region: 'Asia Pacific',
    additionalInfo: 'Storm surge and flood monitoring for coastal cities in Australia and New Zealand.',
    searchText: 'pacific storm solutions sydney australia storm surge flood monitoring',
    createdTime: { seconds: 1680307200, nanoseconds: 0 }, // Apr 1, 2023
    updatedTime: { seconds: 1704326400, nanoseconds: 0 }, // Jan 4, 2024
  },
  {
    id: '5',
    title: 'Tokyo Flood Prevention Corp',
    name: 'TFPC Japan',
    email: 'info@tfpc.jp',
    phone: '+81-3-1234-5678',
    address: '1-1-1 Shibuya',
    address2: 'Tokyo Tower Building 20F',
    city: 'Tokyo',
    state: 'Tokyo',
    zip: '150-0002',
    country: 'Japan',
    region: 'Asia Pacific',
    additionalInfo: 'Advanced AI-powered flood prediction and prevention systems for metropolitan areas.',
    searchText: 'tokyo flood prevention corp japan ai flood prediction prevention',
    createdTime: { seconds: 1682899200, nanoseconds: 0 }, // May 1, 2023
    updatedTime: { seconds: 1704412800, nanoseconds: 0 }, // Jan 5, 2024
  },
  {
    id: '6',
    title: 'Global Water Management Solutions International Corporation Ltd.',
    name: 'GWMS International',
    email: 'contact@gwms-international.com',
    phone: '+1-555-0999',
    address: '1234 Long Company Name Street',
    address2: 'Suite 5000',
    city: 'New York',
    state: 'New York',
    zip: '10001',
    country: 'United States',
    region: 'North America',
    additionalInfo: 'Testing long company names and how they handle spacing with delete buttons.',
    searchText: 'global water management solutions international corporation new york',
    createdTime: { seconds: 1685577600, nanoseconds: 0 }, // Jun 1, 2023
    updatedTime: { seconds: 1704499200, nanoseconds: 0 }, // Jan 6, 2024
  },
];
