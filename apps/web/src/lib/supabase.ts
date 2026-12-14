import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  BookingDTO,
  BookingStatus,
  SessionMode,
  TherapistDTO,
} from '@ptday/shared';
import { canTransitionBooking } from '@ptday/shared';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project.supabase.co')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

const PREVIEW_THERAPISTS: TherapistDTO[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    userId: '22222222-2222-4222-8222-222222222201',
    fullName: 'Elena Reyes, PTRP',
    prcLicenseNumber: 'PRC-0048192',
    verificationStatus: 'verified',
    specialties: ['Orthopedic Rehab', 'ACL Recovery'],
    clinicName: 'High Street Physio Studio',
    district: 'Bonifacio Global City, Taguig',
    lat: 14.5507,
    lng: 121.0504,
    sessionFeePhp: 1850,
    sessionDurationMin: 60,
    modes: ['clinic', 'home_visit'],
    distanceKm: 0.4,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    userId: '22222222-2222-4222-8222-222222222202',
    fullName: 'Miguel Tan, PTRP',
    prcLicenseNumber: 'PRC-0052310',
    verificationStatus: 'verified',
    specialties: ['Sports Injury', 'Running Gait'],
    clinicName: 'Legazpi Movement Lab',
    district: 'Legazpi Village, Makati',
    lat: 14.5535,
    lng: 121.0189,
    sessionFeePhp: 1650,
    sessionDurationMin: 60,
    modes: ['clinic', 'home_visit'],
    distanceKm: 3.4,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    userId: '22222222-2222-4222-8222-222222222203',
    fullName: 'Carla Mendoza, PTRP',
    prcLicenseNumber: 'PRC-0041904',
    verificationStatus: 'verified',
    specialties: ['Neurological Rehab', 'Geriatric Mobility'],
    clinicName: 'Salcedo Care Clinic',
    district: 'Salcedo Village, Makati',
    lat: 14.5608,
    lng: 121.0244,
    sessionFeePhp: 1950,
    sessionDurationMin: 60,
    modes: ['home_visit', 'clinic'],
    distanceKm: 3.0,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    userId: '22222222-2222-4222-8222-222222222204',
    fullName: 'Paolo Lim, PTRP',
    prcLicenseNumber: 'PRC-0061045',
    verificationStatus: 'verified',
    specialties: ['Neck & Desk Posture', 'TMJ Therapy'],
    clinicName: 'Ortigas Rehab Suite',
    district: 'Ortigas Center, Pasig',
    lat: 14.5869,
    lng: 121.0614,
    sessionFeePhp: 1550,
    sessionDurationMin: 50,
    modes: ['clinic'],
    distanceKm: 4.2,
  },
];

let previewBookings: BookingDTO[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    patientId: '44444444-4444-4444-8444-444444444401',
    patientName: 'Marco Santos',
    therapistId: PREVIEW_THERAPISTS[0].id,
    therapistName: PREVIEW_THERAPISTS[0].fullName,
    clinicName: PREVIEW_THERAPISTS[0].clinicName,
    district: PREVIEW_THERAPISTS[0].district,
    startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(),
    mode: 'clinic',
    chiefComplaint: 'Right knee soreness after running 10 km',
    feePhp: 1850,
    status: 'pending',
    createdAt: new Date().toISOString(),
  },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

export async function findNearbyTherapists(params: {
  lat: number;
  lng: number;
  radiusKm?: number;
  specialty?: string;
  mode?: SessionMode;
}): Promise<{ items: TherapistDTO[]; source: 'supabase' | 'preview' }> {
  const radiusKm = params.radiusKm ?? 5;

  if (supabase) {
    const { data, error } = await supabase.rpc('find_nearby_therapists', {
      p_lat: params.lat,
      p_lng: params.lng,
      p_radius_km: radiusKm,
      p_specialty: params.specialty || null,
      p_mode: params.mode || null,
    });
    if (error) throw new Error(error.message);
    const mapped: TherapistDTO[] = (data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      userId: String(row.user_id),
      fullName: String(row.full_name),
      prcLicenseNumber: String(row.prc_license_number),
      verificationStatus: row.verification_status as TherapistDTO['verificationStatus'],
      specialties: (row.specialties as string[]) ?? [],
      clinicName: String(row.clinic_name),
      district: String(row.district),
      lat: Number(row.lat),
      lng: Number(row.lng),
      sessionFeePhp: Number(row.session_fee_php),
      sessionDurationMin: Number(row.session_duration_min),
      modes: (row.modes as SessionMode[]) ?? ['clinic'],
      distanceKm: Number(row.distance_km),
    }));
    return { items: mapped, source: 'supabase' };
  }

  const filtered = PREVIEW_THERAPISTS.map((pt) => ({
    ...pt,
    distanceKm: haversineKm(params.lat, params.lng, pt.lat, pt.lng),
  }))
    .filter((pt) => pt.distanceKm <= radiusKm)
    .filter((pt) =>
      params.specialty
        ? pt.specialties.some((s) =>
            s.toLowerCase().includes(params.specialty!.toLowerCase())
          )
        : true
    )
    .filter((pt) => (params.mode ? pt.modes.includes(params.mode) : true))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

  return { items: filtered, source: 'preview' };
}

