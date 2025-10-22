"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useMemo } from "react"
import { useAuth } from "./auth-context"

interface Course {
  id: string
  title: string
  description: string
  instructor: string
  credits: number
  duration: string
  students: number
  rating: number
  difficulty: string
  category: string
}

interface EnrolledCourse extends Course {
  progress: number
  nextDeadline: string
  totalLessons: number
  completedLessons: number
}

interface InstructorCourse {
  id: string
  title: string
  description: string
  credits: number
  students: number
  status: string
  duration: string
  createdAt: string
}

interface EnrollmentContextType {
  enrolledCourses: EnrolledCourse[]
  availableCourses: Course[]
  enrollInCourses: (courseIds: string[]) => Promise<void>
  isEnrolled: (courseId: string) => boolean
  unenrollFromCourse: (courseId: string) => Promise<void>
  addNewCourse: (course: Course) => Promise<void>
  instructorCourses: Record<string, InstructorCourse[]>
  addInstructorCourse: (instructorId: string, course: InstructorCourse) => Promise<InstructorCourse>
  deleteInstructorCourse: (instructorId: string, courseId: string) => Promise<boolean>
  updateInstructorCourse: (instructorId: string, courseId: string, updates: Partial<InstructorCourse>) => Promise<InstructorCourse>
  refreshEnrolledCourses: () => Promise<void>
}

const EnrollmentContext = createContext<EnrollmentContextType | undefined>(undefined)

