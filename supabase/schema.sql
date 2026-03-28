-- Enable pgvector extension for face embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Create Users Table (extends Supabase auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  phone TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  face_embedding vector(128) -- 128-dimensional embedding from face-api.js
);

-- Create Events Table
CREATE TABLE public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Photos Table
CREATE TABLE public.photos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  drive_url TEXT NOT NULL,
  drive_file_id TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Face Matches Table
CREATE TABLE public.face_matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  photo_id UUID REFERENCES public.photos(id) ON DELETE CASCADE,
  confidence_score FLOAT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, photo_id)
);

-- Set up Row Level Security (RLS)

-- 1. Users can view and update their own profiles
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- 2. Events are viewable by authenticated users
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Events viewable by authenticated users" ON public.events FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Events creatable by authenticated users" ON public.events FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 3. Photos viewable if there is a face match, OR if the user uploaded it
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Photos viewable via face match" ON public.photos FOR SELECT USING (
  auth.role() = 'authenticated' AND (
    uploaded_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.face_matches fm 
      WHERE fm.photo_id = public.photos.id AND fm.user_id = auth.uid()
    )
  )
);
CREATE POLICY "Photos insertable by authenticated users" ON public.photos FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 4. Face matches viewable by the matched user
ALTER TABLE public.face_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Matches viewable by user" ON public.face_matches FOR SELECT USING (auth.uid() = user_id);
-- Matches can be inserted by backend service (usually bypasses RLS if using service_role key)

-- Trigger to create a public.users row when a new auth.users is created
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, phone)
  VALUES (new.id, new.email, new.phone);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- RPC for face matching
-- Returns the closest user_id if the embedding distance is below threshold
CREATE OR REPLACE FUNCTION match_face(query_embedding vector(128), match_threshold float)
RETURNS TABLE (user_id UUID, distance float)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT users.id, (users.face_embedding <-> query_embedding) AS distance
  FROM users
  WHERE users.face_embedding IS NOT NULL AND (users.face_embedding <-> query_embedding) < match_threshold
  ORDER BY distance ASC
  LIMIT 1;
END;
$$;
