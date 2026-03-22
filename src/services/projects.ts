import { supabase } from '@/lib/supabase'
import type { Project } from '@/types/database.types'

export async function getProjects(userId: string): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function createProject(
  name: string,
  userId: string,
  description?: string,
  logoUrl?: string
): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .insert({
      name,
      user_id: userId,
      description: description ?? null,
      logo_url: logoUrl ?? null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateProject(
  projectId: string,
  updates: { name?: string; description?: string; logo_url?: string }
): Promise<Project> {
  const { data, error } = await supabase
    .from('projects')
    .update(updates)
    .eq('id', projectId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)

  if (error) throw error
}
