// Customer/src/lib/api/types.ts
export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  status?: number;
  code?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export type ClientParams = {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path?: string;
  fullPath?: string;
  data?: any;
  contentType?: 'application/json' | 'multipart/form-data';
  processError?: boolean;
  timeoutMs?: number;
};