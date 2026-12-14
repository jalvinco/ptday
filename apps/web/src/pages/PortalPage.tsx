import React, { useEffect, useState } from 'react';
import type { BookingDTO, BookingStatus } from '@ptday/shared';
import {
  fetchBookings,
  isSupabaseConfigured,
  supabase,
  transitionBookingStatus,
} from '../lib/supabase';

export function PortalPage() {
  const [roleView, setRoleView] = useState<'patient' | 'therapist'>('patient');
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [source, setSource] = useState<'supabase' | 'preview'>('preview');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await fetchBookings();
      setBookings(res.items);
      setSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (supabase) {
      supabase.auth.getUser().then(({ data }) => {
        setUserEmail(data.user?.email ?? null);
      });
    }
    void load();
  }, []);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    const { data, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (authErr) {
      setError(authErr.message);
      return;
    }
    setUserEmail(data.user?.email ?? null);
    await load();
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setBookings([]);
  }

  async function handleStatus(bookingId: string, nextStatus: BookingStatus) {
    setError('');
    try {
      await transitionBookingStatus(bookingId, nextStatus);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  }

  const tabClass = (active: boolean) =>
    [
      'inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors',
      active
        ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
        : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]',
    ].join(' ');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title text-[var(--ink)]">Booking portal</h1>
          <p className="mt-2 max-w-2xl text-base text-[var(--muted)]">
            Review upcoming physical therapy sessions and update booking status.
          </p>
        </div>

        <span className="font-mono-meta rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--muted)]">
          {source === 'supabase' ? 'Supabase connected' : 'Local preview data'}
        </span>
      </div>

      {isSupabaseConfigured && !userEmail && (
        <form
          onSubmit={handleSignIn}
          className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-3 sm:items-end"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="text-sm font-medium text-[var(--ink)]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-pass" className="text-sm font-medium text-[var(--ink)]">
              Password
            </label>
            <input
              id="auth-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-base text-[var(--ink)]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)]"
          >
            Sign in
          </button>
        </form>
      )}

      {userEmail && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
          <span>Signed in as {userEmail}</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] px-3 font-medium text-[var(--accent)] underline underline-offset-4"
          >
            Sign out
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-3" role="tablist" aria-label="Portal role">
        <button
          type="button"
          role="tab"
          aria-selected={roleView === 'patient'}
          className={tabClass(roleView === 'patient')}
          onClick={() => setRoleView('patient')}
        >
          Patient view
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={roleView === 'therapist'}
          className={tabClass(roleView === 'therapist')}
          onClick={() => setRoleView('therapist')}
        >
          Therapist view
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-700/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          Error: {error}
        </p>
      )}

      {loading ? (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          Loading bookings...
        </p>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <p className="text-base font-medium text-[var(--ink)]">No bookings yet.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Select a physical therapist on the Book tab to request your first session.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bookings.map((bk) => (
            <article
              key={bk.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      {bk.clinicName}
                    </h2>
                    <p className="text-sm text-[var(--muted)]">
                      {bk.therapistName} · {bk.mode === 'clinic' ? 'Clinic' : 'Home visit'}
                    </p>
                  </div>
                  <span className="font-mono-meta rounded-md bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]">
                    Status: {bk.status}
                  </span>
                </div>

                <p className="text-sm text-[var(--ink)]">{bk.chiefComplaint}</p>
                <p className="font-mono-meta text-xs text-[var(--muted)]">
                  {new Date(bk.startTime).toLocaleString()} · PHP {bk.feePhp}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 border-t border-[var(--border)] pt-3">
                {roleView === 'therapist' && bk.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStatus(bk.id, 'accepted')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)]"
                    >
                      Accept session
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatus(bk.id, 'declined')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
                    >
                      Decline
                    </button>
                  </>
                )}

                {roleView === 'therapist' && bk.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(bk.id, 'completed')}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-ink)]"
                  >
                    Mark completed
                  </button>
                )}

                {roleView === 'patient' &&
                  (bk.status === 'pending' || bk.status === 'accepted') && (
                    <button
                      type="button"
                      onClick={() => handleStatus(bk.id, 'cancelled')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
                    >
                      Cancel booking
                    </button>
                  )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
