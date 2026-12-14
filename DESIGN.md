# DESIGN.md — PtDay Web

## Identity & Purpose
PtDay is a location-aware physical therapy booking app connecting patients with PRC-verified physical therapists within 5 km for clinic sessions or home visits.

## Color System (Light Clinical Neutral + Cobalt Accent)
- Background (`--bg`): `#F9FAFB` (soft off-white paper)
- Surface (`--surface`): `#FFFFFF` (cards, inputs, interactive panels)
- Subtle Surface (`--surface-2`): `#F1F3F5` (filter bar well, inactive tabs)
- Primary Ink (`--ink`): `#111827` (16.7:1 on `#F9FAFB`)
- Muted Ink (`--muted`): `#4B5563` (7.0:1 on `#FFFFFF`, passes WCAG AA 4.5:1)
- Border (`--border`): `#D1D5DB` (3:1+ non-text boundary contrast on inputs/cards)
- Accent (`--accent`): `#1D4ED8` (cobalt blue, used strictly for primary CTA, active tab indicator, and focus rings; `#FFFFFF` text on `#1D4ED8` = 6.7:1)

## Typography
- Display & UI: `Plus Jakarta Sans` / `DM Sans` fallback to `system-ui, sans-serif` (or `Instrument Sans` + `IBM Plex Mono` for license numbers, distances, and timestamps)
- Scale: fluid `clamp()` headings (`h1`: `clamp(1.75rem, 2.5vw, 2.25rem)`), body `16px`, labels `14px` medium.

## Radii & Elevation
- Inputs & buttons: `8px` (`rounded-lg`)
- Cards: `12px` (`rounded-xl`) with `1px` `#D1D5DB` border, flat by default (no heavy shadows).
- Focus ring: `2px solid #1D4ED8` with `2px` offset (`:focus-visible`).

## Layout & Responsive Strategy
- Max container width: `1120px`, horizontal padding `16px` mobile / `24px` tablet / `32px` desktop.
- Filter bar: 1 column (`< 640px`), 2 columns (`640px–1023px`), 3 columns (`>= 1024px`).
- Therapist cards & booking portal cards: 1 column (`< 768px`), 2 columns (`>= 768px`).
- Every interactive target >= `44px` height on mobile and desktop.
- Explicit loading, empty, and error states for every data view.