export async function createBooking(input: {
  therapist: TherapistDTO;
  startTime: string;
  endTime: string;
  mode: SessionMode;
  patientAddress?: string;
  chiefComplaint: string;
}): Promise<BookingDTO> {
  if (supabase) {
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      throw new Error('Sign in on the Portal tab before submitting a booking.');
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert({
        patient_id: user.id,
        therapist_id: input.therapist.id,
        start_time: input.startTime,
        end_time: input.endTime,
        mode: input.mode,
        patient_address: input.patientAddress ?? null,
        chief_complaint: input.chiefComplaint,
        fee_php: input.therapist.sessionFeePhp,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23P01') {
        throw new Error('This time slot is already booked for that therapist.');
      }
      throw new Error(error.message);
    }

    return {
      id: data.id,
      patientId: data.patient_id,
      patientName: user.email ?? 'Patient',
      therapistId: input.therapist.id,
      therapistName: input.therapist.fullName,
      clinicName: input.therapist.clinicName,
      district: input.therapist.district,
      startTime: data.start_time,
      endTime: data.end_time,
      mode: data.mode,
      patientAddress: data.patient_address ?? undefined,
      chiefComplaint: data.chief_complaint,
      feePhp: data.fee_php,
      status: data.status,
      createdAt: data.created_at,
    };
  }

  const startMs = new Date(input.startTime).getTime();
  const endMs = new Date(input.endTime).getTime();
  const conflict = previewBookings.some(
    (b) =>
      b.therapistId === input.therapist.id &&
      (b.status === 'pending' || b.status === 'accepted') &&
      startMs < new Date(b.endTime).getTime() &&
      endMs > new Date(b.startTime).getTime()
  );
  if (conflict) {
    throw new Error('This time slot is already booked for that therapist.');
  }

  const created: BookingDTO = {
    id: crypto.randomUUID(),
    patientId: '44444444-4444-4444-8444-444444444401',
    patientName: 'Marco Santos',
    therapistId: input.therapist.id,
    therapistName: input.therapist.fullName,
    clinicName: input.therapist.clinicName,
    district: input.therapist.district,
    startTime: input.startTime,
    endTime: input.endTime,
    mode: input.mode,
    patientAddress: input.patientAddress,
    chiefComplaint: input.chiefComplaint,
    feePhp: input.therapist.sessionFeePhp,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  previewBookings = [created, ...previewBookings];
  return created;
}

export async function fetchBookings(): Promise<{
  items: BookingDTO[];
  source: 'supabase' | 'preview';
}> {
  if (supabase) {
    const { data, error } = await supabase
      .from('bookings')
      .select(
        'id, patient_id, therapist_id, start_time, end_time, mode, patient_address, chief_complaint, fee_php, status, status_reason, created_at, therapists(full_name, clinic_name, district)'
      )
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    const items: BookingDTO[] = (data ?? []).map((row: Record<string, unknown>) => {
      const th = (row.therapists as Record<string, unknown> | null) ?? {};
      return {
        id: String(row.id),
        patientId: String(row.patient_id),
        patientName: 'Patient',
        therapistId: String(row.therapist_id),
        therapistName: String(th.full_name ?? 'Therapist'),
        clinicName: String(th.clinic_name ?? 'Clinic'),
        district: String(th.district ?? ''),
        startTime: String(row.start_time),
        endTime: String(row.end_time),
        mode: row.mode as SessionMode,
        patientAddress: row.patient_address ? String(row.patient_address) : undefined,
        chiefComplaint: String(row.chief_complaint),
        feePhp: Number(row.fee_php),
        status: row.status as BookingStatus,
        statusReason: row.status_reason ? String(row.status_reason) : undefined,
        createdAt: String(row.created_at),
      };
    });
    return { items, source: 'supabase' };
  }

  return { items: [...previewBookings], source: 'preview' };
}

export async function transitionBookingStatus(
  bookingId: string,
  nextStatus: BookingStatus
): Promise<BookingDTO> {
  if (supabase) {
    const { data, error } = await supabase.rpc('transition_booking_status', {
      p_booking_id: bookingId,
      p_next_status: nextStatus,
      p_reason: null,
    });
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      patientId: data.patient_id,
      patientName: 'Patient',
      therapistId: data.therapist_id,
      therapistName: 'Therapist',
      clinicName: 'Clinic',
      district: '',
      startTime: data.start_time,
      endTime: data.end_time,
      mode: data.mode,
      patientAddress: data.patient_address ?? undefined,
      chiefComplaint: data.chief_complaint,
      feePhp: data.fee_php,
      status: data.status,
      createdAt: data.created_at,
    };
  }

  const existing = previewBookings.find((b) => b.id === bookingId);
  if (!existing) throw new Error('Booking not found.');
  if (!canTransitionBooking(existing.status, nextStatus)) {
    throw new Error(`Cannot transition from ${existing.status} to ${nextStatus}.`);
  }
  const updated: BookingDTO = { ...existing, status: nextStatus };
  previewBookings = previewBookings.map((b) => (b.id === bookingId ? updated : b));
  return updated;
}
