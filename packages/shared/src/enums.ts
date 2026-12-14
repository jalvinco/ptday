import { z } from 'zod';

export const UserRoleSchema = z.enum(['patient', 'therapist', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const VerificationStatusSchema = z.enum(['pending', 'verified', 'rejected']);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const BookingStatusSchema = z.enum([
  'pending',
  'accepted',
  'declined',
  'completed',
  'cancelled',
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const SessionModeSchema = z.enum(['clinic', 'home_visit']);
export type SessionMode = z.infer<typeof SessionModeSchema>;

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending: ['accepted', 'declined', 'cancelled'],
  accepted: ['completed', 'cancelled'],
  declined: [],
  completed: [],
  cancelled: [],
};

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[from].includes(to);
}

export const THERAPY_TYPES = [
  { value: '', label: 'All physical therapy' },
  { value: 'Orthopedic', label: 'Orthopedic & Joint Rehab' },
  { value: 'Sports', label: 'Sports Injury & Running' },
  { value: 'Neurological', label: 'Neurological & Mobility' },
  { value: 'Posture', label: 'Neck, Spine & Desk Posture' },
] as const;

export const DISTRICT_PRESETS = [
  { id: 'bgc', label: 'Bonifacio Global City, Taguig', lat: 14.5507, lng: 121.0504 },
  { id: 'legazpi', label: 'Legazpi Village, Makati', lat: 14.5535, lng: 121.0189 },
  { id: 'salcedo', label: 'Salcedo Village, Makati', lat: 14.5608, lng: 121.0244 },
  { id: 'ortigas', label: 'Ortigas Center, Pasig', lat: 14.5869, lng: 121.0614 },
] as const;

export const DEFAULT_RADIUS_KM = 5;
