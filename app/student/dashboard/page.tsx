"use client"

import { Card, CardContent, CardDescription, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { BookOpen, Search, UserMinus, TrendingUp, Trophy, Calendar, CheckCircle } from "lucide-react"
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
import { useSearchParams } from "next/navigation"

function StudentReports() {
  const { enrolledCourses } = useEnrollment()
  const [upcomingAssignments, setUpcomingAssignments] = useState<any[]>([])

  // Calculate total credits and remaining for graduation
  const totalCreditsRequired = 120 // Standard graduation requirement
  const earnedCredits = enrolledCourses.reduce((sum, course) =>
    sum + (course.progress === 100 ? course.credits : 0), 0)
  const remainingCredits = Math.max(0, totalCreditsRequired - earnedCredits)

  // Generate upcoming assignments based on enrolled courses
  useEffect(() => {
    const assignments = []
    const today = new Date()

    for (const course of enrolledCourses) {
      // Generate assignments for courses with progress < 100%
      if (course.progress < 100) {
        // Create 1-2 assignments per incomplete course
        const numAssignments = Math.floor(Math.random() * 2) + 1

        for (let i = 0; i < numAssignments; i++) {
          const daysFromNow = Math.floor(Math.random() * 14) + 1 // 1-14 days from now
          const dueDate = new Date(today)
          dueDate.setDate(today.getDate() + daysFromNow)

          assignments.push({
            id: `${course.id}-assignment-${i + 1}`,
            title: `${course.title} Assignment ${i + 1}`,
            dueDate: dueDate.toISOString().split('T')[0], // YYYY-MM-DD format
            course: course.title,
            courseId: course.id
          })
        }
      }
    }

    // Sort by due date
    assignments.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())

    // Take only the next 5 assignments
    setUpcomingAssignments(assignments.slice(0, 5))
  }, [enrolledCourses])

  return (
    <div className="space-y-6">
      {/* Course Progression */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Course Progression
          </CardTitle>
          <CardDescription>Track your progress in each enrolled course</CardDescription>
        </CardHeader>
        <CardContent>
          {enrolledCourses.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No enrolled courses yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrolledCourses.map(course => {
                const isCompleted = course.progress === 100
                return (
                  <div key={course.id} className={`border rounded-lg p-4 ${isCompleted ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{course.title}</h4>
                      <Badge variant={isCompleted ? "default" : "outline"} className={isCompleted ? "bg-green-600" : ""}>
                        {course.progress}%
                      </Badge>
                    </div>
                    <Progress value={course.progress} className="mb-2" />
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">
                        {course.completedLessons}/{course.totalLessons} lessons completed
                      </span>
                      <span className="font-medium text-primary">
                        {course.credits} credits
                      </span>
                    </div>
                    {isCompleted && (
                      <div className="mt-2 flex items-center gap-1 text-green-600 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        Course completed!
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Graduation Journey */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Graduation Journey
          </CardTitle>
          <CardDescription>Your path to completing your degree requirements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Overall Progress to Graduation</span>
                <span className="font-medium">{earnedCredits}/{totalCreditsRequired} credits</span>
              </div>
              <Progress value={(earnedCredits / totalCreditsRequired) * 100} className="mb-4" />
              <p className="text-sm text-muted-foreground">
                {remainingCredits === 0
                  ? "🎉 Congratulations! You've completed all required credits!"
                  : `${remainingCredits} credits remaining to graduate`
                }
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-600">{earnedCredits}</div>
                <div className="text-sm text-green-600 font-medium">Credits Earned</div>
                <div className="text-xs text-green-500 mt-1">
                  {enrolledCourses.filter(c => c.progress === 100).length} courses completed
                </div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{remainingCredits}</div>
                <div className="text-sm text-blue-600 font-medium">Credits Remaining</div>
                <div className="text-xs text-blue-500 mt-1">
                  {enrolledCourses.filter(c => c.progress < 100).length} courses in progress
                </div>
              </div>
            </div>

            {remainingCredits === 0 && (
              <div className="text-center p-4 bg-gradient-to-r from-green-100 to-blue-100 rounded-lg border border-green-300">
                <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <h3 className="font-semibold text-green-800">Graduation Ready!</h3>
                <p className="text-sm text-green-700">You've completed all degree requirements.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Assignments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Upcoming Assignments
          </CardTitle>
          <CardDescription>Assignments due in the next two weeks</CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingAssignments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No upcoming assignments</p>
              <p className="text-sm text-muted-foreground">Great job staying on top of your coursework!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingAssignments.map(assignment => {
                const daysLeft = Math.ceil((new Date(assignment.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                const isUrgent = daysLeft <= 3

                let timeText = ''
                if (daysLeft === 0) {
                  timeText = 'Due today!'
                } else if (daysLeft === 1) {
                  timeText = '1 day left'
                } else {
                  timeText = `${daysLeft} days left`
                }

                return (
                  <div key={assignment.id} className={`flex justify-between items-center p-4 border rounded-lg ${isUrgent ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
                    <div className="flex-1">
                      <h4 className="font-medium">{assignment.title}</h4>
                      <p className="text-sm text-muted-foreground">{assignment.course}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant={isUrgent ? "destructive" : "outline"} className="mb-1">
                        Due: {new Date(assignment.dueDate).toLocaleDateString()}
                      </Badge>
                      <p className={`text-xs ${isUrgent ? 'text-red-600 font-medium' : 'text-muted-foreground'}`}>
                        {timeText}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function StudentDashboardContent() {
  const { user } = useAuth()
  const { enrolledCourses, enrollInCourses } = useEnrollment()
  const searchParams = useSearchParams()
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
  const [unenrolling, setUnenrolling] = useState<string | null>(null)

  // Get initial tab from URL search params
  const initialTab = searchParams?.get('tab') || 'my-courses'
  const [activeTab, setActiveTab] = useState(initialTab)

  // Fetch enrolled courses on component mount
  useEffect(() => {
    if (user?.id) {
      fetch(`/api/courses?studentId=${user.id}`)
        .then((res) => res.json())
        .then(setCourses)
        .catch((error) => console.error('Failed to fetch courses:', error))
    }
  }, [user?.id])

  // Refresh courses when enrolledCourses change (e.g., after lesson completion)
  useEffect(() => {
    if (user?.id && enrolledCourses.length > 0) {
      fetch(`/api/courses?studentId=${user.id}`)
        .then((res) => res.json())
        .then(setCourses)
        .catch((error) => console.error('Failed to refresh courses:', error))
    }
  }, [enrolledCourses, user?.id])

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

    const handleBackgroundChange = (value: "default" | "pokemon" | "nature" | "taylor" | "accessible") => {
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

  const handleCancelUnenroll = () => {
    setConfirmDialogOpen(false)
    setCourseToUnenroll(null)
  }

  const handleUnenrollClick = (courseId: string, courseTitle: string, e: React.MouseEvent) => {
    e.preventDefault() // Prevent navigation
    e.stopPropagation()
    setCourseToUnenroll({ id: courseId, title: courseTitle })
    setConfirmDialogOpen(true)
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
                {activeTab === "report" ? "My Reports" : "Welcome Back, " + (user?.firstName || "Student") + "!"}
              </h1>
              <p className="text-lg text-muted-foreground">
                {activeTab === "report" 
                  ? "Track your academic progress and upcoming assignments" 
                  : "Continue your learning journey with SwiftLearn"
                }
              </p>
            </div>

            {/* Toggle aligned right */}
            <ThemeToggle />
          </div>

          {activeTab === "report" ? (
            <StudentReports />
          ) : (
            <>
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
            </>
          )}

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