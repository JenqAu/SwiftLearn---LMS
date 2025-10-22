"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { MyCourses } from "@/components/instructor/my-courses"
import { MyClassrooms } from "@/components/instructor/my-classrooms"
import { MyLessons } from "@/components/instructor/my-lessons"
import { InstructorReports } from "@/components/instructor/instructor-reports"
import { RouteGuard } from "@/components/auth/route-guard"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { useAuth } from "@/lib/auth-context"
import { ThemeToggle } from "@/components/theme-toggle"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useTheme } from "@/components/theme-provider"
import { BarChart3, Settings } from "lucide-react"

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

  const Settings = () => {
    const { backgroundTheme, setBackgroundTheme } = useTheme()
    const [selectedBackground, setSelectedBackground] = useState(backgroundTheme)

    const handleBackgroundChange = (value: "default" | "pokemon" | "nature" | "taylor" | "accessible") => {
      setSelectedBackground(value)
      setBackgroundTheme(value)
    }

    return (
      <div className="p-6">
        <h2 className="font-heading text-2xl font-bold text-foreground mb-8">Instructor Settings</h2>
        <Card>
          <CardHeader>
            <CardTitle>Background Theme</CardTitle>
            <CardDescription>Choose a background for your dashboard. Background themes only apply in light mode.</CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup value={selectedBackground} onValueChange={handleBackgroundChange}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="default" id="default" />
                <Label htmlFor="default">Default</Label>
              </div>
              {/* Removed generic color themes; keeping curated backgrounds and accessible option */}
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pokemon" id="pokemon" />
                <Label htmlFor="pokemon">Pokemon</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="nature" id="nature" />
                <Label htmlFor="nature">Nature</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="taylor" id="taylor" />
                <Label htmlFor="taylor">Taylor Swift</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="accessible" id="accessible" />
                <Label htmlFor="accessible">Colourblind</Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>
      </div>
    )
  }

  useEffect(() => {
    const tab = searchParams?.get("tab")
    if (tab && ["my-courses", "my-lessons", "my-classrooms", "report", "settings"].includes(tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  return (
    <div className="min-h-screen">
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
            <p className="text-muted-foreground">
              {activeTab === "my-courses"
                ? "Manage your courses and lessons"
                : activeTab === "my-lessons"
                ? "View all lessons you've created"
                : activeTab === "my-classrooms"
                ? "Manage and monitor your classrooms"
                : "Customize your dashboard settings"
              }
            </p>
            <div className="ml-4">
              <ThemeToggle />
            </div>
          </div>

          {activeTab === "my-courses" && <MyCourses />}
          {activeTab === "my-lessons" && <MyLessons />}
          {activeTab === "my-classrooms" && <MyClassrooms />}
          {activeTab === "report" && <InstructorReports />}
          {activeTab === "settings" && <Settings />}
          {activeTab === "report" && (
            <Card>
              <CardContent className="py-8 text-center">
                <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Reports feature coming soon...</p>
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
