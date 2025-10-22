"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { FileText, BookOpen, Clock, Award, Users, Edit, Trash2, AlertTriangle, Plus } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { EditLessonModal } from "./edit-lesson-modal"
import { CreateLessonModal } from "./create-lesson-modal-general"

interface Lesson {
  id: string
  title: string
  description: string
  objective?: string
  courseId: string
  courseTitle?: string
  status: "draft" | "published"
  credits: number
  estimatedEffortPerWeek: number
  designer: string
  allocatedClassrooms: number
  createdAt: string
  prerequisites?: string[]
  readingList?: string[]
  assignmentList?: string[]
}

export function MyLessons() {
  const { user } = useAuth()
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingLesson, setEditingLesson] = useState<any>(null)
  const [deletingLessonId, setDeletingLessonId] = useState<string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  useEffect(() => {
    if (user?.firstName && user?.lastName) {
      fetchLessons()
      fetchCourses()
    }
  }, [user?.firstName, user?.lastName])

  const fetchLessons = async () => {
    try {
      setLoading(true)
      // Use full name for designer filter
      const instructorFullName = (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : ""

      console.log("Fetching lessons with full name:", instructorFullName)
      const res = await fetch(`/api/lessons?designer=${encodeURIComponent(instructorFullName)}`)
      if (res.ok) {
        const lessonsData = await res.json()
        console.log("Found lessons:", lessonsData.length)

        if (lessonsData.length === 0) {
          setLessons([])
          setLoading(false)
          return
        }

        // Get course information for each lesson
        const courseIds = [...new Set(lessonsData.map((lesson: any) => lesson.courseId).filter(Boolean))]
        const coursesRes = await fetch(`/api/courses?ids=${courseIds.join(',')}`)
        const coursesData = await coursesRes.json()

        // Create course lookup map
        const courseMap = coursesData.reduce((acc: any, course: any) => {
          acc[course.id] = course
          return acc
        }, {})

        // For each lesson, get the classroom allocation count
        const allocationPromises = lessonsData.map((lesson: any) =>
          fetch(`/api/lesson-classroom?lessonId=${lesson.id}`).then(res => res.json())
        )
        
        const allocationArrays = await Promise.all(allocationPromises)
        
        // Create allocation count map
        const allocationCountMap: Record<string, number> = {}
        allocationArrays.forEach((allocations: any[], index: number) => {
          const lessonId = lessonsData[index].id
          allocationCountMap[lessonId] = allocations.length
        })

        // Enrich lessons with course information and allocation counts
        const enrichedLessons = lessonsData.map((lesson: any) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          objective: lesson.objective,
          courseId: lesson.courseId,
          courseTitle: lesson.courseId ? courseMap[lesson.courseId]?.title || "Unknown Course" : "Unassigned",
          status: lesson.status,
          credits: lesson.credits,
          estimatedEffortPerWeek: lesson.estimatedEffortPerWeek,
          designer: lesson.designer,
          allocatedClassrooms: allocationCountMap[lesson.id] || 0, // Use count instead of array
          createdAt: lesson.createdAt || new Date().toISOString(),
          prerequisites: lesson.prerequisites || [],
          readingList: lesson.readingList || [],
          assignmentList: lesson.assignmentList || []
        }))

        setLessons(enrichedLessons)
      } else {
        setLessons([])
      }
    } catch (error) {
      console.error('Failed to fetch lessons:', error)
      setLessons([])
    } finally {
      setLoading(false)
    }
  }

  const fetchCourses = async () => {
    try {
      const instructorFullName = (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : ""
      const res = await fetch(`/api/instructor-courses?director=${encodeURIComponent(instructorFullName)}`)
      if (res.ok) {
        const data = await res.json()
        setCourses(data)
      }
    } catch (error) {
      console.error('Failed to fetch courses:', error)
    }
  }

  const getStatusColor = (status: string) => {
    // Check if accessible theme is active
    const isAccessible = document.body.classList.contains('theme-accessible')

    if (isAccessible) {
      // Use monochrome colors for accessibility
      switch (status) {
        case "published":
          return "bg-gray-800 text-white border-gray-800"
        case "draft":
          return "bg-gray-600 text-white border-gray-600"
        default:
          return "bg-gray-500 text-white border-gray-500"
      }
    }

    // Default theme colors
    switch (status) {
      case "published":
        return "bg-green-100 text-green-800 border-green-200"
      case "draft":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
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

  const handleEditLesson = (lessonId: string) => {
    const lesson = lessons.find(l => l.id === lessonId)
    if (lesson) {
      setEditingLesson(lesson)
      setIsEditModalOpen(true)
    }
  }

  const handleUpdateLesson = async (updatedLessonData: any) => {
    try {
      const res = await fetch(`/api/lessons?id=${editingLesson.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedLessonData),
      })

      if (res.ok) {
        const updatedLesson = await res.json()
        // Update the lesson in the local state
        setLessons(prev => prev.map(lesson => {
          if (lesson.id === editingLesson.id) {
            const courseMap = courses.reduce((acc: any, course: any) => {
              acc[course.id] = course
              return acc
            }, {})

            return {
              ...lesson,
              title: updatedLesson.title,
              description: updatedLesson.description,
              objective: updatedLesson.objective,
              status: updatedLesson.status,
              credits: updatedLesson.credits,
              estimatedEffortPerWeek: updatedLesson.estimatedEffortPerWeek,
              courseId: updatedLesson.courseId,
              courseTitle: updatedLesson.courseId ? courseMap[updatedLesson.courseId]?.title || "Unknown Course" : "Unassigned",
              prerequisites: updatedLesson.prerequisites || [],
              readingList: updatedLesson.readingList || [],
              assignmentList: updatedLesson.assignmentList || []
            }
          }
          return lesson
        }))

        // Update course totalCredit if the lesson belongs to a course
        if (updatedLesson.courseId) {
          try {
            // Fetch all lessons for the course to calculate total credits
            const courseLessonsRes = await fetch(`/api/lessons?courseId=${updatedLesson.courseId}`)
            if (courseLessonsRes.ok) {
              const courseLessons = await courseLessonsRes.json()
              const totalCredit = courseLessons.reduce((sum: number, lesson: any) => sum + (lesson.credits || 0), 0)
              
              // Update the course's totalCredit
              await fetch(`/api/instructor-courses?id=${updatedLesson.courseId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ totalCredit }),
              })
            }
          } catch (error) {
            console.error("Error updating course totalCredit:", error)
          }
        }

        setIsEditModalOpen(false)
        setEditingLesson(null)
      } else {
        // Try to get error details from response
        let errorMessage = "Failed to update lesson"
        try {
          const errorData = await res.json()
          errorMessage = errorData.error || errorMessage
        } catch (e) {
          // If we can't parse the error response, use the status text
          errorMessage = `Failed to update lesson: ${res.status} ${res.statusText}`
        }
        console.error("Failed to update lesson:", errorMessage)
        alert(errorMessage)
      }
    } catch (error) {
      console.error("Error updating lesson:", error)
    }
  }

  const handleDeleteLesson = (lessonId: string) => {
    setDeletingLessonId(lessonId)
  }

  const confirmDeleteLesson = async () => {
    if (!deletingLessonId) return

    // Get the courseId before deleting
    const lessonToDelete = lessons.find(l => l.id === deletingLessonId)
    const courseId = lessonToDelete?.courseId

    try {
      const res = await fetch(`/api/lessons?id=${deletingLessonId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        setLessons(prev => prev.filter(lesson => lesson.id !== deletingLessonId))

        // Update course totalCredit if the lesson belonged to a course
        if (courseId) {
          try {
            // Fetch all remaining lessons for the course to calculate total credits
            const courseLessonsRes = await fetch(`/api/lessons?courseId=${courseId}`)
            if (courseLessonsRes.ok) {
              const courseLessons = await courseLessonsRes.json()
              const totalCredit = courseLessons.reduce((sum: number, lesson: any) => sum + (lesson.credits || 0), 0)
              
              // Update the course's totalCredit
              await fetch(`/api/instructor-courses?id=${courseId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ totalCredit }),
              })
            }
          } catch (error) {
            console.error("Error updating course totalCredit after deletion:", error)
          }
        }
      } else {
        console.error("Failed to delete lesson")
      }
    } catch (error) {
      console.error("Error deleting lesson:", error)
    } finally {
      setDeletingLessonId(null)
    }
  }

  const handleCreateLesson = async (lessonData: any) => {
    try {
      const instructorFullName = (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : "Designer"

      const res = await fetch("/api/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...lessonData,
          designer: instructorFullName,
        }),
      })

      if (res.ok) {
        const newLesson = await res.json()
        // Add the new lesson to the list
        const courseMap = courses.reduce((acc: any, course: any) => {
          acc[course.id] = course
          return acc
        }, {})

        const enrichedLesson = {
          id: newLesson.id,
          title: newLesson.title,
          description: newLesson.description,
          objective: newLesson.objective,
          courseId: newLesson.courseId,
          courseTitle: newLesson.courseId ? courseMap[newLesson.courseId]?.title || "Unknown Course" : "Unassigned",
          status: newLesson.status,
          credits: newLesson.credits,
          estimatedEffortPerWeek: newLesson.estimatedEffortPerWeek,
          designer: newLesson.designer,
          allocatedClassrooms: 0, // Start with 0 allocations for new lessons
          createdAt: newLesson.createdAt || new Date().toISOString(),
          prerequisites: newLesson.prerequisites || [],
          readingList: newLesson.readingList || [],
          assignmentList: newLesson.assignmentList || []
        }

        setLessons(prev => [enrichedLesson, ...prev])
        setIsCreateModalOpen(false)
      } else {
        // Try to get error details from response
        let errorMessage = "Failed to create lesson"
        try {
          const errorData = await res.json()
          errorMessage = errorData.error || errorMessage
        } catch (e) {
          // If we can't parse the error response, use the status text
          errorMessage = `Failed to create lesson: ${res.status} ${res.statusText}`
        }
        console.error("Failed to create lesson:", errorMessage)
        alert(errorMessage)
      }
    } catch (error) {
      console.error("Error creating lesson:", error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">My Lessons</h2>
          <p className="text-lg text-muted-foreground">
            All lessons you've created across your courses
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create Lesson
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your lessons...</p>
        </div>
      ) : lessons.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">No Lessons Created</h3>
          <p className="text-muted-foreground mb-4">
            You haven't created any lessons yet.
            <br />
            Start by creating your first lesson!
          </p>
          <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create Your First Lesson
          </Button>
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
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditLesson(lesson.id)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteLesson(lesson.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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
                  <Users className="w-4 h-4" />
                  <span>{lesson.allocatedClassrooms} classroom{(lesson.allocatedClassrooms !== 1) ? 's' : ''}</span>
                </div>

                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground">
                    Created: {formatDate(lesson.createdAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <EditLessonModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingLesson(null)
        }}
        onSubmit={handleUpdateLesson}
        lesson={editingLesson}
        designer={(user?.firstName && user?.lastName) ? `${user.firstName} ${user.lastName}` : ""}
        courses={courses}
      />

      <AlertDialog open={!!deletingLessonId} onOpenChange={() => setDeletingLessonId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className={`w-5 h-5 ${document.body.classList.contains('theme-accessible') ? 'text-gray-700' : 'text-red-500'}`} />
              Delete Lesson
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this lesson? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteLesson} className={document.body.classList.contains('theme-accessible') ? "bg-gray-800 hover:bg-gray-900 text-white" : "bg-red-600 hover:bg-red-700"}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CreateLessonModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateLesson}
        designer={(user?.firstName && user?.lastName) ? `${user.firstName} ${user.lastName}` : ""}
        courses={courses}
      />
    </div>
  )
}