"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { BookOpen, PlayCircle, Search, UserMinus } from "lucide-react"
import { RouteGuard } from "@/components/auth/route-guard"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useEnrollment } from "@/lib/enrollment-context"
import { useAuth } from "@/lib/auth-context"
import { useEffect, useState } from "react"
import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useTheme } from "@/components/theme-provider"
import { useSearchParams } from "next/navigation"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

function StudentDashboardContent() {
  const [activeTab, setActiveTab] = useState("my-courses")
  const { enrolledCourses, enrollInCourses } = useEnrollment()
  const { user } = useAuth()
  const [courses, setCourses] = useState<any[]>([])
  const [unenrolling, setUnenrolling] = useState<string | null>(null)
  const searchParams = useSearchParams()

  useEffect(() => {
    const tab = searchParams?.get("tab")
    if (tab === "settings") {
      setActiveTab("settings")
    }
  }, [searchParams])
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [courseToUnenroll, setCourseToUnenroll] = useState<{ id: string; title: string } | null>(null)

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/courses?studentId=${user.id}`)
        .then((res) => res.json())
        .then(setCourses)
    }
  }, [user?.id])

  const handleUnenrollClick = (courseId: string, courseTitle: string, e: React.MouseEvent) => {
    e.preventDefault() // Prevent navigation
    e.stopPropagation()
    setCourseToUnenroll({ id: courseId, title: courseTitle })
    setConfirmDialogOpen(true)
  }

  const handleConfirmUnenroll = async () => {
    if (!user?.id || !courseToUnenroll) return
    setUnenrolling(courseToUnenroll.id)
    setConfirmDialogOpen(false)
    try {
      const res = await fetch('/api/enroll-course', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: courseToUnenroll.id,
          studentId: user.id,
          action: 'unenroll',
        }),
      })
      if (res.ok) {
        // Refresh courses
        fetch(`/api/courses?studentId=${user.id}`)
          .then((res) => res.json())
          .then(setCourses)
        // Also refresh enrolledCourses in context
        if (enrollInCourses) {
          await enrollInCourses(enrolledCourses.map(c => c.id).filter(id => id !== courseToUnenroll.id))
        }
      }
    } catch (error) {
      console.error('Failed to unenroll', error)
    } finally {
      setUnenrolling(null)
      setCourseToUnenroll(null)
    }
  }

  const Settings = () => {
    const { backgroundTheme, setBackgroundTheme } = useTheme()
    const [selectedBackground, setSelectedBackground] = useState(backgroundTheme)

    const handleBackgroundChange = (value: "default" | "blue" | "pink" | "green" | "pokemon" | "nature" | "taylor" | "accessible") => {
      setSelectedBackground(value)
      setBackgroundTheme(value)
    }

    return (
      <div className="p-6">
        <h2 className="font-heading text-2xl font-bold text-foreground mb-8">Student Settings</h2>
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
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="blue" id="blue" />
                <Label htmlFor="blue">Blue</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="pink" id="pink" />
                <Label htmlFor="pink">Pink</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="green" id="green" />
                <Label htmlFor="green">Green</Label>
              </div>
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

  const handleCancelUnenroll = () => {
    setConfirmDialogOpen(false)
    setCourseToUnenroll(null)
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
                Welcome Back, {user?.firstName || "Student"}!
              </h1>
              <p className="text-lg text-muted-foreground">
                {activeTab === "my-courses"
                  ? "Continue your learning journey with SwiftLearn"
                  : activeTab === "settings"
                  ? "Customize your dashboard settings"
                  : "Continue your learning journey with SwiftLearn"
                }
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

          {/* Content - My Courses or Settings */}
          {activeTab === "my-courses" ? (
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
                      <div key={course.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                        <Link href={`/student/course/${course.id}`} className="block">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-heading font-semibold text-lg">{course.title}</h3>
                                <Badge variant="secondary">{course.status}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">Director: {course.director}</p>
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={(e) => handleUnenrollClick(course.id, course.title, e)}
                              disabled={unenrolling === course.id}
                              className="flex items-center gap-1"
                            >
                              <UserMinus className="w-3 h-3" />
                              {unenrolling === course.id ? 'Unenrolling...' : 'Unenroll'}
                            </Button>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              Total Credit: {course.totalCredit}
                            </span>
                            <span className="text-muted-foreground">
                              Enrolled: {course.studentsEnrolled?.length || 0} students
                            </span>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : activeTab === "settings" ? (
            <Settings />
          ) : null}
        </div>
      </div>

      {/* Unenrollment Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to unenroll?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <div>If you continue, you will be removed from <strong>{courseToUnenroll?.title}</strong>.</div>
                <div>All your progress, submissions, and saved data for this course will be permanently lost.</div>
                <div className="font-semibold text-destructive">This action cannot be undone.</div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelUnenroll}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmUnenroll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirm Unenrollment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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