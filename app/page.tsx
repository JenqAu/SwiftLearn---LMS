"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { GraduationCap } from "lucide-react"
import { useState } from "react"
import { ThemeToggle } from "@/components/theme-toggle"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-16">
        {/* Top bar: theme toggle on the right */}
        <div className="flex justify-end mb-6">
          <ThemeToggle />
        </div>
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="font-heading text-5xl font-bold text-foreground mb-4">Welcome to SwiftLearn</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A modern Learning Management System designed for students, instructors, and administrators
          </p>
        </div>

        <div className="max-w-md mx-auto mb-12">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="font-heading">Sign In</CardTitle>
              <CardDescription>Select your role to continue</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <LoginForm />
            </CardContent>
          </Card>
        </div>

        {/* Role Cards - Only Student signup visible */}
        <div className="max-w-md mx-auto">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="text-center">
              <GraduationCap className="w-12 h-12 text-primary mx-auto mb-4" />
              <CardTitle className="font-heading">New Student?</CardTitle>
              <CardDescription>Join SwiftLearn to access courses and enhance your learning journey</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Link href="/auth/signup">
                <Button className="w-full">Sign Up as Student</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function LoginForm() {
  const [selectedRole, setSelectedRole] = useState("")

  const getLoginUrl = () => {
    return `/auth/login?role=${selectedRole}`
  }

  const handleSignIn = () => {
    if (selectedRole) {
      window.location.href = getLoginUrl()
    }
  }

  

    return (
    <>
      <div>
        <Select value={selectedRole} onValueChange={setSelectedRole}>
          <SelectTrigger>
            <SelectValue placeholder="Select your role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="instructor">Instructor</SelectItem>
            <SelectItem value="admin">Administrator</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div
        onClick={handleSignIn}
        style={{
          backgroundColor: selectedRole ? "#0891b2" : "#374151",
          color: "#ffffff",
          padding: "12px 16px",
          borderRadius: "6px",
          border: "none",
          cursor: selectedRole ? "pointer" : "not-allowed",
          width: "100%",
          textAlign: "center" as const,
          fontSize: "14px",
          fontWeight: "500",
          minHeight: "40px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          userSelect: "none" as const,
          transition: "background-color 0.2s ease",
        }}
        onMouseEnter={(e) => {
          if (selectedRole) {
            e.currentTarget.style.backgroundColor = "#0e7490"
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = selectedRole ? "#0891b2" : "#374151"
        }}
      >
        Sign In
      </div>
    </>
  )
}
