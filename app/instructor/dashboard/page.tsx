"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { MyCourses } from "@/components/instructor/my-courses"
import { MyClassrooms } from "@/components/instructor/my-classrooms"
import { MyLessons } from "@/components/instructor/my-lessons"
import { InstructorReports } from "@/components/instructor/instructor-reports"
import { RouteGuard } from "@/components/auth/route-guard"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { useAuth } from "@/lib/auth-context"
import { ThemeToggle } from "@/components/theme-toggle"

function InstructorDashboardContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  
  // Get initial tab from URL search params
  const initialTab = searchParams?.get('tab') || 'my-courses'
  const [activeTab, setActiveTab] = useState(initialTab)

  const getTabDescription = (tab: string) => {
    switch (tab) {
      case "my-courses":
        return "Manage your courses and lessons"
      case "my-lessons":
        return "View all lessons you've created"
      case "my-classrooms":
        return "Manage and monitor your classrooms"
      case "report":
        return "View detailed analytics and reports"
      default:
        return "Manage your courses and lessons"
    }
  }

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
            <div className="flex flex-col items-end">
              <p className="text-muted-foreground text-right">
                {getTabDescription(activeTab)}
              </p>
              <div className="mt-2">
                <ThemeToggle />
              </div>
            </div>
          </div>

          {activeTab === "my-courses" && <MyCourses />}
          {activeTab === "my-lessons" && <MyLessons />}
          {activeTab === "my-classrooms" && <MyClassrooms />}
          {activeTab === "report" && <InstructorReports />}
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
