"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { BookOpen, PlayCircle, Search } from "lucide-react"
import { RouteGuard } from "@/components/auth/route-guard"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useEnrollment } from "@/lib/enrollment-context"
import { useAuth } from "@/lib/auth-context"
import { useState } from "react"
import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"

function StudentDashboardContent() {
  const [activeTab, setActiveTab] = useState("my-courses")
  const { enrolledCourses, unenrollFromCourse } = useEnrollment()
  const { user } = useAuth()

  const handleUnenroll = async (courseId: string, courseTitle: string) => {
    if (confirm(`Are you sure you want to unenroll from "${courseTitle}"?`)) {
      try {
        await unenrollFromCourse(courseId)
      } catch (error) {
        console.error("Failed to unenroll:", error)
        alert("Unenrollment failed. Please try again.")
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
                Welcome Back, {user?.firstName || "Student"}!
              </h1>
              <p className="text-lg text-muted-foreground">
                Continue your learning journey with SwiftLearn
              </p>
            </div>

            {/* Toggle aligned right */}
            <ThemeToggle />
          </div>

          <div className="mb-8">
            <Link href="/student/enrollment">
              <Button className="flex items-center gap-2">
                <Search className="w-4 h-4" />
                Browse Available Courses
              </Button>
            </Link>
          </div>

          {/* Content - Only My Courses */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                My Enrolled Courses
              </CardTitle>
              <CardDescription>Track your progress and continue learning</CardDescription>
            </CardHeader>
            <CardContent>
              {enrolledCourses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">You haven't enrolled in any courses yet.</p>
                  <Link href="/student/enrollment">
                    <Button>Browse Available Courses</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {enrolledCourses.map((course) => (
                    <div
                      key={course.id}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-heading font-semibold text-lg">{course.title}</h3>
                          <p className="text-sm text-muted-foreground">{course.instructor}</p>
                        </div>
                        <Badge variant="secondary">{course.credits} credits</Badge>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium">Progress</span>
                            <span className="text-sm text-muted-foreground">{course.progress}%</span>
                          </div>
                          <Progress value={course.progress} className="h-2" />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-4">
                            <span className="text-muted-foreground">
                              {course.completedLessons}/{course.totalLessons} lessons
                            </span>
                            <span className="text-orange-600 font-medium">{course.nextDeadline}</span>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <PlayCircle className="w-4 h-4 mr-2" />
                              Continue
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleUnenroll(course.id, course.title)}
                            >
                              Unenroll
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function StudentDashboard() {
  return (
    <RouteGuard allowedRoles={["student"]}>
      <StudentDashboardContent />
    </RouteGuard>
  )
}
