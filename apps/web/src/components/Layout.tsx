import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

export function Layout({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'inline-flex min-h-[44px] items-center px-3 text-sm font-medium transition-colors',
      isActive
        ? 'text-[var(--ink)] underline decoration-2 decoration-[var(--accent)] underline-offset-8'
        : 'text-[var(--muted)] hover:text-[var(--ink)]',
    ].join(' ');

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--accent-ink)]"
      >
        Skip to main content
      </a>

      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-lg font-semibold tracking-tight text-[var(--ink)]"
          >
            <span className="inline-grid h-7 w-7 place-items-center rounded-md bg-[var(--ink)] text-xs font-semibold text-white">
              P
            </span>
            PtDay
          </Link>

          <nav className="hidden items-center gap-2 sm:flex" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Book
            </NavLink>
            <NavLink to="/portal" className={navLinkClass}>
              Portal
            </NavLink>
            <NavLink to="/faqs" className={navLinkClass}>
              FAQs
            </NavLink>
          </nav>

          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] sm:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Mobile"
            className="flex flex-col border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2 sm:hidden"
          >
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Book
            </NavLink>
            <NavLink
              to="/portal"
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              Portal
            </NavLink>
            <NavLink
              to="/faqs"
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              FAQs
            </NavLink>
          </nav>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">PtDay · 2026</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Location-aware physical therapy booking with PRC-verified clinicians.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <Link to="/" className="min-h-[44px] inline-flex items-center text-[var(--ink)] hover:underline">
              Book session
            </Link>
            <Link to="/portal" className="min-h-[44px] inline-flex items-center text-[var(--ink)] hover:underline">
              Portal
            </Link>
            <Link to="/faqs" className="min-h-[44px] inline-flex items-center text-[var(--ink)] hover:underline">
              FAQs
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
