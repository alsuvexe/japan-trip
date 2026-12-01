# Project memory

## Product intent & audience

- Travel guide / trip planner app that centralizes trip information and critical travel documents.
- Designed for use during travel (mobile-first "modo viaje"), with sharing via read-only links.
- Spanish-language UI.

## Brand personality & voice

- Clean, production-quality, not cookie-cutter. Beautiful and fully featured.
- User communicates in Spanish; UI labels and category names are in Spanish.

## Visual design & UX direction

- Tailwind CSS + Lucide React icons only; no extra UI/icon packages.
- Section pattern: category filter tabs/segments with per-category counts + search bar; document cards in a responsive grid/list.
- Cards are compact on mobile: show category, title, reference number/key notes at a glance; expand on tap to reveal full notes and attachments.
- Editing via modal dialogs reusing a shared attachment editor component.
- Desktop: sidebar navigation. Mobile: bottom/sheet "Más" menu for section access.
- Read-only mode (`useReadOnly`): hide create/edit/delete controls; keep viewing and file download functional.

## Decisions, constraints & rationale

- Framework: vite-react (JSX, React hooks, Tailwind, Lucide React).
- Multi-attachment persistence reuses existing helpers: `parseAttachments`, `deleteAttachmentFile`, and Supabase storage (or equivalent app persistence). Supports multiple files per record, incremental add, individual delete without clearing others, open/download.
- New "Documentación" section registered in both desktop sidebar and mobile "Más" menu, and wired into App routing.
- Documents stored in DB alongside other trip data; persisted across sessions and visible in shared read-only links.
- Document fields: title, category, reference/locator (optional), quick notes (formatted), multiple file attachments.
- Document categories: Seguro de viaje, Visados / Entrada, Vuelos y transporte, Alojamiento, Otros.
- Search covers title, reference, notes, and attached file names.
- Existing sections include at least an itinerary ("itinerario") that already uses the same attachment system.

## Open questions & assumptions

- Exact Supabase table schema for documents not yet documented here (table was created and is ready).
- Whether other trip sections exist beyond itinerary and documentation is not fully confirmed.
- Assumed read-only mode is enforced consistently across all sections via `useReadOnly`.