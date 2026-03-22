-- =============================================
-- 1. TABLA: profiles
-- =============================================
-- El id es exactamente el mismo que auth.users.id
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger: crear profile automáticamente cuando se registra un usuario
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS para profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- =============================================
-- 2. TABLA: projects
-- =============================================
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS para projects
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own projects"
  ON projects FOR ALL
  USING (auth.uid() = user_id);

-- =============================================
-- 3. TABLA: social_accounts (base)
-- =============================================
CREATE TYPE social_platform AS ENUM ('instagram');
CREATE TYPE account_status AS ENUM ('connected', 'expired', 'disconnected');

CREATE TABLE social_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  platform social_platform NOT NULL,
  username TEXT NOT NULL,
  status account_status DEFAULT 'disconnected' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS para social_accounts
ALTER TABLE social_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own social accounts"
  ON social_accounts FOR ALL
  USING (
    project_id IN (
      SELECT id FROM projects WHERE user_id = auth.uid()
    )
  );

-- =============================================
-- 4. TABLA: instagram_accounts (específica)
-- =============================================
CREATE TABLE instagram_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  social_account_id UUID REFERENCES social_accounts(id) ON DELETE CASCADE NOT NULL UNIQUE,
  instagram_user_id TEXT NOT NULL,
  access_token TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS para instagram_accounts
ALTER TABLE instagram_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own instagram accounts"
  ON instagram_accounts FOR ALL
  USING (
    social_account_id IN (
      SELECT sa.id FROM social_accounts sa
      JOIN projects p ON sa.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- =============================================
-- 5. ÍNDICES
-- =============================================
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_social_accounts_project_id ON social_accounts(project_id);
CREATE INDEX idx_instagram_accounts_social_account_id ON instagram_accounts(social_account_id);
