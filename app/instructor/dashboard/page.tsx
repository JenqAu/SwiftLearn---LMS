"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { MyCourses } from "@/components/instructor/my-courses"
import { MyClassrooms } from "@/components/instructor/my-classrooms"
import { MyLessons } from "@/components/instructor/my-lessons"
import { RouteGuard } from "@/components/auth/route-guard"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { useAuth } from "@/lib/auth-context"
import { ThemeToggle } from "@/components/theme-toggle"
import { Card, CardContent } from "@/components/ui/card"
import { BarChart3, Settings } from "lucide-react"

function InstructorDashboardContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState("my-courses")

  useEffect(() => {
    const tab = searchParams?.get("tab")
    if (tab && ["my-courses", "my-lessons", "my-classrooms", "report", "settings"].includes(tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  return (
    <div className="min-h-screen bg-background">
      <InstructorSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="ml-64">
        <div className="container mx-auto px-4 py-8">
          {/* Header with theme toggle */}
          <div className="mb-8 flex items-start justify-between">
            <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
              Welcome back, {user?.firstName?.split(" ")[0] || "Instructor"}
            </h1>
            <p className="text-muted-foreground">
              {activeTab === "my-courses"
                ? "Manage your courses and lessons"
                : activeTab === "my-lessons"
                ? "View all lessons you've created"
                : "Manage and monitor your classrooms"
              }
            </p>
            <div className="ml-4">
              <ThemeToggle />
            </div>
          </div>

          {activeTab === "my-courses" && <MyCourses />}
          {activeTab === "my-lessons" && <MyLessons />}
          {activeTab === "my-classrooms" && <MyClassrooms />}
          {activeTab === "report" && (
            <Card>
              <CardContent className="py-8 text-center">
                <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Reports feature coming soon...</p>
              </CardContent>
            </Card>
          )}
          {activeTab === "settings" && (
            <Card>
              <CardContent className="py-8 text-center">
                <Settings className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Settings feature coming soon...</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default function InstructorDashboard() {
  return (
    <RouteGuard allowedRoles={["instructor"]}>
      <InstructorDashboardContent />
    </RouteGuard>
  )
}