export function EnrollmentProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [instructorCourses, setInstructorCourses] = useState<Record<string, InstructorCourse[]>>({})
  const { user } = useAuth()

  const normalize = (s?: string) => s?.trim().toLowerCase() ?? ""

  // Fetch instructor courses
  useEffect(() => {
    async function fetchInstructorCourses() {
      const key = normalize(user?.email)
      if (user?.role === "instructor" && key) {
        const res = await fetch(`/api/instructor-courses?instructor=${encodeURIComponent(key)}`)
        if (res.ok) {
          const data: InstructorCourse[] = await res.json()
          setInstructorCourses((prev) => ({ ...prev, [key]: data }))
        } else {
          console.error("Failed to fetch instructor courses", res.status)
        }
      }
    }
    fetchInstructorCourses()
  }, [user?.email, user?.role])

  // Fetch available courses
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch("/api/instructor-courses")
        if (!res.ok) return
        let data: Course[] = await res.json()
        
        // Filter to only show published courses for students
        data = data.filter((course: any) => course.publishStatus === "published")
        
        // Deduplicate by id (keep the first occurrence)
        const seen = new Set<string>()
        data = data.filter(course => {
          if (seen.has(course.id)) return false
          seen.add(course.id)
          return true
        })
        if (!cancelled) setAvailableCourses(Array.isArray(data) ? data : [])
      } catch (e) {
        console.error("Failed to load courses", e)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // NEW: Fetch enrolled courses for the student
  useEffect(() => {
    if (!user || user.role !== "student") {
      setEnrolledCourses([])
      return
    }
    
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/enrolled-courses?studentId=${user.id}`)
        if (res.ok) {
          const data = await res.json()
          if (!cancelled) setEnrolledCourses(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        console.error("Failed to load enrolled courses", e)
        if (!cancelled) setEnrolledCourses([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user])

  // FIXED: Properly implement enrollInCourses
  const enrollInCourses = async (courseIds: string[]) => {
    if (!user) {
      throw new Error("User must be logged in to enroll")
    }

    try {
      const res = await fetch("/api/enrolled-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: user.id,
          courseIds: courseIds,
          action: "set"
        }),
      })
      
      if (!res.ok) {
        throw new Error("Failed to enroll in courses")
      }

      // Refresh enrolled courses after enrollment
      const refreshRes = await fetch(`/api/enrolled-courses?studentId=${user.id}`)
      if (refreshRes.ok) {
        const data = await refreshRes.json()
        setEnrolledCourses(Array.isArray(data) ? data : [])
      }
    } catch (error) {
      console.error("Enrollment failed:", error)
      throw error
    }
  }

  const unenrollFromCourse = async (courseId: string) => {
    if (!user) {
      throw new Error("User must be logged in to unenroll")
    }

    try {
      const res = await fetch("/api/enrolled-courses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: user.id,
          courseId: courseId
        }),
      })
      
      if (!res.ok) {
        throw new Error("Failed to unenroll from course")
      }

      // Refresh enrolled courses after unenrollment
      const refreshRes = await fetch(`/api/enrolled-courses?studentId=${user.id}`)
      if (refreshRes.ok) {
        const data = await refreshRes.json()
        setEnrolledCourses(Array.isArray(data) ? data : [])
      }
    } catch (error) {
      console.error("Unenrollment failed:", error)
      throw error
    }
  }

  const isEnrolled = (courseId: string) => {
    return enrolledCourses.some((course) => course.id === courseId)
  }

  const addNewCourse = async (course: Course) => {
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(course),
    })
    const newCourse = await res.json()
    setAvailableCourses((prev) => [...prev, newCourse])
  }

  const refreshEnrolledCourses = async () => {
    if (!user || user.role !== "student") {
      setEnrolledCourses([])
      return
    }

    try {
      const res = await fetch(`/api/enrolled-courses?studentId=${user.id}`)
      if (res.ok) {
        const data = await res.json()
        setEnrolledCourses(Array.isArray(data) ? data : [])
      }
    } catch (e) {
      console.error("Failed to refresh enrolled courses", e)
      setEnrolledCourses([])
    }
  }

  const addInstructorCourse = async (instructorEmail: string, course: InstructorCourse) => {
    const key = normalize(instructorEmail)
    const res = await fetch("/api/instructor-courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...course, instructor: key }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error || `Failed to save instructor course (${res.status})`)
    }
    const newInstructorCourse = await res.json()
    setInstructorCourses((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), newInstructorCourse],
    }))
    return newInstructorCourse
  }

  const deleteInstructorCourse = async (instructorId: string, courseId: string) => {
    const key = normalize(instructorId)
    if (!key || !courseId) throw new Error("Missing instructor or course id")

    const res = await fetch(`/api/instructor-courses?id=${encodeURIComponent(courseId)}&instructor=${encodeURIComponent(key)}`, {
      method: "DELETE",
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error || `Failed to delete course (${res.status})`)
    }

  
    setInstructorCourses((prev) => {
      const copy = { ...prev }
      copy[key] = (copy[key] || []).filter((c: any) => c.id !== courseId)
      return copy
    })


    setAvailableCourses((prev) => (prev || []).filter((c) => c.id !== courseId))

    return true
  }

  const updateInstructorCourse = async (instructorId: string, courseId: string, updates: Partial<InstructorCourse>) => {
    const key = normalize(instructorId)
    if (!key || !courseId) throw new Error("Missing instructor or course id")

    const res = await fetch(`/api/instructor-courses?id=${encodeURIComponent(courseId)}&instructor=${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err?.error || `Failed to update course (${res.status})`)
    }

    const saved: InstructorCourse = await res.json()

    setInstructorCourses((prev) => {
      const copy = { ...prev }
      copy[key] = (copy[key] || []).map((c: any) => (c.id === courseId ? saved : c))
      return copy
    })
    setAvailableCourses((prev = []) => prev.map((c) => (c.id === courseId ? { ...c, ...saved } : c)))

    return saved
  }

  const contextValue = useMemo(
    () => ({
      enrolledCourses,
      availableCourses,
      enrollInCourses,
      unenrollFromCourse,
      isEnrolled,
      addNewCourse,
      instructorCourses,
      addInstructorCourse,
      deleteInstructorCourse,
      updateInstructorCourse,
      refreshEnrolledCourses,
    }),
    [
      enrolledCourses,
      availableCourses,
      instructorCourses,
      enrollInCourses,
      unenrollFromCourse,
      isEnrolled,
      addNewCourse,
      addInstructorCourse,
      deleteInstructorCourse,
      updateInstructorCourse,
      refreshEnrolledCourses,
    ]
  )

  return (
    <EnrollmentContext.Provider value={contextValue}>
      {children}
    </EnrollmentContext.Provider>
  )
}

export function useEnrollment() {
  const context = useContext(EnrollmentContext)
  if (context === undefined) {
    throw new Error("useEnrollment must be used within an EnrollmentProvider")
  }
  return context
}