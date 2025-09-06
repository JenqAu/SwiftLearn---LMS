"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  title: string
  role: "student" | "instructor" | "admin"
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
  }) => User
  instructors: User[]
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [instructors, setInstructors] = useState<User[]>([])

  useEffect(() => {
    // Check for existing session on mount
    const checkAuth = async () => {
      try {
        // TODO: Replace with actual auth check
        const savedUser = localStorage.getItem("swiftlearn_user")
        if (savedUser) {
          setUser(JSON.parse(savedUser))
        }

        const savedInstructors = localStorage.getItem("swiftlearn_instructors")
        if (savedInstructors) {
          setInstructors(JSON.parse(savedInstructors))
        }
      } catch (error) {
        console.error("Auth check failed:", error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      // TODO: Replace with actual API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      const existingInstructor = instructors.find((inst) => inst.email === email)
      if (existingInstructor) {
        setUser(existingInstructor)
        localStorage.setItem("swiftlearn_user", JSON.stringify(existingInstructor))
        return
      }

      // Mock user data based on email
      let mockUser: User
      if (email.includes("admin")) {
        mockUser = {
          id: "admin-1",
          email,
          firstName: "Admin",
          lastName: "User",
          title: "Mr",
          role: "admin",
        }
      } else if (email.includes("instructor") || email.includes("teacher")) {
        mockUser = {
          id: "instructor-1",
          email,
          firstName: "Sarah",
          lastName: "Johnson",
          title: "Dr",
          role: "instructor",
        }
      } else {
        mockUser = {
          id: "student-1",
          email,
          firstName: "John",
          lastName: "Doe",
          title: "Mr",
          role: "student",
        }
      }

      setUser(mockUser)
      localStorage.setItem("swiftlearn_user", JSON.stringify(mockUser))
    } catch (error) {
      throw new Error("Login failed")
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
      // TODO: Replace with actual API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Create new user (students only for signup)
      const newUser: User = {
        id: `student-${Date.now()}`,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        title: userData.title,
        role: "student",
      }

      setUser(newUser)
      localStorage.setItem("swiftlearn_user", JSON.stringify(newUser))
    } catch (error) {
      throw new Error("Signup failed")
    } finally {
      setIsLoading(false)
    }
  }

  const createInstructor = (instructorData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => {
    const newInstructor: User = {
      id: `instructor-${Date.now()}`,
      email: instructorData.email,
      firstName: instructorData.firstName,
      lastName: instructorData.lastName,
      title: instructorData.title,
      role: "instructor",
    }

    const updatedInstructors = [...instructors, newInstructor]
    setInstructors(updatedInstructors)
    localStorage.setItem("swiftlearn_instructors", JSON.stringify(updatedInstructors))

    return newInstructor
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("swiftlearn_user")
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
