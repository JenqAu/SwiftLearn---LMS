"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context" // adjust path as needed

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
  enrollInCourses: (courseIds: string[]) => void
  isEnrolled: (courseId: string) => boolean
  addNewCourse: (course: Course) => void
  instructorCourses: Record<string, InstructorCourse[]>
  addInstructorCourse: (instructorId: string, course: InstructorCourse) => void
  deleteInstructorCourse: (instructorId: string, courseId: string) => Promise<boolean>
  updateInstructorCourse: (instructorId: string, courseId: string, updates: Partial<InstructorCourse>) => Promise<InstructorCourse>
}

const EnrollmentContext = createContext<EnrollmentContextType | undefined>(undefined)

export function EnrollmentProvider({ children }: { children: React.ReactNode }) {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [instructorCourses, setInstructorCourses] = useState<Record<string, InstructorCourse[]>>({})
  const { user } = useAuth()

  const normalize = (s?: string) => s?.trim().toLowerCase() ?? ""

  useEffect(() => {
    async function fetchInstructorCourses() {
      const key = normalize(user?.email)
      if (user?.role === "instructor" && key) {
        const res = await fetch(`/api/instructor-courses?instructor=${encodeURIComponent(key)}`)
        if (res.ok) {
          const data: InstructorCourse[] = await res.json()
          setInstructorCourses((prev) => ({ ...(prev || {}), [key]: data }))
        } else {
          console.error("Failed to fetch instructor courses", res.status)
        }
      }
    }
    fetchInstructorCourses()
  }, [user?.email])

  const enrollInCourses = async (courseIds: string[]) => {
    // Example: enroll in the first course in the array
    const res = await fetch("/api/enrolled-courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ /* your enrolled course data */ }),
    })
    const newEnrollment = await res.json()
    setEnrolledCourses((prev) => [...prev, newEnrollment])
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

    // update local cache (instructor courses)
    setInstructorCourses((prev) => {
      const copy = { ...(prev || {}) }
      copy[key] = (copy[key] || []).filter((c: any) => c.id !== courseId)
      return copy
    })

    // remove from available courses as well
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

    // update instructorCourses cache
    setInstructorCourses((prev) => {
      const copy = { ...(prev || {}) }
      copy[key] = (copy[key] || []).map((c: any) => (c.id === courseId ? saved : c))
      return copy
    })

    // update availableCourses if present
    setAvailableCourses((prev = []) => prev.map((c) => (c.id === courseId ? { ...c, ...saved } : c)))

    return saved
  }

  return (
    <EnrollmentContext.Provider
      value={{
        enrolledCourses,
        availableCourses,
        enrollInCourses,
        isEnrolled,
        addNewCourse,
        instructorCourses,
        addInstructorCourse,
        deleteInstructorCourse,
        updateInstructorCourse,
      }}
    >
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

// Helper function to generate random deadlines
function getRandomDeadline(): string {
  const deadlines = [
    "Assignment 1 - Due in 2 days",
    "Quiz 1 - Due in 5 days",
    "Project - Due in 1 week",
    "Assignment 2 - Due in 3 days",
    "Final Exam - Due in 2 weeks",
    "Lab Report - Due in 4 days",
  ]
  return deadlines[Math.floor(Math.random() * deadlines.length)]
}
