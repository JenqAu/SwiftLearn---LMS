"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { LessonTimeslotSelector } from "@/components/student/lesson-timeslot-selector"
import { useAuth } from "@/lib/auth-context"
import { FileText, BookOpen, Clock, Award, Calendar, MapPin, Globe, Users, AlertCircle, CheckCircle } from "lucide-react"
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
  classroomId?: string
  startTime?: string
  endTime?: string
  classroomDetails?: {
    name: string
    type: string
    location?: string
    link?: string
  }
}

function StudentLessonsContent() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("my-lessons")
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [timeslotSelectorOpen, setTimeslotSelectorOpen] = useState(false)
  const [selectedLessonForTimeslot, setSelectedLessonForTimeslot] = useState<{id: string, title: string, courseId: string} | null>(null)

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
      
      // Filter to only show published lessons
      const publishedLessons = lessonsData.filter((lesson: any) => lesson.status === "published")

      // Get course information for each lesson
      const courseIds = [...new Set(publishedLessons.map((lesson: any) => lesson.courseId))]
      const coursesRes = await fetch(`/api/courses?ids=${courseIds.join(',')}`)
      const coursesData = await coursesRes.json()

      // Create course lookup map
      const courseMap = coursesData.reduce((acc: any, course: any) => {
        acc[course.id] = course
        return acc
      }, {})

      // Combine lesson data with enrollment data and course info
      const enrichedLessons = publishedLessons.map((lesson: any) => {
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
          enrolledAt: enrollment?.enrolledAt || new Date().toISOString(),
          classroomId: enrollment?.classroomId,
          startTime: enrollment?.startTime,
          endTime: enrollment?.endTime,
          classroomDetails: enrollment?.classroomDetails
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

  const handleSelectTimeslot = (lesson: Lesson) => {
    setSelectedLessonForTimeslot({ id: lesson.id, title: lesson.title, courseId: lesson.courseId })
    setTimeslotSelectorOpen(true)
  }

  const handleTimeslotEnrolled = () => {
    // Refresh lessons after successful enrollment
    fetchLessons()
  }

  const getStatusColor = (status: string) => {
    // Check if accessible theme is active
    const isAccessible = document.body.classList.contains('theme-accessible')

    if (isAccessible) {
      // Use monochrome colors for accessibility
      switch (status) {
        case "completed":
          return "bg-gray-800 text-white border-gray-800"
        case "enrolled":
          return "bg-gray-600 text-white border-gray-600"
        case "dropped":
          return "bg-gray-900 text-white border-gray-900"
        default:
          return "bg-gray-500 text-white border-gray-500"
      }
    }

    // Default theme colors
    switch (status) {
      case "completed":
        return "bg-green-600 text-white border-green-600"
      case "enrolled":
        return "bg-blue-600 text-white border-blue-600"
      case "dropped":
        return "bg-red-600 text-white border-red-600"
      default:
        return "bg-gray-600 text-white border-gray-600"
    }
  }

  const formatDate = (dateString: string) => {
    const dayOfWeek = new Date(dateString).toLocaleDateString('en-US', { weekday: 'long' })
    return `Every ${dayOfWeek}`
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  return (
    <div className="min-h-screen flex">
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
                <Card
                  key={lesson.id}
                  className="cursor-pointer transition-all duration-200 hover:shadow-lg"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{lesson.title}</CardTitle>
                      <Badge className={getStatusColor(lesson.status)}>
                        {lesson.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-sm text-muted-foreground">Unit: {lesson.id}</span>
                      <Badge variant="outline" className="text-xs">
                        {lesson.credits} Credits
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Course: {lesson.courseTitle}
                    </p>
                    {/* Show classroom information if enrolled with timeslot */}
                    {lesson.classroomId && lesson.startTime && lesson.endTime && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-primary">
                        <MapPin className="w-4 h-4" />
                        <span className="font-medium">
                          {lesson.classroomDetails?.type === "Online"
                            ? (lesson.classroomDetails?.link || "Online Classroom")
                            : (lesson.classroomDetails?.location || "Physical Classroom")
                          }
                        </span>
                        <span className="text-muted-foreground">
                          Every {new Date(lesson.startTime).toLocaleDateString('en-US', { weekday: 'long' })} at{' '}
                          {new Date(lesson.startTime).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })} - {' '}
                          {new Date(lesson.endTime).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {lesson.description}
                    </p>
                    <div className="space-y-2 mb-3">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{lesson.estimatedEffortPerWeek}h/week</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span>Enrolled: {formatDate(lesson.enrolledAt)}</span>
                      </div>
                    </div>

                    {/* Progress section */}
                    <div className="mb-3">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span>Progress</span>
                        <span>{lesson.progress}%</span>
                      </div>
                      <Progress value={lesson.progress} className="h-2" />

                      {lesson.progress === 100 ? (
                        <div className={`flex items-center gap-2 mt-2 text-sm ${document.body.classList.contains('theme-accessible') ? 'text-gray-700' : 'text-green-400'}`}>
                          <CheckCircle className="w-4 h-4" />
                          Completed
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          In Progress
                        </div>
                      )}
                    </div>

                    {/* Timeslot Information - only show if no classroom assigned */}
                    {!lesson.classroomId && (
                      <div className="border-t pt-3 mt-3">
                        <div className={`flex items-center gap-2 text-sm mb-2 ${document.body.classList.contains('theme-accessible') ? 'text-gray-600' : 'text-orange-400'}`}>
                          <AlertCircle className="w-4 h-4" />
                          <span>No classroom timeslot selected</span>
                        </div>
                        <Button
                          onClick={() => handleSelectTimeslot(lesson)}
                          size="sm"
                          className="w-full"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          Enroll in a Classroom
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Timeslot Selector */}
      {selectedLessonForTimeslot && (
        <LessonTimeslotSelector
          isOpen={timeslotSelectorOpen}
          onClose={() => {
            setTimeslotSelectorOpen(false)
            setSelectedLessonForTimeslot(null)
          }}
          lessonId={selectedLessonForTimeslot.id}
          lessonTitle={selectedLessonForTimeslot.title}
          courseId={selectedLessonForTimeslot.courseId}
          onEnrolled={handleTimeslotEnrolled}
        />
      )}
    </div>
  )
}

export default function StudentLessonsPage() {
  return <StudentLessonsContent />
}