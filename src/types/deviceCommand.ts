export interface DeviceCommandParams {
  node: string[];
  issuer: string[];
  command: string[];
  deviceType: string[];
  cmdSendDate: number;
  destinationImei: string[];
}

export interface DeviceCommandData {
  method: string;
  params: DeviceCommandParams;
  timeout: number;
}

export interface DeviceCommand {
  id: string;
  customerId: string;
  deviceId: string;
  tenantId: string;
  createdTime: string;
  updatedTime: string;
  type: 'LEGACY';
  command: DeviceCommandData;
  issuer: string | null;
}

export interface DeviceCommandsResponse {
  data: DeviceCommand[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

export interface GetDeviceCommandsParams {
  deviceId: string;
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}