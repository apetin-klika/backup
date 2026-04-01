import type { CustomerShortInfo } from '../store/api';

export interface CustomerId {
  id?: string;
}

export interface TenantId {
  id?: string;
}

export interface DashboardId {
  id?: string;
}

export interface DashboardConfig {
  filters: {
    deviceProfileId?: string;
    deviceType: string[];
  };
}

export interface Dashboard {
  assignedCustomers?: CustomerShortInfo[];
  config?: DashboardConfig;
  createdTime: number;
  updatedTime: number;
  id: string;
  description: string;
  tenantId: string;
  title: string;
}

export interface DashboardPreview {
  id: string;
  title: string;
}

export interface SaveDashboardRequest {
  assignedCustomers?: string[];
  config: DashboardConfig;
  description?: string;
  title?: string;
}
