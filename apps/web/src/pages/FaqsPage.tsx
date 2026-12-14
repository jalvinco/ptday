import React from 'react';

const FAQS = [
  {
    question: 'How are physical therapists verified?',
    answer:
      'Every therapist submits their PRC license number and license document to Supabase Storage. Only therapists marked verified appear in the 5 km PostGIS search.',
  },
  {
    question: 'How does 5 km location matching work?',
    answer:
      'PostgreSQL with PostGIS runs ST_DWithin on each therapist’s GEOGRAPHY(Point, 4326) coordinate so only verified clinicians inside your chosen radius are returned.',
  },
  {
    question: 'Can two patients book the same therapist at the same time?',
    answer:
      'No. The bookings table enforces an EXCLUDE USING gist constraint on (therapist_id, tstzrange(start_time, end_time)) for pending and accepted bookings.',
  },
  {
    question: 'What happens after I request a booking?',
    answer:
      'Your booking starts as pending. The therapist can accept or decline it in the Portal, and mark it completed once the session finishes.',
  },
];

export function FaqsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-title text-[var(--ink)]">How booking and verification work</h1>
        <p className="mt-2 max-w-2xl text-base text-[var(--muted)]">
          Details on PRC license checks, 5 km geospatial search, and double-booking protection.
        </p>
      </div>

      <dl className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        {FAQS.map((item) => (
          <div key={item.question} className="p-5 sm:p-6">
            <dt className="text-base font-semibold text-[var(--ink)]">{item.question}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
