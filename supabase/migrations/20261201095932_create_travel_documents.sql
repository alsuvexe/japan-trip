/*
# Create travel_documents table for the Documentación section

1. New Tables
- `travel_documents`: one row per travel document (insurance, visa/entry form, flight ticket, booking, other).
  - `id` (uuid, primary key)
  - `category` (text, not null): one of 'seguro', 'visado', 'vuelos', 'alojamiento', 'otros'
  - `title` (text, not null): document title, e.g. "Seguro de viaje AXA"
  - `reference` (text, nullable): policy number / booking locator / ID number
  - `notes` (text, nullable): quick notes (24h assistance phone, validity dates, reminders)
  - `attachments` (jsonb, not null, default '[]'): array of `{ url, name }` objects pointing to files in the existing `attachments` storage bucket (PDFs, images, screenshots). Multiple files per document.
  - `sort_order` (integer, not null, default 0): manual ordering within a category.
  - `created_at` (timestamptz, default now())
2. Security
- Enable RLS on `travel_documents`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` and `authenticated` (this app is single-tenant with no sign-in; document data is intentionally shared among trip members, same model as the other trip tables).
- Four separate policies (select/insert/update/delete) for `anon, authenticated` using `(true)`, matching the existing trip tables' access model.
3. Notes
- Migration is idempotent (`IF NOT EXISTS` / `DROP POLICY IF EXISTS` before create).
*/

CREATE TABLE IF NOT EXISTS travel_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'otros',
  title text NOT NULL,
  reference text,
  notes text,
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE travel_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON travel_documents TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_travel_documents" ON travel_documents;
CREATE POLICY "anon_select_travel_documents" ON travel_documents
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_travel_documents" ON travel_documents;
CREATE POLICY "anon_insert_travel_documents" ON travel_documents
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_travel_documents" ON travel_documents;
CREATE POLICY "anon_update_travel_documents" ON travel_documents
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_travel_documents" ON travel_documents;
CREATE POLICY "anon_delete_travel_documents" ON travel_documents
FOR DELETE TO anon, authenticated USING (true);
