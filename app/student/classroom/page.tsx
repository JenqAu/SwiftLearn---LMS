"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useAuth } from "@/lib/auth-context"
import { MapPin, Calendar, Users, Clock } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"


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
  enrolledStudentsCount?: number // Add this field for calculated count
  enrolledLessonsCount?: number // Add this to track student's enrolled lessons in this classroom
}

function StudentClassroomContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("my-classrooms")
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id) {
      fetchClassrooms()
    }
  }, [user?.id])

  const fetchClassrooms = async () => {
    try {
      setLoading(true)
      // First, get all lessons the student is enrolled in
      const enrolledLessonsRes = await fetch(`/api/student-lesson-enrollments?studentId=${user?.id}`)
      const enrolledLessonsData = await enrolledLessonsRes.json()

      if (!enrolledLessonsData || enrolledLessonsData.length === 0) {
        setClassrooms([])
        setLoading(false)
        return
      }

      // Extract lesson IDs
      const lessonIds = enrolledLessonsData.map((enrollment: any) => enrollment.lessonId)

      // Get lesson details to find allocated classrooms
      const lessonsRes = await fetch(`/api/lessons?ids=${lessonIds.join(',')}`)
      const lessonsData = await lessonsRes.json()

      // Collect all unique classroom IDs from allocated lessons
      const classroomIds = new Set<string>()
      lessonsData.forEach((lesson: any) => {
        if (lesson.allocatedClassrooms && Array.isArray(lesson.allocatedClassrooms)) {
          lesson.allocatedClassrooms.forEach((classroomId: string) => {
            classroomIds.add(classroomId)
          })
        }
      })

      if (classroomIds.size === 0) {
        setClassrooms([])
        setLoading(false)
        return
      }

      // Fetch classroom details
      const classroomsRes = await fetch('/api/classrooms')
      const allClassrooms = await classroomsRes.json()

      // Filter classrooms that the student is allocated to and add enrolled lesson count
      const studentClassrooms = allClassrooms
        .filter((classroom: Classroom) => classroomIds.has(classroom.id))
        .map((classroom: Classroom) => {
          // Count how many of the student's enrolled lessons are allocated to this classroom
          const enrolledLessonsInClassroom = lessonsData.filter((lesson: any) =>
            lesson.allocatedClassrooms && lesson.allocatedClassrooms.includes(classroom.id)
          ).length

          return {
            ...classroom,
            enrolledLessonsCount: enrolledLessonsInClassroom
          }
        })
        // Only show classrooms with at least one enrolled lesson
  .filter((classroom: Classroom) => (classroom.enrolledLessonsCount ?? 0) > 0)

      setClassrooms(studentClassrooms)
    } catch (error) {
      console.error('Failed to fetch classrooms:', error)
      setClassrooms([])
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const handleClassroomClick = (classroomId: string) => {
    router.push(`/student/classroom/${classroomId}`)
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
                My Classrooms
              </h1>
              <p className="text-lg text-muted-foreground">
                Classrooms allocated to your enrolled lessons
              </p>
            </div>

            {/* Toggle aligned right */}
            <ThemeToggle />
          </div>


          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your classrooms...</p>
            </div>
          ) : classrooms.length === 0 ? (
            <div className="text-center py-16">
              <MapPin className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No Classrooms Allocated</h3>
              <p className="text-muted-foreground">
                You don't have any classrooms allocated to your enrolled lessons yet.
                <br />
                Instructors will allocate lessons to classrooms, and you'll see them here.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classrooms.map((classroom) => (
                <Card
                  key={classroom.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleClassroomClick(classroom.id)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-2">{classroom.name}</CardTitle>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getStatusColor(classroom.status)}>
                            {classroom.status}
                          </Badge>
                          <Badge variant="outline">
                            {classroom.type}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {classroom.location && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        <span>{classroom.location}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span>Supervisor: {classroom.supervisor}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(classroom.startDate)} - {formatDate(classroom.endDate)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{classroom.duration} weeks</span>
                    </div>

                    <div className="pt-2 border-t">
                      <div className="text-sm text-muted-foreground">
                        {classroom.enrolledLessonsCount || 0} lesson{(classroom.enrolledLessonsCount || 0) !== 1 ? 's' : ''} allocated
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {classroom.enrolledStudentsCount || classroom.enrolledStudents.length}/{classroom.maxCapacity} students enrolled
                      </div>
                    </div>

                    {classroom.description && (
                      <div className="pt-2 border-t">
                        <p className="text-sm text-muted-foreground">{classroom.description}</p>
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
  )
}

export default function StudentClassroomPage() {
  return <StudentClassroomContent />
}