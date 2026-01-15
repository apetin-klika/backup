import type { DashboardWithDeviceProfile } from '../../store/api/dashboardsApi';

export interface EditDashboardModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: EditDashboardPayload) => void;
  dashboard?: DashboardWithDeviceProfile | null;
  availableCustomers?: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string }>;
}

export type EditDashboardPayload = {
  id: string;
  title: string;
  description?: string;
  assignedCustomers: string[];
  deviceTypes: string[];
  deviceProfileId?: string;
};
