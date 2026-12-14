import React, { useEffect, useState } from 'react';
import {
  CreateBookingInputSchema,
  DISTRICT_PRESETS,
  THERAPY_TYPES,
  type SessionMode,
  type TherapistDTO,
} from '@ptday/shared';
import { createBooking, findNearbyTherapists, supabase } from '../lib/supabase';

function getTomorrowDate(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildIsoRange(
  dateStr: string,
  timeStr: string,
  durationMin: number
): { start: string; end: string } | null {
  if (!dateStr || !timeStr) return null;
  const start = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + durationMin * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function BookPage() {
  const [preferredDate, setPreferredDate] = useState<string>(getTomorrowDate);
  const [preferredTime, setPreferredTime] = useState<string>('09:00');
  const [specialty, setSpecialty] = useState<string>('');
  const [sessionMode, setSessionMode] = useState<'all' | SessionMode>('all');
  const [districtId, setDistrictId] = useState<string>('bgc');
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  const [therapists, setTherapists] = useState<TherapistDTO[]>([]);
  const [dataSource, setDataSource] = useState<'supabase' | 'preview'>('preview');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [activePtId, setActivePtId] = useState<string | null>(null);
  const [bookingMode, setBookingMode] = useState<SessionMode>('clinic');
  const [chiefComplaint, setChiefComplaint] = useState<string>('');
  const [patientAddress, setPatientAddress] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<string>('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setSignedInEmail(data.user.email);
    });
  }, []);

  const activeDistrict =
    DISTRICT_PRESETS.find((d) => d.id === districtId) ?? DISTRICT_PRESETS[0];
  const searchLat = gpsCoords ? gpsCoords.lat : activeDistrict.lat;
  const searchLng = gpsCoords ? gpsCoords.lng : activeDistrict.lng;
  const searchLabel = gpsCoords ? gpsCoords.label : activeDistrict.label;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    findNearbyTherapists({
      lat: searchLat,
      lng: searchLng,
      radiusKm: 5,
      specialty: specialty || undefined,
      mode: sessionMode === 'all' ? undefined : sessionMode,
    })
      .then((res) => {
        if (!active) return;
        setTherapists(res.items);
        setDataSource(res.source);
      })
      .catch((err: Error) => {
        if (!active) return;
        setLoadError(err.message || 'Unable to load nearby therapists.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchLat, searchLng, specialty, sessionMode]);

  function handleUseGps() {
    if (!navigator.geolocation) {
      setLoadError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Current GPS location',
        });
      },
      () => {
        setLoadError('Location permission denied. Pick a district from the list.');
      },
      { timeout: 6000 }
    );
  }

  async function handleConfirmBooking(pt: TherapistDTO, e: React.FormEvent) {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    const range = buildIsoRange(preferredDate, preferredTime, pt.sessionDurationMin);
    if (!range) {
      setSubmitError('Select a valid preferred date and time.');
      return;
    }

    const parsed = CreateBookingInputSchema.safeParse({
      therapistId: pt.id,
      startTime: range.start,
      endTime: range.end,
      mode: bookingMode,
      patientAddress: bookingMode === 'home_visit' ? patientAddress.trim() : undefined,
      chiefComplaint: chiefComplaint.trim(),
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setSubmitError(firstIssue?.message ?? 'Check the booking fields and try again.');
      return;
    }

    setSubmitting(true);
    try {
      await createBooking({
        therapist: pt,
        startTime: range.start,
        endTime: range.end,
        mode: bookingMode,
        patientAddress: bookingMode === 'home_visit' ? patientAddress.trim() : undefined,
        chiefComplaint: chiefComplaint.trim(),
      });
      setSubmitSuccess(
        `Booking requested with ${pt.fullName} for ${preferredDate} at ${preferredTime}.`
      );
      setChiefComplaint('');
      setActivePtId(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Booking request failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass =
    'min-h-[44px] w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]';

  return (
    <div className="space-y-8">
      <section aria-labelledby="book-heading" className="space-y-6">
        <div>
          <h1 id="book-heading" className="page-title text-[var(--ink)]">
            Book a physical therapy session
          </h1>
          <p className="mt-2 max-w-2xl text-base text-[var(--muted)]">
            Choose your preferred date, time, therapy type, and session mode to view PRC-verified
            physical therapists within 5 km.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bk-date" className="text-sm font-medium text-[var(--ink)]">
                Preferred date
              </label>
              <input
                id="bk-date"
                type="date"
                className={fieldClass}
                value={preferredDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bk-time" className="text-sm font-medium text-[var(--ink)]">
                Preferred time
              </label>
              <input
                id="bk-time"
                type="time"
                className={fieldClass}
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bk-type" className="text-sm font-medium text-[var(--ink)]">
                Type of therapy
              </label>
              <select
                id="bk-type"
                className={fieldClass}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              >
                {THERAPY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bk-session" className="text-sm font-medium text-[var(--ink)]">
                Session
              </label>
              <select
                id="bk-session"
                className={fieldClass}
                value={sessionMode}
                onChange={(e) => setSessionMode(e.target.value as 'all' | SessionMode)}
              >
                <option value="all">Clinic or home visit</option>
                <option value="clinic">Clinic session</option>
                <option value="home_visit">Home visit</option>
              </select>
            </div>

            {!signedInEmail ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="bk-loc" className="text-sm font-medium text-[var(--ink)]">
                    Location
                  </label>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="text-xs font-medium text-[var(--accent)] underline underline-offset-4"
                  >
                    Use GPS
                  </button>
                </div>
                <select
                  id="bk-loc"
                  className={fieldClass}
                  value={districtId}
                  onChange={(e) => {
                    setGpsCoords(null);
                    setDistrictId(e.target.value);
                  }}
                >
                  {DISTRICT_PRESETS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[var(--ink)]">Signed-in account</span>
                <div className="flex min-h-[44px] items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]">
                  {signedInEmail}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="results-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="results-heading" className="text-lg font-semibold text-[var(--ink)]">
            Available therapists within 5 km of {searchLabel}
          </h2>
          <span className="font-mono-meta rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--muted)]">
            {dataSource === 'supabase' ? 'Supabase connected' : 'Local preview data'}
          </span>
        </div>

        {submitSuccess && (
          <p
            role="status"
            className="rounded-lg border border-emerald-700/30 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950"
          >
            Confirmed: {submitSuccess}
          </p>
        )}

        {loadError && (
          <p
            role="alert"
            className="rounded-lg border border-red-700/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            Error: {loadError}
          </p>
        )}

        {loading ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
            Searching verified physical therapists within 5 km...
          </p>
        ) : therapists.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <p className="text-base font-medium text-[var(--ink)]">
              No therapists match those filters within 5 km.
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Try clearing the therapy specialty or switching session mode to Clinic or home visit.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {therapists.map((pt) => {
              const isExpanded = activePtId === pt.id;
              return (
                <article
                  key={pt.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-[var(--ink)]">
                          {pt.fullName}
                        </h3>
                        <p className="mt-0.5 text-sm text-[var(--muted)]">
                          {pt.clinicName} · {pt.district}
                        </p>
                      </div>
                      <span className="font-mono-meta shrink-0 rounded-md bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]">
                        {pt.distanceKm !== undefined ? `${pt.distanceKm} km` : 'Verified'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-[var(--ink)]">{pt.specialties.join(' · ')}</span>
                      <span className="font-mono-meta text-xs text-[var(--muted)]">
                        {pt.prcLicenseNumber}
                      </span>
                    </div>
                  </div>

                  {!isExpanded ? (
                    <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-3">
                      <span className="text-sm font-medium text-[var(--ink)]">
                        PHP {pt.sessionFeePhp} / {pt.sessionDurationMin} min
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePtId(pt.id);
                          setBookingMode(
                            sessionMode !== 'all' && pt.modes.includes(sessionMode)
                              ? sessionMode
                              : (pt.modes[0] ?? 'clinic')
                          );
                          setSubmitError('');
                          setSubmitSuccess('');
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)] hover:opacity-95"
                      >
                        Book session
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => handleConfirmBooking(pt, e)}
                      className="space-y-3 border-t border-[var(--border)] pt-4"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor={`mode-${pt.id}`}
                            className="text-sm font-medium text-[var(--ink)]"
                          >
                            Session mode
                          </label>
                          <select
                            id={`mode-${pt.id}`}
                            className={fieldClass}
                            value={bookingMode}
                            onChange={(e) => setBookingMode(e.target.value as SessionMode)}
                          >
                            {pt.modes.map((m) => (
                              <option key={m} value={m}>
                                {m === 'clinic' ? 'Clinic session' : 'Home visit'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor={`reason-${pt.id}`}
                            className="text-sm font-medium text-[var(--ink)]"
                          >
                            Reason for visit
                          </label>
                          <input
                            id={`reason-${pt.id}`}
                            type="text"
                            className={fieldClass}
                            value={chiefComplaint}
                            onChange={(e) => setChiefComplaint(e.target.value)}
                            placeholder="Right knee pain"
                          />
                        </div>
                      </div>

                      {bookingMode === 'home_visit' && (
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor={`addr-${pt.id}`}
                            className="text-sm font-medium text-[var(--ink)]"
                          >
                            Street and district
                          </label>
                          <input
                            id={`addr-${pt.id}`}
                            type="text"
                            className={fieldClass}
                            value={patientAddress}
                            onChange={(e) => setPatientAddress(e.target.value)}
                            placeholder="9th Avenue, BGC"
                          />
                        </div>
                      )}

                      {submitError && (
                        <p role="alert" className="text-sm font-medium text-red-800">
                          Error: {submitError}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)] disabled:opacity-60"
                        >
                          {submitting
                            ? 'Submitting...'
                            : `Confirm ${preferredDate} at ${preferredTime}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivePtId(null)}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
