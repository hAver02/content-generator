import { createContext, useContext, useEffect, useState } from 'react'
import { getProjects } from '@/services/projects'
import { useAuth } from '@/context/AuthContext'
import type { Project } from '@/types/database.types'

interface ProjectContextType {
  projects: Project[]
  activeProject: Project | null
  isLoadingProjects: boolean
  setActiveProject: (project: Project) => void
  refreshProjects: () => Promise<void>
}

const ProjectContext = createContext<ProjectContextType>({
  projects: [],
  activeProject: null,
  isLoadingProjects: true,
  setActiveProject: () => {},
  refreshProjects: async () => {},
})

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProject, setActiveProjectState] = useState<Project | null>(null)
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)

  const loadProjects = async () => {
    if (!user) {
      setProjects([])
      setActiveProjectState(null)
      setIsLoadingProjects(false)
      return
    }

    try {
      setIsLoadingProjects(true)
      const data = await getProjects(user.id)
      setProjects(data as any)
      
      if (data.length > 0) {
        // Encontrar Proyecto guardado en local (si existe)
        const savedProjectId = localStorage.getItem('smartflow_active_project')
        const found = data.find((p: any) => p.id === savedProjectId)
        
        if (found) {
          setActiveProjectState(found as any)
        } else {
          // Default al más reciente si no hay nada guardado o lo borraron
          setActiveProjectState(data[0] as any)
          localStorage.setItem('smartflow_active_project', data[0].id)
        }
      } else {
        setActiveProjectState(null)
        localStorage.removeItem('smartflow_active_project')
      }
    } catch (error) {
      console.error('Error cargando los proyectos:', error)
    } finally {
      setIsLoadingProjects(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [user])

  const setActiveProject = (project: Project) => {
    setActiveProjectState(project)
    localStorage.setItem('smartflow_active_project', project.id)
  }

  return (
    <ProjectContext.Provider value={{
      projects,
      activeProject,
      isLoadingProjects,
      setActiveProject,
      refreshProjects: loadProjects
    }}>
      {children}
    </ProjectContext.Provider>
  )
}

export const useProject = () => useContext(ProjectContext)
