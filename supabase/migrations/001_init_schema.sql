-- PtDay Supabase Schema (PostgreSQL + PostGIS)
-- Apply via Supabase SQL Editor or `supabase db push`

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('patient', 'therapist', 'admin');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
CREATE TYPE booking_status AS ENUM ('pending', 'accepted', 'declined', 'completed', 'cancelled');
CREATE TYPE session_mode AS ENUM ('clinic', 'home_visit');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'patient',
  full_name TEXT NOT NULL,
  default_district TEXT,
  default_lat DOUBLE PRECISION,
  default_lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE therapists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  prc_license_number TEXT NOT NULL UNIQUE,
  license_doc_path TEXT NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  specialties TEXT[] NOT NULL DEFAULT '{}',
  clinic_name TEXT NOT NULL,
  district TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  session_fee_php INTEGER NOT NULL CHECK (session_fee_php > 0),
  session_duration_min INTEGER NOT NULL DEFAULT 60,
  modes session_mode[] NOT NULL DEFAULT '{clinic}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_therapists_location ON therapists USING GIST (location);
CREATE INDEX idx_therapists_verified ON therapists (verification_status) WHERE verification_status = 'verified';

CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  therapist_id UUID NOT NULL REFERENCES therapists(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  mode session_mode NOT NULL,
  patient_address TEXT,
  chief_complaint TEXT NOT NULL,
  fee_php INTEGER NOT NULL CHECK (fee_php > 0),
  status booking_status NOT NULL DEFAULT 'pending',
  status_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  CONSTRAINT no_overlapping_active_bookings
    EXCLUDE USING gist (
      therapist_id WITH =,
      tstzrange(start_time, end_time) WITH &&
    )
    WHERE (status IN ('pending', 'accepted'))
);

CREATE INDEX idx_bookings_patient ON bookings (patient_id, start_time DESC);
CREATE INDEX idx_bookings_therapist ON bookings (therapist_id, start_time DESC);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE therapists ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Public reads verified therapists"
  ON therapists FOR SELECT
  USING (verification_status = 'verified' OR auth.uid() = user_id);

CREATE POLICY "Therapist updates own profile"
  ON therapists FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Patients and assigned therapists read bookings"
  ON bookings FOR SELECT
  USING (
    auth.uid() = patient_id
    OR EXISTS (
      SELECT 1 FROM therapists t
      WHERE t.id = bookings.therapist_id AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Patients insert own bookings"
  ON bookings FOR INSERT
  WITH CHECK (
    auth.uid() = patient_id
    AND EXISTS (
      SELECT 1 FROM therapists t
      WHERE t.id = bookings.therapist_id AND t.verification_status = 'verified'
    )
  );

-- 5km Geospatial Search RPC
CREATE OR REPLACE FUNCTION find_nearby_therapists(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_km DOUBLE PRECISION DEFAULT 5,
  p_specialty TEXT DEFAULT NULL,
  p_mode session_mode DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  full_name TEXT,
  prc_license_number TEXT,
  verification_status verification_status,
  specialties TEXT[],
  clinic_name TEXT,
  district TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  session_fee_php INTEGER,
  session_duration_min INTEGER,
  modes session_mode[],
  distance_km DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    t.id,
    t.user_id,
    t.full_name,
    t.prc_license_number,
    t.verification_status,
    t.specialties,
    t.clinic_name,
    t.district,
    ST_Y(t.location::geometry) AS lat,
    ST_X(t.location::geometry) AS lng,
    t.session_fee_php,
    t.session_duration_min,
    t.modes,
    ROUND((ST_Distance(t.location, ST_MakePoint(p_lng, p_lat)::geography) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM therapists t
  WHERE t.verification_status = 'verified'
    AND ST_DWithin(t.location, ST_MakePoint(p_lng, p_lat)::geography, p_radius_km * 1000.0)
    AND (p_specialty IS NULL OR p_specialty = '' OR EXISTS (
      SELECT 1 FROM unnest(t.specialties) s WHERE s ILIKE '%' || p_specialty || '%'
    ))
    AND (p_mode IS NULL OR p_mode = ANY(t.modes))
  ORDER BY distance_km ASC;
$$;

-- Strict Booking State Machine RPC
CREATE OR REPLACE FUNCTION transition_booking_status(
  p_booking_id UUID,
  p_next_status booking_status,
  p_reason TEXT DEFAULT NULL
)
RETURNS bookings
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking bookings;
  v_is_patient BOOLEAN;
  v_is_therapist BOOLEAN;
BEGIN
  SELECT * INTO v_booking FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  v_is_patient := (v_booking.patient_id = auth.uid());
  SELECT EXISTS (
    SELECT 1 FROM therapists t WHERE t.id = v_booking.therapist_id AND t.user_id = auth.uid()
  ) INTO v_is_therapist;

  IF NOT v_is_patient AND NOT v_is_therapist THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF v_booking.status = 'pending' AND p_next_status NOT IN ('accepted', 'declined', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid transition from pending to %', p_next_status;
  ELSIF v_booking.status = 'accepted' AND p_next_status NOT IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid transition from accepted to %', p_next_status;
  ELSIF v_booking.status IN ('declined', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'Booking in terminal state %', v_booking.status;
  END IF;

  IF v_is_patient AND NOT v_is_therapist AND p_next_status <> 'cancelled' THEN
    RAISE EXCEPTION 'Patients can only cancel a booking';
  END IF;

  UPDATE bookings
  SET status = p_next_status,
      status_reason = COALESCE(p_reason, status_reason),
      updated_at = now()
  WHERE id = p_booking_id
  RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$$;
