// Tipos de la base de datos generados manualmente basados en el esquema del Plan.
// Cuando el proyecto de Supabase esté creado, se pueden regenerar automáticamente
// con: npx supabase gen types typescript --project-id <project-id>

export type PostType = 'post' | 'story' | 'reel'
export type PostStatus = 'programado' | 'publicado' | 'fallido'
export type SocialPlatform = 'instagram'

export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  logo_url: string | null
  created_at: string
}

export interface SocialAccount {
  id: string
  project_id: string
  platform: SocialPlatform
  username: string
  access_token: string
  instagram_user_id: string | null
  token_expires_at: string | null
  created_at: string
}

export interface Post {
  id: string
  project_id: string
  social_account_id: string
  type: PostType
  file_url: string
  caption: string | null
  hashtags: string | null
  location: string | null
  scheduled_at: string
  published_at: string | null
  status: PostStatus
  instagram_post_id: string | null
  error_message: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  project_id: string
  post_id: string
  message: string
  read: boolean
  created_at: string
}

// Tipo raíz que Supabase Client espera
export interface Database {
  public: {
    Tables: {
      projects: {
        Row: Project
        Insert: Omit<Project, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<Project, 'id'>>
      }
      social_accounts: {
        Row: SocialAccount
        Insert: Omit<SocialAccount, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<SocialAccount, 'id'>>
      }
      posts: {
        Row: Post
        Insert: Omit<Post, 'id' | 'created_at' | 'status'> & { id?: string; created_at?: string; status?: PostStatus }
        Update: Partial<Omit<Post, 'id'>>
      }
      notifications: {
        Row: Notification
        Insert: Omit<Notification, 'id' | 'created_at' | 'read'> & { id?: string; created_at?: string; read?: boolean }
        Update: Partial<Omit<Notification, 'id'>>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      post_type: PostType
      post_status: PostStatus
      social_platform: SocialPlatform
    }
  }
}
