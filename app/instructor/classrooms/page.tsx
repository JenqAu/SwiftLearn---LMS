"use client"

import { useState } from "react"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { MyClassrooms } from "@/components/instructor/my-classrooms"
import { MyCourses } from "@/components/instructor/my-courses"
import { RouteGuard } from "@/components/auth/route-guard"
import { useAuth } from "@/lib/auth-context"

function InstructorClassroomsContent() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("my-classrooms")

  const renderContent = () => {
    switch (activeTab) {
      case "my-courses":
        return <MyCourses />
      case "my-classrooms":
        return <MyClassrooms />
      default:
        return <MyClassrooms />
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      <InstructorSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
              {activeTab === "my-classrooms" ? "My Classrooms" : "My Courses"}
            </h1>
            <p className="text-muted-foreground">
              {activeTab === "my-classrooms" 
                ? "Manage and monitor your classrooms" 
                : "Manage your courses and lessons"
              }
            </p>
          </div>

          {renderContent()}
        </div>
      </div>
    </div>
  )
}

export default function InstructorClassroomsPage() {
  return (
    <RouteGuard allowedRoles={["instructor"]}>
      <InstructorClassroomsContent />
    </RouteGuard>
  )
}