"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useAuth } from "@/lib/auth-context"
import { MapPin, Calendar, Users, Clock, ArrowLeft, BookOpen, Award, Info } from "lucide-react"

interface Classroom {
  id: string
  name: string
  type: "Online" | "Physical"
  location?: string
  link?: string
  supervisor: string
  capacity: number
  description?: string
  allocatedLessons: string[]
  enrolledStudents: string[]
  allocations?: any[] // New field for classroom allocations
}

interface Lesson {
  id: string
  title: string
  description: string
  objective: string
  credits: number
  status: "draft" | "published"
  courseId: string
  designer: string
  estimatedEffortPerWeek: number
  allocations?: any[] // Add allocations field
}

function StudentClassroomDetailContent() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("my-classrooms")
  const [classroom, setClassroom] = useState<Classroom | null>(null)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const classroomId = params?.classroomId as string

  useEffect(() => {
    if (user?.id && classroomId) {
      fetchClassroomDetails()
    }
  }, [user?.id, classroomId])

  const fetchClassroomDetails = async () => {
    try {
      setLoading(true)
      setError(null)

      // First, check if the student has access to this classroom
      // by verifying they have enrolled lessons allocated to this classroom
      const enrolledLessonsRes = await fetch(`/api/student-lesson-enrollments?studentId=${user?.id}`)
      const enrolledLessonsData = await enrolledLessonsRes.json()

      if (!enrolledLessonsData || enrolledLessonsData.length === 0) {
        setError("You don't have any enrolled lessons")
        setLoading(false)
        return
      }

      // Extract lesson IDs the student is enrolled in
      const enrolledLessonIds = enrolledLessonsData.map((enrollment: any) => enrollment.lessonId)

      // Get classroom allocations for enrolled lessons
      const allocationsPromises = enrolledLessonIds.map((lessonId: string) =>
        fetch(`/api/lesson-classroom?lessonId=${lessonId}`).then(res => res.json())
      )

      const allocationsArrays = await Promise.all(allocationsPromises)
      const allAllocations = allocationsArrays.flat()

      // Filter allocations for this specific classroom
      const classroomAllocations = allAllocations.filter((allocation: any) =>
        allocation.classroomId === classroomId
      )

      if (classroomAllocations.length === 0) {
        setError("You don't have any enrolled lessons allocated to this classroom")
        setLoading(false)
        return
      }

      // Get unique lesson IDs from allocations
      const allocatedLessonIds = [...new Set(classroomAllocations.map((alloc: any) => alloc.lessonId))]

      // Get lesson details for allocated lessons
      const lessonsRes = await fetch(`/api/lessons?ids=${allocatedLessonIds.join(',')}`)
      const lessonsData = await lessonsRes.json()
      
      // Filter to only show published lessons
      const publishedLessons = lessonsData.filter((lesson: any) => lesson.status === "published")

      // Fetch classroom details
      const classroomRes = await fetch(`/api/classrooms`)
      const allClassrooms = await classroomRes.json()
      const foundClassroom = allClassrooms.find((c: Classroom) => c.id === classroomId)

      if (!foundClassroom) {
        setError("Classroom not found")
        setLoading(false)
        return
      }

      // Add allocations to classroom
      const classroomWithAllocations = {
        ...foundClassroom,
        allocations: classroomAllocations
      }

      setClassroom(classroomWithAllocations)

      // Set lessons with allocation information (only published lessons)
      const lessonsWithAllocations = publishedLessons.map((lesson: any) => ({
        ...lesson,
        allocations: classroomAllocations.filter((alloc: any) => alloc.lessonId === lesson.id)
      }))

      setLessons(lessonsWithAllocations)

    } catch (error) {
      console.error('Failed to fetch classroom details:', error)
      setError("Failed to load classroom details")
    } finally {
      setLoading(false)
    }
  }

  const getLessonStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-green-100 text-green-800"
      case "draft":
        return "bg-orange-100 text-orange-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
        <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading classroom details...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !classroom) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
        <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1">
          <div className="container mx-auto px-4 py-8">
            <div className="mb-8">
              <Button
                variant="outline"
                onClick={() => router.push('/student/classroom')}
                className="flex items-center gap-2 hover:bg-primary/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to My Classrooms
              </Button>
            </div>
            <div className="text-center py-16">
              <div className="text-red-500 text-xl font-semibold mb-2">Access Denied</div>
              <p className="text-muted-foreground">{error || "Classroom not found"}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Back Button */}
          <div className="mb-8">
            <Button
              variant="outline"
              onClick={() => router.push('/student/classroom')}
              className="flex items-center gap-2 hover:bg-primary/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to My Classrooms
            </Button>
          </div>

          {/* Classroom Header */}
          <Card className="mb-8 shadow-lg border-primary/30 border-2">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle className="text-3xl flex items-center gap-3">
                    <BookOpen className="w-8 h-8 text-primary" />
                    {classroom.name}
                    <Badge variant="outline">
                      {classroom.type}
                    </Badge>
                  </CardTitle>
                  <div className="flex flex-wrap gap-4 mt-3">
                    <div className="flex items-center gap-2 text-base text-muted-foreground">
                      <Info className="w-4 h-4 text-primary" />
                      <span>Classroom ID: {classroom.id}</span>
                    </div>
                    <div className="flex items-center gap-2 text-base text-muted-foreground">
                      <Users className="w-4 h-4 text-primary" />
                      <span>Supervisor: {classroom.supervisor}</span>
                    </div>
                    <div className="flex items-center gap-2 text-base text-muted-foreground">
                      <Users className="w-4 h-4 text-primary" />
                      <span>Capacity: {classroom.enrolledStudents.length}/{classroom.capacity}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {classroom.type === "Physical" && classroom.location && (
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span className="text-base">{classroom.location}</span>
                </div>
              )}
              {classroom.type === "Online" && classroom.link && (
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-base">Meeting Link: <a href={classroom.link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{classroom.link}</a></span>
                </div>
              )}
              <div className="text-lg text-muted-foreground mt-2">{classroom.description}</div>
            </CardContent>
          </Card>

          {/* Lessons Section */}
          <div>
            <h2 className="text-3xl font-extrabold mb-6 flex items-center gap-3 text-primary">
              <BookOpen className="w-8 h-8" />
              My Enrolled Lessons
              <span className="ml-3 text-lg font-semibold text-muted-foreground">
                ({lessons.length} lesson{lessons.length !== 1 ? 's' : ''} in this classroom)
              </span>
            </h2>

            {lessons.length === 0 ? (
              <div className="text-center text-muted-foreground py-16 text-xl font-semibold">
                You don't have any enrolled lessons allocated to this classroom.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {lessons.map((lesson) => (
                  <Card key={lesson.id} className="hover:shadow-2xl border-primary/30 border-2 transition-shadow bg-gradient-to-br from-white to-primary/5">
                    <CardHeader>
                      <CardTitle className="text-2xl flex items-center gap-3 font-bold text-foreground">
                        <BookOpen className="w-6 h-6 text-primary" />
                        {lesson.title}
                        <Badge className={getLessonStatusColor(lesson.status)}>
                          {lesson.status.charAt(0).toUpperCase() + lesson.status.slice(1)}
                        </Badge>
                      </CardTitle>
                      <div className="flex flex-wrap gap-3 mt-3">
                        <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                          Unit: {lesson.id}
                        </span>
                        <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                          Credits: <span className="font-bold">{lesson.credits}</span>
                        </span>
                        <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                          Designer: {lesson.designer}
                        </span>
                        <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                          Effort: {lesson.estimatedEffortPerWeek}h/week
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-base text-foreground mb-3">
                        <span className="font-semibold text-primary">Objective:</span> {lesson.objective}
                      </div>
                      <div className="text-base text-foreground mb-3">
                        <span className="font-semibold text-primary">Description:</span> {lesson.description}
                      </div>
                      
                      {/* Show scheduling information */}
                      {lesson.allocations && lesson.allocations.length > 0 && (
                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                          <div className="text-sm font-medium text-blue-900 mb-2">Enrolled Schedule</div>
                          
                          {lesson.allocations.map((allocation: any, index: number) => {
                            const startTime = new Date(allocation.startTime)
                            const endTime = new Date(allocation.endTime)
                            
                            // Get enrollment count for this specific timeslot
                            const enrollmentCount = allocation.currentEnrollments || 1 // Default to 1 if not available
                            const maxCapacity = classroom.capacity || 30
                            
                            return (
                              <div key={index} className="bg-white p-3 rounded border border-blue-100 space-y-2">
                                {/* Classroom */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">📍</span>
                                  <span className="text-blue-700 font-medium">Classroom:</span>
                                  <span className="text-blue-800">{classroom.name}</span>
                                </div>

                                {/* Location */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">🏫</span>
                                  <span className="text-blue-700 font-medium">Location:</span>
                                  <span className="text-blue-800">
                                    {classroom.type === "Online"
                                      ? (classroom.link || "Online Classroom")
                                      : (classroom.location || "Physical Classroom")
                                    }
                                  </span>
                                </div>

                                {/* Start Date */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">📅</span>
                                  <span className="text-blue-700 font-medium">Start Date:</span>
                                  <span className="text-blue-800">
                                    {startTime.toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short', 
                                      day: 'numeric'
                                    })}
                                  </span>
                                </div>

                                {/* Duration */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">⏱</span>
                                  <span className="text-blue-700 font-medium">Duration:</span>
                                  <span className="text-blue-800">{allocation.durationWeeks || 2} weeks</span>
                                </div>

                                {/* Time */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">🕓</span>
                                  <span className="text-blue-700 font-medium">Time:</span>
                                  <span className="text-blue-800">
                                    {startTime.toLocaleTimeString('en-US', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true
                                    })} - {endTime.toLocaleTimeString('en-US', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true
                                    })}
                                  </span>
                                </div>

                                {/* Enrolled Count */}
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="text-blue-700">👥</span>
                                  <span className="text-blue-700 font-medium">Enrolled:</span>
                                  <span className={`text-blue-800 ${enrollmentCount >= maxCapacity ? 'text-red-600 font-medium' : ''}`}>
                                    {enrollmentCount} / {maxCapacity} students
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StudentClassroomDetailPage() {
  return <StudentClassroomDetailContent />
}