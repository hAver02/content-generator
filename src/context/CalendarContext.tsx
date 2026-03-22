import React, { createContext, useContext, useState, useEffect } from 'react'
import { getPostsForMonth } from '@/services/posts'
import { useProject } from './ProjectContext'
import type { Post } from '@/types/database.types'

interface CalendarFilters {
  post: boolean
  story: boolean
  reel: boolean
}

interface CalendarContextType {
  currentDate: Date
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>
  posts: Post[]
  loadPosts: () => Promise<void>
  filters: CalendarFilters
  toggleFilter: (type: keyof CalendarFilters) => void
}

const CalendarContext = createContext<CalendarContextType | undefined>(undefined)

export function CalendarProvider({ children }: { children: React.ReactNode }) {
  const { activeProject } = useProject()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [posts, setPosts] = useState<Post[]>([])
  const [filters, setFilters] = useState<CalendarFilters>({ post: true, story: true, reel: true })

  const loadPosts = async () => {
    if (!activeProject) {
      setPosts([])
      return
    }
    try {
      const data = await getPostsForMonth(activeProject.id, currentDate.getFullYear(), currentDate.getMonth())
      setPosts(data)
    } catch (err) {
      console.error('Error fetching posts for calendar', err)
    }
  }

  useEffect(() => {
    loadPosts()
  }, [currentDate, activeProject])

  const toggleFilter = (type: keyof CalendarFilters) => {
    setFilters(prev => ({ ...prev, [type]: !prev[type] }))
  }

  return (
    <CalendarContext.Provider value={{ currentDate, setCurrentDate, posts, loadPosts, filters, toggleFilter }}>
      {children}
    </CalendarContext.Provider>
  )
}

export function useCalendar() {
  const context = useContext(CalendarContext)
  if (!context) throw new Error('useCalendar must be used within a CalendarProvider')
  return context
}
