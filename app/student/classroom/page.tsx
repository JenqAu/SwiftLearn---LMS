"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useAuth } from "@/lib/auth-context"
import { MapPin, Users, BookOpen, Globe, Monitor } from "lucide-react"
import Link from "next/link"

interface Classroom {
  id: string
  name: string
  type: "Physical" | "Online"
  location?: string
  link?: string
  enrolledStudents: string[]
  allocatedLessons: string[]
  supervisor: string
  capacity: number
  description?: string
  allocations?: any[] // New field for classroom allocations
}

interface Lesson {
  id: string
  title: string
  description: string
  courseId: string
  allocatedClassrooms?: string[]
}

function StudentClassroomContent() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("my-classrooms")
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [lessons, setLessons] = useState<Record<string, Lesson[]>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user?.id) {
      fetchStudentClassrooms()
    }
  }, [user?.id])

  const fetchStudentClassrooms = async () => {
    try {
      setLoading(true)

      // First, get student's enrolled lessons
      const enrolledLessonsRes = await fetch(`/api/student-lesson-enrollments?studentId=${user?.id}`)
      const enrolledLessonsData = await enrolledLessonsRes.json()

      if (!enrolledLessonsData || enrolledLessonsData.length === 0) {
        setLoading(false)
        return
      }

      // Extract lesson IDs the student is enrolled in
      const enrolledLessonIds = enrolledLessonsData.map((enrollment: any) => enrollment.lessonId)

      // Get lesson details for enrolled lessons
      const lessonsRes = await fetch(`/api/lessons?ids=${enrolledLessonIds.join(',')}`)
      const lessonsData = await lessonsRes.json()
      
      // Filter to only show published lessons
      const publishedLessons = lessonsData.filter((lesson: any) => lesson.status === "published")

      // For each enrolled lesson, get classroom allocations
      const classroomAllocationsPromises = enrolledLessonIds.map((lessonId: string) =>
        fetch(`/api/lesson-classroom?lessonId=${lessonId}`).then(res => res.json())
      )

      const classroomAllocationsArrays = await Promise.all(classroomAllocationsPromises)
      const allAllocations = classroomAllocationsArrays.flat()

      // Group allocations by classroom
      const classroomMap: Record<string, any[]> = {}
      allAllocations.forEach((allocation: any) => {
        const classroomId = allocation.classroomId
        if (!classroomMap[classroomId]) {
          classroomMap[classroomId] = []
        }
        classroomMap[classroomId].push({
          ...allocation,
          lesson: publishedLessons.find((l: any) => l.id === allocation.lessonId)
        })
      })

      // Get unique classroom IDs
      const classroomIds = Object.keys(classroomMap)
      if (classroomIds.length === 0) {
        setLoading(false)
        return
      }

      // Fetch classroom details
      const classroomsRes = await fetch('/api/classrooms')
      const allClassrooms = await classroomsRes.json()

      // Filter classrooms that have the student's enrolled lessons
      const studentClassrooms = allClassrooms.filter((classroom: Classroom) =>
        classroomIds.includes(classroom.id)
      )

      // Add allocation details to classrooms
      const classroomsWithAllocations = studentClassrooms.map((classroom: Classroom) => ({
        ...classroom,
        allocations: classroomMap[classroom.id] || []
      }))

      setClassrooms(classroomsWithAllocations)
      setLessons(classroomMap)

    } catch (error) {
      console.error('Failed to fetch student classrooms:', error)
    } finally {
      setLoading(false)
    }
  }

  const getClassroomCoursesDisplay = (classroom: Classroom) => {
    const allocations = classroom.allocations || []
    if (allocations.length === 0) {
      return "No lessons scheduled"
    }

    // Get unique lesson titles
    const lessonTitles = new Set<string>()
    allocations.forEach(allocation => {
      if (allocation.lesson?.title) {
        lessonTitles.add(allocation.lesson.title)
      }
    })

    const lessonCount = lessonTitles.size
    return `${lessonCount} lesson${lessonCount !== 1 ? 's' : ''} scheduled`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
        <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your classrooms...</p>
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
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">My Classrooms</h1>
              <p className="text-muted-foreground">Access your enrolled classroom sessions</p>
            </div>
          </div>

          {classrooms.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <BookOpen className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No classrooms yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  You don't have any enrolled lessons allocated to classrooms yet.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {classrooms.map((classroom) => (
                <Card key={classroom.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{classroom.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {getClassroomCoursesDisplay(classroom)}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline">
                        {classroom.type}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3 text-sm">
                      {/* Location/Type Info */}
                      {classroom.type === "Physical" && classroom.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span>{classroom.location}</span>
                        </div>
                      )}
                      {classroom.type === "Online" && (
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-muted-foreground" />
                          <span>Online Classroom</span>
                        </div>
                      )}

                      {/* Supervisor and Capacity */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <span className="truncate">Supervisor: {classroom.supervisor}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <span>{classroom.enrolledStudents.length}/{classroom.capacity} students</span>
                        </div>
                      </div>

                      {/* Scheduled Lessons */}
                      {classroom.allocations && classroom.allocations.length > 0 && (
                        <div className="space-y-2">
                          <div className="text-sm font-medium text-foreground">Scheduled Sessions:</div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {classroom.allocations.slice(0, 2).map((allocation: any, index: number) => {
                              const startTime = new Date(allocation.startTime)
                              const endTime = new Date(allocation.endTime)
                              
                              return (
                                <div key={index} className="text-xs bg-blue-50 border border-blue-200 rounded p-2 space-y-1">
                                  <div className="font-medium text-blue-900">{allocation.lesson?.title || 'Unknown Lesson'}</div>
                                  
                                  {/* Start Date */}
                                  <div className="flex items-center gap-1 text-blue-700">
                                    <span className="text-xs">📅</span>
                                    <span className="text-xs">
                                      {startTime.toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'short', 
                                        day: 'numeric'
                                      })}
                                    </span>
                                  </div>

                                  {/* Duration */}
                                  <div className="flex items-center gap-1 text-blue-700">
                                    <span className="text-xs">⏱</span>
                                    <span className="text-xs">{allocation.durationWeeks || 2} weeks</span>
                                  </div>

                                  {/* Time */}
                                  <div className="flex items-center gap-1 text-blue-700">
                                    <span className="text-xs">🕓</span>
                                    <span className="text-xs">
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
                                </div>
                              )
                            })}
                            {classroom.allocations.length > 2 && (
                              <div className="text-xs text-muted-foreground text-center">
                                +{classroom.allocations.length - 2} more sessions
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {classroom.description && (
                      <p className="text-sm text-muted-foreground border-t pt-2">
                        {classroom.description}
                      </p>
                    )}

                    {/* View Details Button */}
                    <div className="pt-3 border-t">
                      <Button asChild className="w-full">
                        <Link href={`/student/classroom/${classroom.id}`}>
                          <BookOpen className="w-4 h-4 mr-2" />
                          View Classroom
                        </Link>
                      </Button>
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

export default function StudentClassroomPage() {
  return <StudentClassroomContent />
}
