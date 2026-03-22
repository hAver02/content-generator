import { supabase } from '@/lib/supabase'

export async function uploadProjectLogo(
  file: File,
  userId: string
): Promise<string> {
  // Generar un nombre único
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${Date.now()}.${fileExt}`

  const { error } = await supabase.storage
    .from('project-logos')
    .upload(fileName, file)

  if (error) throw error

  const { data } = supabase.storage
    .from('project-logos')
    .getPublicUrl(fileName)

  return data.publicUrl
}

export async function uploadAvatar(
  file: File,
  userId: string
): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/avatar-${Date.now()}.${fileExt}`

  const { error } = await supabase.storage
    .from('avatars')
    .upload(fileName, file, { upsert: true })

  if (error) throw error

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(fileName)

  return data.publicUrl
}

export async function uploadPostMedia(
  file: File,
  userId: string,
  projectId: string
): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${projectId}/${Date.now()}.${fileExt}`

  const { error } = await supabase.storage
    .from('posts-media')
    .upload(fileName, file)

  if (error) throw error

  // Generate a signed URL valid for 10 years (315360000 seconds) since bucket is private
  const { data: signedData, error: signedError } = await supabase.storage
    .from('posts-media')
    .createSignedUrl(fileName, 315360000)

  if (signedError) throw signedError

  return signedData.signedUrl
}
