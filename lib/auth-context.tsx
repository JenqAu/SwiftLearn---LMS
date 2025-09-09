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

interface Account extends User {
  password: string 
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

// LocalStorage keys
const LS_USER = "swiftlearn_user"
const LS_INSTRUCTORS = "swiftlearn_instructors"
const LS_ACCOUNTS = "swiftlearn_accounts"

// Helpers to read/write accounts (with passwords)
function loadAccounts(): Account[] {
  const raw = localStorage.getItem(LS_ACCOUNTS)
  return raw ? (JSON.parse(raw) as Account[]) : []
}
function saveAccounts(accounts: Account[]) {
  localStorage.setItem(LS_ACCOUNTS, JSON.stringify(accounts))
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [instructors, setInstructors] = useState<User[]>([])

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedUser = localStorage.getItem(LS_USER)
        if (savedUser) {
          setUser(JSON.parse(savedUser))
        }

        const savedInstructors = localStorage.getItem(LS_INSTRUCTORS)
        if (savedInstructors) {
          setInstructors(JSON.parse(savedInstructors))
        }

        // Ensure accounts array exists for first run
        if (!localStorage.getItem(LS_ACCOUNTS)) {
          saveAccounts([])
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
      await new Promise((resolve) => setTimeout(resolve, 400))

      const accounts = loadAccounts()
      const acct = accounts.find(
        (a) => a.email.toLowerCase() === email.toLowerCase()
      )

      if (!acct) {
        throw new Error("Invalid email or password")
      }

      if (acct.password !== password) {
        throw new Error("Invalid email or password")
      }

      // Strip password before storing active user
      const authedUser: User = {
        id: acct.id,
        email: acct.email,
        firstName: acct.firstName,
        lastName: acct.lastName,
        title: acct.title,
        role: acct.role,
      }

      setUser(authedUser)
      localStorage.setItem(LS_USER, JSON.stringify(authedUser))
    } catch (error) {
      throw error instanceof Error ? error : new Error("Login failed")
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
      await new Promise((resolve) => setTimeout(resolve, 400))

      const accounts = loadAccounts()
      const emailExists = accounts.some(
        (a) => a.email.toLowerCase() === userData.email.toLowerCase()
      )
      if (emailExists) {
        throw new Error("An account with this email already exists")
      }

      const newAccount: Account = {
        id: `student-${Date.now()}`,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        title: userData.title,
        role: "student",
        password: userData.password,
      }

      saveAccounts([...accounts, newAccount])

      const newUser: User = {
        id: newAccount.id,
        email: newAccount.email,
        firstName: newAccount.firstName,
        lastName: newAccount.lastName,
        title: newAccount.title,
        role: "student",
      }

      setUser(newUser)
      localStorage.setItem(LS_USER, JSON.stringify(newUser))
    } catch (error) {
      throw error instanceof Error ? error : new Error("Signup failed")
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
    // Create the account with password for auth
    const accounts = loadAccounts()
    const emailExists = accounts.some(
      (a) => a.email.toLowerCase() === instructorData.email.toLowerCase()
    )
    if (emailExists) {
      throw new Error("An account with this email already exists")
    }

    const newInstructorAccount: Account = {
      id: `instructor-${Date.now()}`,
      email: instructorData.email,
      firstName: instructorData.firstName,
      lastName: instructorData.lastName,
      title: instructorData.title,
      role: "instructor",
      password: instructorData.password,
    }

    saveAccounts([...accounts, newInstructorAccount])

    const newInstructorUser: User = {
      id: newInstructorAccount.id,
      email: newInstructorAccount.email,
      firstName: newInstructorAccount.firstName,
      lastName: newInstructorAccount.lastName,
      title: newInstructorAccount.title,
      role: "instructor",
    }

    const updatedInstructors = [...instructors, newInstructorUser]
    setInstructors(updatedInstructors)
    localStorage.setItem(LS_INSTRUCTORS, JSON.stringify(updatedInstructors))

    return newInstructorUser
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem(LS_USER)
  }

  return (
    <AuthContext.Provider
      value={{ user, login, signup, logout, isLoading, createInstructor, instructors }}
    >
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
