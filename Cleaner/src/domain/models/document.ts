// src/domain/models/document.ts
export type DocumentField =
  | 'driver_license_front'
  | 'driver_license_back'
  | 'valid_id_front'
  | 'valid_id_back'
  | 'insurance'
  | 'police_check'
  | 'vulnurability';

export type DocumentStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface OnboardingStatus {
  can_access_app: 0 | 1 | boolean;
  training_status?: 0 | 1 | boolean;
  onboarding_status?: {
    status?: 'pending' | 'pending_approval' | 'approved' | 'rejected';
    needs_update?: 0 | 1 | boolean;
    bio_data?: 0 | 1 | boolean;
    document_upload?: 0 | 1 | boolean;
    required_bio_fields?: string[];
    required_document_fields?: string[];
    message?: string;
    comment?: string;
    rejected_by?: string;
    rejected_at?: string;
  };
  profile_data?: Record<string, unknown>;
  document_data?: Record<string, unknown>;
}