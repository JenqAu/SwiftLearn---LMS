"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { CreateCourseModal } from "./create-course-modal"
import { useAuth } from "@/lib/auth-context"
import { Users, Clock, Award, Info, User, BookOpen } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function MyCourses() {
  const { user, instructors } = useAuth()
  const [courses, setCourses] = useState<any[]>([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<any | null>(null)
  const [blockDialogOpen, setBlockDialogOpen] = useState(false)
  const [blockedCourseInfo, setBlockedCourseInfo] = useState<{ title: string; studentCount: number } | null>(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  // Helper function to get instructor name from ID
  const getInstructorName = (instructorId: string) => {
    const instructor = instructors.find(inst => inst.id === instructorId)
    return instructor ? `${instructor.firstName} ${instructor.lastName}` : instructorId
  }

  // Helper function to get theme-aware colors for publish status
  const getPublishStatusColor = (status: string) => {
    // Check if accessible theme is active
    const isAccessible = document.body.classList.contains('theme-accessible')

    if (isAccessible) {
      // Use monochrome colors for accessibility
      switch (status) {
        case "published":
          return "bg-gray-800 text-white border-gray-800"
        case "draft":
        default:
          return "bg-gray-600 text-white border-gray-600"
      }
    }

    // Default theme colors
    switch (status) {
      case "published":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "draft":
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  // Function to refresh courses data and calculate total credits from published lessons
  const refreshCourses = async () => {
    const director =
      (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || ""
    if (director) {
      const coursesData = await fetch(`/api/instructor-courses?director=${encodeURIComponent(director)}`).then(res => res.json())
      
      // For each course, fetch its lessons and calculate total credits from published lessons
      const coursesWithCorrectCredits = await Promise.all(
        coursesData.map(async (course: any) => {
          try {
            const lessonsRes = await fetch(`/api/lessons?courseId=${course.id}`)
            const lessons = await lessonsRes.json()
            const publishedLessons = lessons.filter((lesson: any) => lesson.status === "published")
            const totalCredit = publishedLessons
              .reduce((sum: number, lesson: any) => sum + (lesson.credits || 0), 0)
            const publishedLessonsCount = publishedLessons.length
            
            // Update the course in the database if credits don't match
            if (course.totalCredit !== totalCredit) {
              await fetch(`/api/instructor-courses?id=${course.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ totalCredit }),
              })
            }
            
            return { ...course, totalCredit, publishedLessonsCount }
          } catch (error) {
            console.error(`Error calculating credits for course ${course.id}:`, error)
            return course
          }
        })
      )
      
      setCourses(coursesWithCorrectCredits)
    }
  }

  useEffect(() => {
    refreshCourses()
  }, [user?.firstName, user?.lastName, user?.email, refreshTrigger])

  // Refresh courses when window gains focus (user navigates back)
  useEffect(() => {
    const handleFocus = () => {
      setRefreshTrigger(prev => prev + 1)
    }
    
    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [])

  const handleCreateCourse = async (courseData: { id: string; title: string; status: string; numberOfLessons?: number | string; director?: string }) => {
    console.log('========== HANDLE CREATE COURSE CALLED ==========')
    console.log('Raw courseData:', courseData)
    
    // Convert selected director ID to name, fallback to current user
    const director = courseData.director ? getInstructorName(courseData.director) : 
      ((user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || "Director")
    
    // Create placeholder lessons
    const lessonIds: string[] = []
    const numLessons = typeof courseData.numberOfLessons === 'string' ? parseInt(courseData.numberOfLessons) || 1 : courseData.numberOfLessons || 1
    
    console.log('Creating course with numberOfLessons:', courseData.numberOfLessons, 'parsed as:', numLessons)
    console.log('Course ID:', courseData.id)
    console.log('Director:', director)
    
    if (numLessons < 1) {
      console.error('ERROR: numLessons is less than 1!', numLessons)
      alert('Error: Invalid number of lessons. Please try again.')
      return
    }
    
    for (let i = 1; i <= numLessons; i++) {
      const lessonId = `${courseData.id}-L${i.toString().padStart(2, '0')}`
      
      const lessonData = {
        id: lessonId,
        courseId: courseData.id,
        title: `Lesson ${i}`,
        description: "Placeholder description",
        objective: "Placeholder objective",
        readingList: [],
        estimatedEffortPerWeek: 1,
        prerequisites: [],
        designer: director,
        status: "draft",
        assignmentList: [],
        credits: 0, // Set to 0 credit by default for placeholders
      }
      
      try {
        const lessonRes = await fetch("/api/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lessonData),
        })
        
        if (!lessonRes.ok) {
          const errorData = await lessonRes.json()
          console.error(`Failed to create lesson ${lessonId}:`, errorData)
          continue
        }
        
        const createdLesson = await lessonRes.json()
        lessonIds.push(createdLesson.id)
      } catch (error) {
        console.error(`Error creating lesson ${lessonId}:`, error)
      }
    }
    
    console.log('Total lessons created:', lessonIds.length)
    
    // Verify lessons were actually created by fetching them
    if (lessonIds.length > 0) {
      try {
        const verifyRes = await fetch(`/api/lessons?ids=${lessonIds.join(',')}`)
        if (verifyRes.ok) {
          const verifiedLessons = await verifyRes.json()
          console.log(`Verification: Found ${verifiedLessons.length} lessons in database`)
          if (verifiedLessons.length !== lessonIds.length) {
            console.error(`ERROR: Expected ${lessonIds.length} lessons but found ${verifiedLessons.length}`)
          }
        } else {
          console.error('Failed to verify lessons were created')
        }
      } catch (verifyError) {
        console.error('Error verifying lessons:', verifyError)
      }
    }
    
    try {
      const res = await fetch("/api/instructor-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: courseData.id,
          title: courseData.title,
          director,
          status: courseData.status,
          studentsEnrolled: [],
          classrooms: [],
          lessons: lessonIds,
          totalCredit: 0, // Start with 0 since placeholder lessons have 0 credits
        }),
      })
      
      if (!res.ok) {
        const errorData = await res.json()
        console.error("Failed to create course:", errorData)
        alert("Failed to create course. Please try again.")
        setIsCreateModalOpen(false)
        return
      }
      
      const newCourse = await res.json()
      console.log("Course created successfully with", lessonIds.length, "lessons")
      
      // Verify lessons were created
      if (lessonIds.length === 0) {
        alert(`WARNING: Course created but NO lessons were created! Check console for errors.`)
      } else {
        alert(`Course created successfully with ${lessonIds.length} placeholder lessons! Total credits: 0 (edit lessons to add credits)`)
      }
      
      // Add the new course to the current courses list
      setCourses(prev => {
        console.log('Adding course to list. Previous:', prev)
        return [...prev, { ...newCourse, publishedLessonsCount: 0 }]
      })
      
      setIsCreateModalOpen(false)
      console.log('========== COURSE CREATION COMPLETE ==========')
    } catch (error) {
      console.error("Error creating course:", error)
      alert("An error occurred while creating the course. Please try again.")
      setIsCreateModalOpen(false)
    }
  }

  const handleEditCourse = async (courseData: { id: string; title: string; status: string; publishStatus?: string; lessons?: any[]; director?: string }) => {
    // Convert selected director ID to name, fallback to current course director
    const director = courseData.director ? getInstructorName(courseData.director) : 
      (editingCourse?.director || 
        ((user?.firstName && user?.lastName)
          ? `${user.firstName} ${user.lastName}`
          : user?.email || "Director"))
    
    // Extract lesson IDs for the course document
    const lessonIds = courseData.lessons?.map(lesson => lesson.id) || []
    
    try {
      const res = await fetch(`/api/instructor-courses?id=${courseData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: courseData.id,
          title: courseData.title,
          director,
          status: courseData.status,
          publishStatus: courseData.publishStatus,
          lessons: lessonIds,
        }),
      })
      
      if (!res.ok) {
        const errorData = await res.json()
        console.error("Failed to update course:", errorData)
        alert("Failed to update course. Please try again.")
        return
      }
      
      const updatedCourse = await res.json()
      console.log("Course updated successfully:", updatedCourse)
      
      // Refresh courses list
      const directorParam = (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || ""
      if (directorParam) {
        const updatedCourses = await fetch(`/api/instructor-courses?director=${encodeURIComponent(directorParam)}`).then(res => res.json())
        
        // Recalculate published lessons count for updated courses
        const coursesWithPublishedCount = await Promise.all(
          updatedCourses.map(async (course: any) => {
            try {
              const lessonsRes = await fetch(`/api/lessons?courseId=${course.id}`)
              const lessons = await lessonsRes.json()
              const publishedLessonsCount = lessons.filter((lesson: any) => lesson.status === "published").length
              return { ...course, publishedLessonsCount }
            } catch (error) {
              console.error(`Error calculating published lessons for course ${course.id}:`, error)
              return course
            }
          })
        )
        
        setCourses(coursesWithPublishedCount)
      }
      
      setIsEditModalOpen(false)
      setEditingCourse(null)
      setRefreshTrigger(prev => prev + 1) // Trigger additional refresh
    } catch (error) {
      console.error("Error updating course:", error)
      alert("An error occurred while updating the course.")
      setIsEditModalOpen(false)
      setEditingCourse(null)
    }
  }

  const handleDeleteCourse = async (courseId: string, courseTitle: string, studentsEnrolled: any[]) => {
    // Check if there are enrolled students
    const enrolledCount = studentsEnrolled?.length || 0
    if (enrolledCount > 0) {
      setBlockedCourseInfo({ title: courseTitle, studentCount: enrolledCount })
      setBlockDialogOpen(true)
      return
    }

    // Proceed with deletion if no students enrolled
    if (!window.confirm("Are you sure you want to delete this course?")) return
    const res = await fetch(`/api/instructor-courses`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: courseId }),
    })
    if (res.ok) {
      setCourses((prev) => prev.filter((c) => c.id !== courseId))
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground mb-2">My Courses</h2>
          <p className="text-muted-foreground">Manage your courses and create new learning experiences</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create Course
        </Button>
      </div>

      {/* Courses Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <Link key={course.id} href={`/instructor/course/${course.id}`} className="contents">
            <Card className="hover:shadow-xl transition-shadow cursor-pointer group border-primary/30 border-2 hover:border-primary">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="w-7 h-7 text-primary" />
                  <CardTitle className="font-heading text-xl leading-tight">{course.title}</CardTitle>
                  {course.status === "active" ? (
                    <Badge variant="default" className="ml-auto">Active</Badge>
                  ) : (
                    <Badge variant="secondary" className="ml-auto">{course.status}</Badge>
                  )}
                  <Badge 
                    className={course.publishStatus === "published" ? getPublishStatusColor("published") : getPublishStatusColor("draft")}
                  >
                    {course.publishStatus || "draft"}
                  </Badge>
                </div>
                <CardDescription className="text-base text-foreground mb-2">{course.description}</CardDescription>
                <div className="flex flex-wrap gap-3 mt-2">
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <User className="w-4 h-4 text-primary" />
                    <span className="font-medium">{getInstructorName(course.director)}</span>
                  </div>
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <Users className="w-4 h-4 text-primary" />
                    <span>{course.studentsEnrolled?.length || 0} Students</span>
                  </div>
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <Award className="w-4 h-4 text-primary" />
                    <span>{course.totalCredit} Credits</span>
                  </div>
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <span>{course.publishedLessonsCount || 0} Published Lessons</span>
                  </div>
                  {course.duration && (
                    <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                      <Clock className="w-4 h-4 text-primary" />
                      <span>{course.duration}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <Info className="w-4 h-4 text-primary" />
                    <span>ID: {course.id}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mt-2">
                  <div className="text-xs text-muted-foreground">
                    Created {course.createdAt ? new Date(course.createdAt).toLocaleDateString() : ""}
                  </div>
                  <div className="flex gap-2 opacity-80 group-hover:opacity-100">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={e => {
                        e.preventDefault()
                        setEditingCourse(course)
                        setIsEditModalOpen(true)
                      }}
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={e => {
                        e.preventDefault()
                        handleDeleteCourse(course.id, course.title, course.studentsEnrolled)
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}

        {/* Create Course Card */}
        <Card
          className="border-dashed border-2 hover:border-primary/50 cursor-pointer transition-colors"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <CardContent className="flex flex-col items-center justify-center h-full min-h-[300px] text-center">
            <Plus className="w-12 h-12 text-muted-foreground mb-4" />
            <CardTitle className="font-heading text-lg mb-2">Create New Course</CardTitle>
            <CardDescription>Start building a new learning experience for your students</CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Create Course Modal */}
      <CreateCourseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateCourse}
      />

      {/* Edit Course Modal */}
      {editingCourse && (
        <CreateCourseModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false)
            setEditingCourse(null)
            setRefreshTrigger(prev => prev + 1) // Trigger refresh
          }}
          onSubmit={handleEditCourse}
          initialValues={editingCourse}
        />
      )}

      {/* Cannot Delete Course Dialog */}
      <AlertDialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cannot Delete Course</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <div>
                  You cannot delete <strong>{blockedCourseInfo?.title}</strong> because there {blockedCourseInfo?.studentCount === 1 ? 'is' : 'are'} still <strong>{blockedCourseInfo?.studentCount} student{blockedCourseInfo?.studentCount === 1 ? '' : 's'}</strong> enrolled.
                </div>
                <div>
                  Please ensure all students have unenrolled before deleting the course.
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setBlockDialogOpen(false)}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
