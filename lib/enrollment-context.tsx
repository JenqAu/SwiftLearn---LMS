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
}

const EnrollmentContext = createContext<EnrollmentContextType | undefined>(undefined)

export function EnrollmentProvider({ children }: { children: React.ReactNode }) {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [instructorCourses, setInstructorCourses] = useState<Record<string, InstructorCourse[]>>({})
  const { user } = useAuth()

  useEffect(() => {
    async function fetchCourses() {
      const res = await fetch("/api/courses")
      const data = await res.json()
      setAvailableCourses(data)
    }
    fetchCourses()

    async function fetchEnrolledCourses() {
      const res = await fetch("/api/enrolled-courses")
      const data = await res.json()
      setEnrolledCourses(data)
    }
    fetchEnrolledCourses()

    async function fetchInstructorCourses() {
      if (user?.role === "instructor") {
        const res = await fetch(`/api/instructor-courses?instructor=${user.email}`)
        const data = await res.json()
        setInstructorCourses({ [user.email]: data })
      }
    }
    fetchInstructorCourses()
  }, [user])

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
    const res = await fetch("/api/instructor-courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...course, instructor: instructorEmail }),
    })
    const newInstructorCourse = await res.json()
    setInstructorCourses((prev) => ({
      ...prev,
      [instructorEmail]: [...(prev[instructorEmail] || []), newInstructorCourse],
    }))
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
