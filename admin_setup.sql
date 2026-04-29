-- =============================================================
-- ADMIN PANEL SETUP
-- Run this in your Supabase SQL Editor (supabase.com → SQL Editor)
-- =============================================================

-- ---------------------------------------------------------------
-- STEP 1: Admin-level RLS Policies
-- These allow admin users to read ALL profiles, scores, draws, winners
-- ---------------------------------------------------------------

-- Profiles: admins can view & update all
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Charities: admins can insert, update, delete
CREATE POLICY "Admins can insert charities"
  ON public.charities FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY "Admins can update charities"
  ON public.charities FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete charities"
  ON public.charities FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Draws: enable RLS + admin full access
ALTER TABLE public.draws ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage draws"
  ON public.draws FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Winners: enable RLS + admin full access
ALTER TABLE public.winners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage winners"
  ON public.winners FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- ---------------------------------------------------------------
-- STEP 2: Create the admin user
-- 
-- IMPORTANT: First register the account manually via your app's
-- /signup page (or Supabase Auth dashboard) using:
--   Email:    admin@prd.com
--   Password: adminprd
--
-- Then run the SQL below to promote that user to admin role.
-- ---------------------------------------------------------------

UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@prd.com';

-- Verify the change:
SELECT id, email, role FROM public.profiles WHERE email = 'admin@prd.com';

-- ---------------------------------------------------------------
-- STEP 3 (Optional): Seed some example charities
-- ---------------------------------------------------------------

INSERT INTO public.charities (name, description, minimum_contribution_percent)
VALUES
  ('Cancer Research UK',   'Funding life-saving cancer research across the UK.',                  10),
  ('RSPCA',               'Protecting and promoting kindness to animals.',                         10),
  ('Mind',                'Providing advice and support for mental health challenges.',            10),
  ('Age UK',              'Supporting older people to live fulfilling lives.',                     10),
  ('Comic Relief',        'Tackling poverty and social injustice through entertainment.',          10)
ON CONFLICT DO NOTHING;
