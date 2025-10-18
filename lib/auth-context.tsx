"use client"

import type React from "react"
import { useState, useEffect, createContext, useContext } from "react"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  title: string
  role: "student" | "instructor" | "admin"
  password?: string // added password field
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  signup: (userData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => Promise<void>
  logout: () => void
  isLoading: boolean
  createInstructor: (instructorData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => Promise<User>
  instructors: User[]
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [instructors, setInstructors] = useState<User[]>([])

  useEffect(() => {
    async function fetchInstructors() {
      try {
        const res = await fetch("/api/users?role=instructor")
        if (res.ok) {
          const data = await res.json()
          // Remove duplicates based on ID to prevent React key warnings
          const uniqueInstructors = data.filter((instructor: User, index: number, self: User[]) => 
            index === self.findIndex((i) => i.id === instructor.id)
          )
          setInstructors(uniqueInstructors)
        } else {
          // Fallback mock instructors for demo
          setInstructors([
            {
              id: "instructor-1",
              email: "sarah.johnson@swiftlearn.edu",
              firstName: "Sarah",
              lastName: "Johnson",
              title: "Dr",
              role: "instructor"
            },
            {
              id: "instructor-2",
              email: "michael.chen@swiftlearn.edu",
              firstName: "Michael",
              lastName: "Chen",
              title: "Prof",
              role: "instructor"
            },
            {
              id: "instructor-3",
              email: "emma.davis@swiftlearn.edu",
              firstName: "Emma",
              lastName: "Davis",
              title: "Dr",
              role: "instructor"
            }
          ])
        }
      } catch (error) {
        // Fallback mock instructors for demo
        setInstructors([
          {
            id: "instructor-1",
            email: "sarah.johnson@swiftlearn.edu",
            firstName: "Sarah",
            lastName: "Johnson",
            title: "Dr",
            role: "instructor"
          },
          {
            id: "instructor-2",
            email: "michael.chen@swiftlearn.edu",
            firstName: "Michael",
            lastName: "Chen",
              title: "Prof",
            role: "instructor"
          },
          {
            id: "instructor-3",
            email: "emma.davis@swiftlearn.edu",
            firstName: "Emma",
            lastName: "Davis",
            title: "Dr",
            role: "instructor"
          }
        ])
      }
    }
    fetchInstructors()
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      let mockUser: User | null = null

      if (email === "admin@swiftlearn.edu") {
        mockUser = {
          id: "admin-1",
          email,
          firstName: "Admin",
          lastName: "User",
          title: "Mr",
          role: "admin",
        }
      } else if (email === "instructor@swiftlearn.edu") {
        mockUser = {
          id: "instructor-1",
          email,
          firstName: "Sarah",
          lastName: "Johnson",
          title: "Dr",
          role: "instructor",
        }
      } else if (email === "student@example.com") {
        mockUser = {
          id: "student-1",
          email,
          firstName: "John",
          lastName: "Doe",
          title: "Mr",
          role: "student",
        }
      }

      if (mockUser) {
        setUser(mockUser)
        return
      }

      // Real user logic (MongoDB)
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Login failed")
      }
      const userData = await res.json()
      setUser(userData)
    } catch (error) {
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const signup = async (userData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => {
    setIsLoading(true)
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...userData, role: "student" }),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || "Signup failed")
      }
      const newUser = await res.json()
      setUser(newUser)
    } catch (error) {
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const createInstructor = async (instructorData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => {
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...instructorData, role: "instructor" }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || "Instructor creation failed")
    }
    const newInstructor = await res.json()
    setInstructors((prev) => [...prev, newInstructor])
    return newInstructor
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("swiftlearn_background_theme")
    window.location.href = "/" // Redirect to welcome page
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isLoading, createInstructor, instructors }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}