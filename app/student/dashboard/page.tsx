"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { BookOpen, PlayCircle, Search } from "lucide-react"
import { RouteGuard } from "@/components/auth/route-guard"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useEnrollment } from "@/lib/enrollment-context"
import { useAuth } from "@/lib/auth-context"
import { useEffect, useState } from "react"
import Link from "next/link"

function StudentDashboardContent() {
  const [activeTab, setActiveTab] = useState("my-courses")
  const { enrolledCourses } = useEnrollment()
  const { user } = useAuth()
  const [courses, setCourses] = useState<any[]>([])

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/courses?studentId=${user.id}`)
        .then((res) => res.json())
        .then(setCourses)
    }
  }, [user?.id])

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
              Welcome Back, {user?.firstName || "Student"}!
            </h1>
            <p className="text-lg text-muted-foreground">Continue your learning journey with SwiftLearn</p>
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
              {/* <CardDescription>Track your progress and continue learning</CardDescription> */}
            </CardHeader>
            <CardContent>
              {courses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">You haven't enrolled in any courses yet.</p>
                  <Link href="/student/enrollment">
                    <Button>Browse Available Courses</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {courses.map((course) => (
                    <Link key={course.id} href={`/student/course/${course.id}`} className="block">
                      <div className="border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-heading font-semibold text-lg">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">Director: {course.director}</p>
                          </div>
                          <Badge variant="secondary">{course.status}</Badge>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            Total Credit: {course.totalCredit}
                          </span>
                          <span className="text-muted-foreground">
                            Enrolled: {course.studentsEnrolled?.length || 0} students
                          </span>
                        </div>
                      </div>
                    </Link>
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