"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useAuth } from "@/lib/auth-context"
import { FileText, BookOpen, Clock, Award, Calendar } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"


interface Lesson {
  id: string
  title: string
  description: string
  courseId: string
  courseTitle?: string
  status: string
  credits: number
  estimatedEffortPerWeek: number
  progress: number
  enrolledAt: string
}

function StudentLessonsContent() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("my-lessons")
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id) {
      fetchLessons()
    }
  }, [user?.id])

  const fetchLessons = async () => {
    try {
      setLoading(true)
      // Get all lesson enrollments for the student
      const enrollmentsRes = await fetch(`/api/student-lesson-enrollments?studentId=${user?.id}`)
      const enrollments = await enrollmentsRes.json()

      if (!enrollments || enrollments.length === 0) {
        setLessons([])
        setLoading(false)
        return
      }

      // Extract lesson IDs
      const lessonIds = enrollments.map((enrollment: any) => enrollment.lessonId)

      // Get lesson details
      const lessonsRes = await fetch(`/api/lessons?ids=${lessonIds.join(',')}`)
      const lessonsData = await lessonsRes.json()

      // Get course information for each lesson
      const courseIds = [...new Set(lessonsData.map((lesson: any) => lesson.courseId))]
      const coursesRes = await fetch(`/api/courses?ids=${courseIds.join(',')}`)
      const coursesData = await coursesRes.json()

      // Create course lookup map
      const courseMap = coursesData.reduce((acc: any, course: any) => {
        acc[course.id] = course
        return acc
      }, {})

      // Combine lesson data with enrollment data and course info
      const enrichedLessons = lessonsData.map((lesson: any) => {
        const enrollment = enrollments.find((e: any) => e.lessonId === lesson.id)
        const course = courseMap[lesson.courseId]

        return {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          courseId: lesson.courseId,
          courseTitle: course?.title || "Unknown Course",
          status: enrollment?.status || "enrolled",
          credits: lesson.credits,
          estimatedEffortPerWeek: lesson.estimatedEffortPerWeek,
          progress: enrollment?.progress || 0,
          enrolledAt: enrollment?.enrolledAt || new Date().toISOString()
        }
      })

      setLessons(enrichedLessons)
    } catch (error) {
      console.error('Failed to fetch lessons:', error)
      setLessons([])
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200"
      case "enrolled":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "dropped":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header with toggle */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
                My Lessons
              </h1>
              <p className="text-lg text-muted-foreground">
                All lessons you're enrolled in
              </p>
            </div>
            <ThemeToggle />
          </div>

          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your lessons...</p>
            </div>
          ) : lessons.length === 0 ? (
            <div className="text-center py-16">
              <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No Lessons Enrolled</h3>
              <p className="text-muted-foreground">
                You haven't enrolled in any lessons yet.
                <br />
                Enroll in courses first, then select individual lessons to start learning.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lessons.map((lesson) => (
                <Card key={lesson.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-2">{lesson.title}</CardTitle>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getStatusColor(lesson.status)}>
                            {lesson.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Course: {lesson.courseTitle}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {lesson.description}
                    </p>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Award className="w-4 h-4" />
                      <span>{lesson.credits} credits</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{lesson.estimatedEffortPerWeek} hours/week</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>Enrolled: {formatDate(lesson.enrolledAt)}</span>
                    </div>

                    <div className="pt-2 border-t">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{lesson.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ width: `${lesson.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function StudentLessonsPage() {
  return <StudentLessonsContent />
}