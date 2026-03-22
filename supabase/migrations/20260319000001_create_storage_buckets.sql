-- Agregar a migrations el Storage SQL solo para backup
-- Crear el bucket de logos (Público)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('project-logos', 'project-logos', true) 
ON CONFLICT (id) DO NOTHING;

-- Crear el bucket de publicaciones (Privado)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('posts-media', 'posts-media', false) 
ON CONFLICT (id) DO NOTHING;

-- Políticas de seguridad de Storage (RLS sobre storage.objects)
CREATE POLICY "Logos public access" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'project-logos');

CREATE POLICY "Logos auth insert" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'project-logos');

CREATE POLICY "Posts auth insert" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'posts-media');

CREATE POLICY "Posts auth select" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (bucket_id = 'posts-media');
