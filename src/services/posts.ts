import { supabase } from '@/lib/supabase'
import type { Post, PostStatus } from '@/types/database.types'

export async function createPost(postData: Omit<Post, 'id' | 'created_at' | 'status'> & { status?: PostStatus }): Promise<Post> {
  const { data, error } = await supabase
    .from('posts')
    .insert([postData])
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Post
}

export async function getPostsForMonth(projectId: string, year: number, month: number): Promise<Post[]> {
  // We specify month as a 0-indexed month from JS (0 = Jan, 11 = Dec)
  const startDate = new Date(year, month, 1).toISOString()
  const endDate = new Date(year, month + 1, 0, 23, 59, 59).toISOString()

  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('project_id', projectId)
    .gte('scheduled_at', startDate)
    .lte('scheduled_at', endDate)

  if (error) {
    throw new Error(error.message)
  }

  return data as Post[]
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)

  if (error) {
    throw new Error(error.message)
  }
}
