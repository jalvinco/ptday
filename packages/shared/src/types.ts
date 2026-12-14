import type {
  BookingStatus,
  SessionMode,
  UserRole,
  VerificationStatus,
} from './enums.js';

export interface ProfileDTO {
  id: string;
  role: UserRole;
  fullName: string;
  defaultDistrict?: string;
  defaultLat?: number;
  defaultLng?: number;
}

export interface TherapistDTO {
  id: string;
  userId: string;
  fullName: string;
  prcLicenseNumber: string;
  verificationStatus: VerificationStatus;
  specialties: string[];
  clinicName: string;
  district: string;
  lat: number;
  lng: number;
  sessionFeePhp: number;
  sessionDurationMin: number;
  modes: SessionMode[];
  distanceKm?: number;
}

export interface BookingDTO {
  id: string;
  patientId: string;
  patientName: string;
  therapistId: string;
  therapistName: string;
  clinicName: string;
  district: string;
  startTime: string;
  endTime: string;
  mode: SessionMode;
  patientAddress?: string;
  chiefComplaint: string;
  feePhp: number;
  status: BookingStatus;
  statusReason?: string;
  createdAt: string;
}
