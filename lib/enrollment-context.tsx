"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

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

// Mock available courses data
const initialAvailableCourses: Course[] = [
  {
    id: "cs101",
    title: "Introduction to Computer Science",
    description: "Learn the fundamentals of programming and computational thinking",
    instructor: "Dr. Sarah Johnson",
    credits: 30,
    duration: "12 weeks",
    students: 89,
    rating: 4.8,
    difficulty: "Beginner",
    category: "Computer Science",
  },
  {
    id: "cs201",
    title: "Advanced Programming",
    description: "Deep dive into advanced programming concepts, algorithms, and software design patterns",
    instructor: "Dr. Sarah Johnson",
    credits: 30,
    duration: "14 weeks",
    students: 45,
    rating: 4.7,
    difficulty: "Intermediate",
    category: "Computer Science",
  },
  {
    id: "cs301",
    title: "Data Structures & Algorithms",
    description: "Master essential data structures and algorithmic thinking for efficient problem solving",
    instructor: "Dr. Sarah Johnson",
    credits: 30,
    duration: "16 weeks",
    students: 22,
    rating: 4.9,
    difficulty: "Advanced",
    category: "Computer Science",
  },
  {
    id: "math201",
    title: "Advanced Mathematics",
    description: "Calculus, linear algebra, and statistical analysis for technical fields",
    instructor: "Prof. Michael Chen",
    credits: 30,
    duration: "14 weeks",
    students: 189,
    rating: 4.6,
    difficulty: "Intermediate",
    category: "Mathematics",
  },
  {
    id: "eng102",
    title: "Technical Writing",
    description: "Develop professional communication skills for technical documentation",
    instructor: "Dr. Emily Rodriguez",
    credits: 30,
    duration: "10 weeks",
    students: 156,
    rating: 4.7,
    difficulty: "Beginner",
    category: "English",
  },
  {
    id: "phys201",
    title: "Physics for Engineers",
    description: "Classical mechanics, thermodynamics, and electromagnetic theory",
    instructor: "Dr. James Wilson",
    credits: 30,
    duration: "16 weeks",
    students: 134,
    rating: 4.5,
    difficulty: "Advanced",
    category: "Physics",
  },
  {
    id: "chem101",
    title: "General Chemistry",
    description: "Atomic structure, chemical bonding, and reaction mechanisms",
    instructor: "Dr. Lisa Park",
    credits: 30,
    duration: "12 weeks",
    students: 198,
    rating: 4.4,
    difficulty: "Beginner",
    category: "Chemistry",
  },
  {
    id: "bio201",
    title: "Molecular Biology",
    description: "DNA, RNA, protein synthesis, and cellular processes",
    instructor: "Prof. David Kim",
    credits: 30,
    duration: "14 weeks",
    students: 167,
    rating: 4.9,
    difficulty: "Intermediate",
    category: "Biology",
  },
]

export function EnrollmentProvider({ children }: { children: React.ReactNode }) {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>(initialAvailableCourses)
  const [instructorCourses, setInstructorCourses] = useState<Record<string, InstructorCourse[]>>({})

  useEffect(() => {
    // Load enrolled courses from localStorage on mount
    const savedEnrollments = localStorage.getItem("swiftlearn_enrollments")
    if (savedEnrollments) {
      setEnrolledCourses(JSON.parse(savedEnrollments))
    }

    const savedCourses = localStorage.getItem("swiftlearn_available_courses")
    if (savedCourses) {
      setAvailableCourses(JSON.parse(savedCourses))
    } else {
      localStorage.setItem("swiftlearn_available_courses", JSON.stringify(initialAvailableCourses))
    }

    const savedInstructorCourses = localStorage.getItem("swiftlearn_instructor_courses")
    if (savedInstructorCourses) {
      setInstructorCourses(JSON.parse(savedInstructorCourses))
    }
  }, [])

  const enrollInCourses = (courseIds: string[]) => {
    const newEnrolledCourses = courseIds
      .map((courseId) => {
        const course = availableCourses.find((c) => c.id === courseId)
        if (!course) return null

        // Add enrollment-specific data
        const enrolledCourse: EnrolledCourse = {
          ...course,
          progress: Math.floor(Math.random() * 80) + 10, // Random progress 10-90%
          nextDeadline: getRandomDeadline(),
          totalLessons: Math.floor(Math.random() * 20) + 15, // Random 15-35 lessons
          completedLessons: 0,
        }

        // Calculate completed lessons based on progress
        enrolledCourse.completedLessons = Math.floor((enrolledCourse.progress / 100) * enrolledCourse.totalLessons)

        return enrolledCourse
      })
      .filter(Boolean) as EnrolledCourse[]

    setEnrolledCourses(newEnrolledCourses)
    localStorage.setItem("swiftlearn_enrollments", JSON.stringify(newEnrolledCourses))
  }

  const isEnrolled = (courseId: string) => {
    return enrolledCourses.some((course) => course.id === courseId)
  }

  const addNewCourse = (course: Course) => {
    const updatedCourses = [...availableCourses, course]
    setAvailableCourses(updatedCourses)
    localStorage.setItem("swiftlearn_available_courses", JSON.stringify(updatedCourses))
  }

  const addInstructorCourse = (instructorId: string, course: InstructorCourse) => {
    setInstructorCourses((prev) => {
      const updated = {
        ...prev,
        [instructorId]: [...(prev[instructorId] || []), course],
      }
      localStorage.setItem("swiftlearn_instructor_courses", JSON.stringify(updated))
      return updated
    })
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
