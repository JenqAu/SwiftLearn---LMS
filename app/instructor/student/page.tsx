"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Users, BookOpen, Award, TrendingUp, Mail, IdCard } from "lucide-react"
import { RouteGuard } from "@/components/auth/route-guard"
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar"
import { useAuth } from "@/lib/auth-context"
import { useState, useEffect } from "react"
import { ThemeToggle } from "@/components/theme-toggle"

interface StudentWithProgress {
  id: string
  email: string
  firstName: string
  lastName: string
  title?: string
  enrolledCourses: {
    id: string
    title: string
    totalCredit: number
    completedLessons?: number
    totalLessons?: number
    progress?: number
  }[]
}

function InstructorStudentsContent() {
  const [activeTab, setActiveTab] = useState("student")
  const { user } = useAuth()
  const [students, setStudents] = useState<StudentWithProgress[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStudentsData = async () => {
      try {
        // Fetch all users with role 'student'
        const usersRes = await fetch('/api/users?role=student')
        const allStudents = await usersRes.json()

        // Fetch all courses to get enrollment data
        const coursesRes = await fetch('/api/instructor-courses')
        const allCourses = await coursesRes.json()

        // Build student data with their enrolled courses
        const studentsWithProgress = allStudents
          .filter((student: any) => student.id) // Filter out students without IDs
          .filter((student: any, index: number, array: any[]) => 
            array.findIndex(s => s.id === student.id) === index // Remove duplicates
          )
          .map((student: any) => {
            const enrolledCourses = allCourses
              .filter((course: any) => course.studentsEnrolled?.includes(student.id))
              .map((course: any) => ({
                id: course.id,
                title: course.title,
                totalCredit: course.totalCredit || 0,
                totalLessons: course.lessons?.length || 0,
                completedLessons: 0, // This would come from lesson enrollment tracking
                progress: 0 // Calculate based on completed lessons
              }))

            return {
              id: student.id,
              email: student.email,
              firstName: student.firstName,
              lastName: student.lastName,
              title: student.title,
              enrolledCourses
            }
          })

        console.log(`Loaded ${studentsWithProgress.length} students`)
        setStudents(studentsWithProgress)
      } catch (error) {
        console.error('Failed to fetch students:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStudentsData()
  }, [])

  const getInitials = (firstName?: string, lastName?: string, email?: string) => {
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
    }
    return email?.charAt(0).toUpperCase() || "S"
  }

  const getAvatarColor = (email: string) => {
    const isAccessible = document.body.classList.contains('theme-accessible')
    
    if (isAccessible) {
      const hash = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
      const grayValues = [107, 115, 156]
      const index = hash % grayValues.length
      return `rgb(${grayValues[index]}, ${grayValues[index]}, ${grayValues[index]})`
    }
    
    const hash = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const hue = hash % 360
    return `hsl(${hue}, 70%, 50%)`
  }

  const calculateOverallProgress = (courses: StudentWithProgress['enrolledCourses']) => {
    if (courses.length === 0) return 0
    const totalProgress = courses.reduce((sum, course) => sum + (course.progress || 0), 0)
    return Math.round(totalProgress / courses.length)
  }

  return (
    <div className="min-h-screen bg-background flex">
      <InstructorSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 ml-64">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">
                Students Overview
              </h1>
              <p className="text-lg text-muted-foreground">
                Monitor student progress and course enrollments
              </p>
            </div>
            <ThemeToggle />
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card key="total-students">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  Total Students
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{students.length}</div>
              </CardContent>
            </Card>

            <Card key="active-enrollments">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  Active Enrollments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {students.reduce((sum, s) => sum + s.enrolledCourses.length, 0)}
                </div>
              </CardContent>
            </Card>

            <Card key="avg-progress">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Avg Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {students.length > 0
                    ? Math.round(
                        students.reduce((sum, s) => sum + calculateOverallProgress(s.enrolledCourses), 0) /
                          students.length
                      )
                    : 0}%
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Students List */}
          {loading ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">Loading students...</p>
              </CardContent>
            </Card>
          ) : students.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No students found in the system.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {students.map((student) => (
                <Card key={student.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-6">
                      {/* Student Avatar and Basic Info */}
                      <div className="flex-shrink-0">
                        <Avatar className="w-16 h-16 border-2 border-primary/20">
                          <AvatarImage src="" alt={`${student.firstName} ${student.lastName}`} />
                          <AvatarFallback 
                            className="text-xl font-bold text-white"
                            style={{ backgroundColor: getAvatarColor(student.email) }}
                          >
                            {getInitials(student.firstName, student.lastName, student.email)}
                          </AvatarFallback>
                        </Avatar>
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Student Name and Email */}
                        <div className="mb-4">
                          <h3 className="text-xl font-semibold text-foreground mb-1">
                            {student.title && <span className="text-muted-foreground mr-1">{student.title}</span>}
                            {student.firstName} {student.lastName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Mail className="w-4 h-4" />
                              <span>{student.email}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <IdCard className="w-4 h-4" />
                              <span className="font-mono">{student.id}</span>
                            </div>
                          </div>
                        </div>

                        {/* Enrolled Courses */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-medium flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-primary" />
                              Enrolled Courses ({student.enrolledCourses.length})
                            </h4>
                            {student.enrolledCourses.length > 0 && (
                              <div className="text-sm text-muted-foreground">
                                Overall Progress: {calculateOverallProgress(student.enrolledCourses)}%
                              </div>
                            )}
                          </div>

                          {student.enrolledCourses.length === 0 ? (
                            <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground italic">
                              Not enrolled in any courses yet
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {student.enrolledCourses.map((course) => (
                                <div 
                                  key={course.id} 
                                  className="p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                      <div className="font-medium text-foreground mb-1">{course.title}</div>
                                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                          <Award className="w-3 h-3" />
                                          <span>{course.totalCredit} credits</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <BookOpen className="w-3 h-3" />
                                          <span>{course.completedLessons || 0}/{course.totalLessons} lessons</span>
                                        </div>
                                      </div>
                                    </div>
                                    <Badge variant={course.progress === 100 ? "default" : "secondary"}>
                                      {course.progress || 0}%
                                    </Badge>
                                  </div>
                                  <Progress value={course.progress || 0} className="h-2" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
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

export default function InstructorStudentsPage() {
  return (
    <RouteGuard allowedRoles={["instructor"]}>
      <InstructorStudentsContent />
    </RouteGuard>
  )
}
