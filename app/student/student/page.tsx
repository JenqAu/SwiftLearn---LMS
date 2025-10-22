"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Mail, IdCard, UserCircle } from "lucide-react"
import { RouteGuard } from "@/components/auth/route-guard"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useAuth } from "@/lib/auth-context"
import { useState } from "react"
import { ThemeToggle } from "@/components/theme-toggle"

function StudentInfoContent() {
  const [activeTab, setActiveTab] = useState("student")
  const { user } = useAuth()

  // Generate initials for avatar fallback
  const getInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    }
    return user?.email?.charAt(0).toUpperCase() || "S"
  }

  // Generate a consistent color based on user email for profile picture background
  const getAvatarColor = () => {
    // Check if accessible theme is active
    const isAccessible = document.body.classList.contains('theme-accessible')
    
    if (isAccessible) {
      // Use monochrome colors for accessibility
      if (!user?.email) return "#6b7280" // gray-500
      const hash = user.email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
      const grayValues = [107, 115, 156, 209, 229] // Different shades of gray
      const index = hash % grayValues.length
      return `rgb(${grayValues[index]}, ${grayValues[index]}, ${grayValues[index]})`
    }
    
    // Default colorful theme
    if (!user?.email) return "hsl(200, 70%, 50%)"
    const hash = user.email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const hue = hash % 360
    return `hsl(${hue}, 70%, 50%)`
  }

  return (
    <div className="min-h-screen flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
                Student Information
              </h1>
              <p className="text-lg text-muted-foreground">
                View your personal details and account information
              </p>
            </div>

            {/* Toggle aligned right */}
            <ThemeToggle />
          </div>

          {/* Student Information Card */}
          <div className="max-w-3xl mx-auto">
            <Card className="border-2 border-primary/30">
              <CardContent className="space-y-6 pt-6">
                {/* Profile Picture */}
                <div className="flex justify-center mb-6">
                  <Avatar className="w-32 h-32 border-4 border-primary/20">
                    <AvatarImage src="" alt={`${user?.firstName} ${user?.lastName}`} />
                    <AvatarFallback 
                      className="text-4xl font-bold text-white"
                      style={{ backgroundColor: getAvatarColor() }}
                    >
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>
                </div>

                {/* Full Name */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                  <div className="mt-1">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Full Name</p>
                    <p className="text-lg font-semibold text-foreground">
                      {user?.title && <span className="text-muted-foreground mr-1">{user.title}</span>}
                      {user?.firstName} {user?.lastName}
                    </p>
                  </div>
                </div>

                {/* Email Address */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                  <div className="mt-1">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Email Address</p>
                    <p className="text-lg font-semibold text-foreground">{user?.email}</p>
                  </div>
                </div>

                {/* Student ID */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                  <div className="mt-1">
                    <IdCard className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Student ID</p>
                    <p className="text-lg font-semibold text-foreground font-mono">{user?.id}</p>
                  </div>
                </div>

                {/* First Name */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                  <div className="mt-1">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">First Name</p>
                    <p className="text-lg font-semibold text-foreground">{user?.firstName}</p>
                  </div>
                </div>

                {/* Last Name */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                  <div className="mt-1">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Last Name</p>
                    <p className="text-lg font-semibold text-foreground">{user?.lastName}</p>
                  </div>
                </div>

                {/* Title */}
                {user?.title && (
                  <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                    <div className="mt-1">
                      <User className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Title</p>
                      <p className="text-lg font-semibold text-foreground">{user.title}</p>
                    </div>
                  </div>
                )}

                {/* Info Message */}
                <div className="mt-6 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong>Note:</strong> If you need to update any of your personal information, 
                    please contact your system administrator or academic advisor.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StudentInfoPage() {
  return (
    <RouteGuard allowedRoles={["student"]}>
      <StudentInfoContent />
    </RouteGuard>
  )
}
