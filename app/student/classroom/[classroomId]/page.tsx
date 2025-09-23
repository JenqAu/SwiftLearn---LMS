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
  type: "online" | "physical"
  location?: string
  supervisor: string
  duration: number
  startDate: string
  endDate: string
  status: "active" | "inactive" | "completed"
  maxCapacity: number
  description?: string
  allocatedLessons: string[]
  enrolledStudents: string[]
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

      // Get lesson details for enrolled lessons
      const lessonsRes = await fetch(`/api/lessons?ids=${enrolledLessonIds.join(',')}`)
      const lessonsData = await lessonsRes.json()

      // Filter lessons that are allocated to this classroom
      const classroomLessons = lessonsData.filter((lesson: any) =>
        lesson.allocatedClassrooms && lesson.allocatedClassrooms.includes(classroomId)
      )

      if (classroomLessons.length === 0) {
        setError("You don't have any enrolled lessons allocated to this classroom")
        setLoading(false)
        return
      }

      // Fetch classroom details
      const classroomRes = await fetch(`/api/classrooms`)
      const allClassrooms = await classroomRes.json()
      const foundClassroom = allClassrooms.find((c: Classroom) => c.id === classroomId)

      if (!foundClassroom) {
        setError("Classroom not found")
        setLoading(false)
        return
      }

      setClassroom(foundClassroom)

      // Set only the student's enrolled lessons that are allocated to this classroom
      setLessons(classroomLessons)

    } catch (error) {
      console.error('Failed to fetch classroom details:', error)
      setError("Failed to load classroom details")
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200"
      case "inactive":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "completed":
        return "bg-gray-100 text-gray-800 border-gray-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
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
                    <Badge className={getStatusColor(classroom.status)}>
                      {classroom.status}
                    </Badge>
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
                      <Clock className="w-4 h-4 text-primary" />
                      <span>{classroom.duration} weeks</span>
                    </div>
                    <div className="flex items-center gap-2 text-base text-muted-foreground">
                      <Calendar className="w-4 h-4 text-primary" />
                      <span>{formatDate(classroom.startDate)} - {formatDate(classroom.endDate)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {classroom.location && (
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span className="text-base">{classroom.location}</span>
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