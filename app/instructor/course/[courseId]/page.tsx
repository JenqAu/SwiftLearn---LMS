"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CreateLessonModal } from "@/components/instructor/create-lesson-modal"
import { EditLessonModal } from "@/components/instructor/edit-lesson-modal"
import { useAuth } from "@/lib/auth-context"
import { Users, Clock, Award, Info, BookOpen, Layers, ArrowLeft, MapPin, Pencil } from "lucide-react"
import { useRouter } from "next/navigation"

export default function InstructorCourseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [course, setCourse] = useState<any>(null)
  const [courses, setCourses] = useState<any[]>([])
  const [lessons, setLessons] = useState<any[]>([])
  const [classrooms, setClassrooms] = useState<any[]>([])
  const [lessonClassroomAllocations, setLessonClassroomAllocations] = useState<any[]>([])
  const [isCreateLessonModalOpen, setIsCreateLessonModalOpen] = useState(false)
  const [isEditLessonModalOpen, setIsEditLessonModalOpen] = useState(false)
  const [editingLesson, setEditingLesson] = useState<any | null>(null)
  const [dataLoaded, setDataLoaded] = useState(false)

  const courseId = params?.courseId as string

  useEffect(() => {
    let lessonsFetched = false
    let classroomsFetched = false
    let allocationsFetched = false

    // Fetch the specific course by ID
    fetch(`/api/instructor-courses?id=${courseId}`)
      .then((res) => res.json())
      .then((data) => {
        console.log('Fetched course data:', data)
        // The API now returns a single course object when querying by ID
        if (data && data.id === courseId) {
          setCourse(data)
          console.log('Course set successfully:', data)
        } else if (Array.isArray(data) && data.length > 0) {
          // Fallback if it returns an array
          setCourse(data[0])
          console.log('Course set from array:', data[0])
        } else {
          console.error('Course not found with ID:', courseId)
          setCourse(null)
        }
      })
      .catch((error) => {
        console.error('Error fetching course:', error)
        setCourse(null)
      })
    
    // Fetch all courses for the edit modal dropdown
    fetch(`/api/instructor-courses`)
      .then((res) => res.json())
      .then((data) => {
        const coursesArray = Array.isArray(data) ? data : [data]
        setCourses(coursesArray)
      })
      .catch((error) => {
        console.error('Error fetching all courses:', error)
      })
    
    // Fetch lessons for this course
    fetch(`/api/lessons?courseId=${courseId}`)
      .then((res) => res.json())
      .then((data) => {
        console.log(`Fetched ${data.length} lessons for course ${courseId}:`, data)
        setLessons(data)
        lessonsFetched = true
        if (classroomsFetched && allocationsFetched) setDataLoaded(true)
      })
      .catch((error) => {
        console.error(`Error fetching lessons for course ${courseId}:`, error)
        setLessons([])
        lessonsFetched = true
        if (classroomsFetched && allocationsFetched) setDataLoaded(true)
      })
    
    // Fetch all classrooms
    fetch('/api/classrooms')
      .then((res) => res.json())
      .then((data) => {
        setClassrooms(data)
        classroomsFetched = true
        if (lessonsFetched && allocationsFetched) setDataLoaded(true)
      })

    // Fetch lesson classroom allocations
    fetch('/api/lesson-classroom')
      .then((res) => res.json())
      .then((data) => {
        setLessonClassroomAllocations(data)
        allocationsFetched = true
        if (lessonsFetched && classroomsFetched) setDataLoaded(true)
      })
      .catch((error) => {
        console.error('Error fetching lesson classroom allocations:', error)
        setLessonClassroomAllocations([])
        allocationsFetched = true
        if (lessonsFetched && classroomsFetched) setDataLoaded(true)
      })
  }, [courseId])

  const handleCreateLesson = async (lessonData: any) => {
    const instructorFullName = (user?.firstName && user?.lastName)
      ? `${user.firstName} ${user.lastName}`
      : "Designer"

    const res = await fetch("/api/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...lessonData,
        courseId,
        designer: instructorFullName,
      }),
    })
    if (res.ok) {
      const newLesson = await res.json()
      setLessons((prev) => [...prev, newLesson])
      
      // Update course totalCredit (only count published lessons)
      const updatedTotalCredit = [...lessons, newLesson]
        .filter(lesson => lesson.status === "published")
        .reduce((sum, lesson) => sum + (lesson.credits || 0), 0)
      setCourse((prev: any) => prev ? { ...prev, totalCredit: updatedTotalCredit } : prev)
      
      // Also update in the database
      await fetch(`/api/instructor-courses?id=${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ totalCredit: updatedTotalCredit }),
      })
      
      // Refresh classroom allocations to include the new lesson's allocations
      fetch('/api/lesson-classroom')
        .then((res) => res.json())
        .then((data) => {
          setLessonClassroomAllocations(data)
        })
        .catch((error) => {
          console.error('Error refreshing lesson classroom allocations:', error)
        })
    }
    setIsCreateLessonModalOpen(false)
  }

  const handleEditLesson = async (updatedLessonData: any) => {
    try {
      console.log("handleEditLesson called with:", updatedLessonData)
      console.log("editingLesson:", editingLesson)
      console.log("editingLesson.id:", editingLesson?.id)
      console.log("editingLesson.id type:", typeof editingLesson?.id)

      if (!editingLesson) {
        console.error("No lesson selected for editing")
        alert("Error: No lesson selected for editing")
        return
      }

      const apiUrl = `/api/lessons?id=${editingLesson.id}`
      console.log("API URL:", apiUrl)
      
      const res = await fetch(apiUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedLessonData),
      })

      console.log("API response status:", res.status)
      console.log("API response ok:", res.ok)
      console.log("API response headers:", Object.fromEntries(res.headers.entries()))

      if (res.ok) {
        const updatedLesson = await res.json()
        console.log("Lesson updated successfully - response data:", updatedLesson)
        console.log("Response data type:", typeof updatedLesson)
        console.log("Response data keys:", Object.keys(updatedLesson))

        // Update the lesson in the local state
        setLessons(prev => prev.map(lesson =>
          lesson.id === editingLesson.id ? { ...lesson, ...updatedLesson } : lesson
        ))

        // Recalculate and update course totalCredit
        const courseLessonsRes = await fetch(`/api/lessons?courseId=${courseId}`)
        if (courseLessonsRes.ok) {
          const courseLessons = await courseLessonsRes.json()
          const totalCredit = courseLessons
            .filter((lesson: any) => lesson.status === "published")
            .reduce((sum: number, lesson: any) => sum + (lesson.credits || 0), 0)

          setCourse((prev: any) => prev ? { ...prev, totalCredit } : prev)

          // Update the course's totalCredit in the database
          await fetch(`/api/instructor-courses?id=${courseId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ totalCredit }),
          })
        }

        setIsEditLessonModalOpen(false)
        setEditingLesson(null)

        // Refresh classroom allocations to reflect any changes made during lesson editing
        fetch('/api/lesson-classroom')
          .then((res) => res.json())
          .then((data) => {
            setLessonClassroomAllocations(data)
          })
          .catch((error) => {
            console.error('Error refreshing lesson classroom allocations:', error)
          })
      } else {
        // Try to get more detailed error information
        let errorMessage = "Failed to update lesson"
        try {
          const errorData = await res.json()
          console.error("API error response:", errorData)
          errorMessage = errorData.error || errorMessage
        } catch (parseError) {
          console.error("Could not parse error response:", parseError)
          errorMessage = `Failed to update lesson: ${res.status} ${res.statusText}`
        }
        console.error(errorMessage)
        alert(errorMessage)
      }
    } catch (error) {
      console.error("Error updating lesson:", error)
      alert("An error occurred while updating the lesson. Please try again.")
    }
  }

  const totalLessonCredits = lessons
    .filter(lesson => lesson.status === "published")
    .reduce((sum, lesson) => sum + (lesson.credits || 0), 0)

  const getLessonAllocations = (lesson: any) => {
    return lessonClassroomAllocations.filter((allocation: any) => allocation.lessonId === lesson.id)
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: false 
    })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric',
      month: 'short', 
      day: 'numeric' 
    })
  }

  const getDayOfWeek = (dateString: string) => {
    const date = new Date(dateString)
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    return days[date.getDay()]
  }

  if (!course && !dataLoaded) return <div className="p-8">Loading...</div>
  
  if (!course && dataLoaded) {
    return (
      <div className="p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Course Not Found</h1>
          <p className="text-muted-foreground mb-4">The course with ID "{courseId}" could not be found.</p>
          <Button onClick={() => router.push('/instructor/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Back to Dashboard Button */}
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => router.push('/instructor/dashboard')}
          className="flex items-center gap-2 hover:bg-primary/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </div>

      {/* Course Overview Card */}
      <Card className="mb-8 shadow-lg border-primary/30 border-2">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-3xl flex items-center gap-3">
                <BookOpen className="w-8 h-8 text-primary" />
                {course.title}
                <Badge
                  className={
                    course.status === "active"
                      ? "bg-green-100 text-green-800 ml-2"
                      : "bg-orange-100 text-orange-800 ml-2"
                  }
                >
                  {course.status}
                </Badge>
                <Badge
                  className={
                    course.publishStatus === "published"
                      ? "bg-blue-100 text-blue-800 ml-2"
                      : "bg-gray-100 text-gray-800 ml-2"
                  }
                >
                  {course.publishStatus || "draft"}
                </Badge>
              </CardTitle>
              <div className="flex flex-wrap gap-4 mt-3">
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <Info className="w-4 h-4 text-primary" />
                  <span>Course ID: {course.id}</span>
                </div>
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <Users className="w-4 h-4 text-primary" />
                  <span>Enrolled: {course.studentsEnrolled?.length || 0}</span>
                </div>
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <Layers className="w-4 h-4 text-primary" />
                  <span>Lessons: {lessons.length}</span>
                </div>
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <Award className="w-4 h-4 text-primary" />
                  <span>Total Credit: <span className="font-bold text-foreground">{totalLessonCredits}</span></span>
                </div>
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>Created: {course.createdAt ? new Date(course.createdAt).toLocaleDateString() : ""}</span>
                </div>
                <div className="flex items-center gap-2 text-base text-muted-foreground">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span>Director: {course.director}</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-lg text-muted-foreground mt-2">{course.description}</div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card className="text-center">
          <CardContent className="pt-6">
            <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <div className="text-2xl font-bold">{course.studentsEnrolled?.length || 0}</div>
            <div className="text-sm text-muted-foreground">Enrolled Students</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-6">
            <Layers className="w-8 h-8 mx-auto mb-2 text-green-500" />
            <div className="text-2xl font-bold">{lessons.length}</div>
            <div className="text-sm text-muted-foreground">Total Lessons</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-6">
            <Award className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
            <div className="text-2xl font-bold">{totalLessonCredits}</div>
            <div className="text-sm text-muted-foreground">Total Credits</div>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-6">
            <BookOpen className="w-8 h-8 mx-auto mb-2 text-purple-500" />
            <div className="text-2xl font-bold">{lessons.filter(l => l.status === 'published').length}</div>
            <div className="text-sm text-muted-foreground">Published Lessons</div>
          </CardContent>
        </Card>
      </div>
      <div>
        <h2 className="text-3xl font-extrabold mb-6 flex items-center gap-3 text-primary">
          <Layers className="w-8 h-8" />
          Lessons
          <span className="ml-3 text-lg font-semibold text-muted-foreground">
            ({lessons.length} total)
          </span>
        </h2>
        {lessons.length === 0 ? (
          <div className="text-center text-muted-foreground py-16 text-xl font-semibold">
            🚀 No lessons yet. Start by <span className="text-primary">creating a new lesson!</span>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {lessons.map((lesson) => (
              <Card key={lesson.id} className="hover:shadow-2xl border-primary/30 border-2 transition-shadow bg-gradient-to-br from-white to-primary/5">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-2xl flex items-center gap-3 font-bold text-foreground flex-1">
                      <BookOpen className="w-6 h-6 text-primary" />
                      {lesson.title}
                      <Badge
                        className={
                          lesson.status === "published"
                            ? "bg-green-200 text-green-900 ml-2"
                            : "bg-orange-200 text-orange-900 ml-2"
                        }
                      >
                        {lesson.status.charAt(0).toUpperCase() + lesson.status.slice(1)}
                      </Badge>
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        console.log("Edit button clicked for lesson:", lesson)
                        setEditingLesson(lesson)
                        setIsEditLessonModalOpen(true)
                      }}
                      className="ml-2 hover:bg-primary/10"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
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
                    <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                      Assignments: {lesson.assignmentList?.length || 0}
                    </span>
                    <span className="text-sm bg-primary/10 text-primary font-semibold px-3 py-1 rounded-full">
                      Created: {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString() : ""}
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
                  {lesson.readingList?.length > 0 && (
                    <div className="text-sm mt-2">
                      <span className="font-semibold text-primary">Reading List:</span>
                      <ul className="list-disc ml-6 mt-1">
                        {lesson.readingList.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {lesson.prerequisites?.length > 0 && (
                    <div className="text-sm mt-2">
                      <span className="font-semibold text-primary">Prerequisites:</span>
                      <ul className="list-disc ml-6 mt-1">
                        {lesson.prerequisites.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(() => {
                    if (!dataLoaded) {
                      return (
                        <div className="text-sm mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-gray-500" />
                            <span className="font-semibold text-gray-600">Loading classroom allocation...</span>
                          </div>
                        </div>
                      )
                    }
                    
                    const lessonAllocations = getLessonAllocations(lesson)
                    return lessonAllocations.length > 0 ? (
                      <div className="text-sm mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2 mb-3">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span className="font-semibold text-blue-800">Classroom Schedules:</span>
                        </div>
                        <div className="space-y-2">
                          {lessonAllocations.map((allocation: any, index: number) => (
                            <div key={`${allocation.lessonId}-${allocation.classroomId}-${allocation.startTime}`} 
                                 className="bg-white rounded-md p-3 border border-blue-100">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-blue-700">{allocation.classroom?.name || 'Unknown Classroom'}</span>
                                  <Badge 
                                    className={
                                      allocation.classroom?.type === "Physical"
                                        ? "bg-green-100 text-green-800"
                                        : "bg-blue-100 text-blue-800"
                                    }
                                  >
                                    {allocation.classroom?.type === "Physical" ? "🏫" : "🌐"} {allocation.classroom?.type || "Online"}
                                  </Badge>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  Schedule #{index + 1}
                                </span>
                              </div>
                              
                              <div className="space-y-1 text-xs">
                                <div className="flex items-center gap-2">
                                  <Clock className="w-3 h-3 text-blue-500" />
                                  <span className="font-medium text-blue-600">
                                    Starts: {formatDate(allocation.startTime)}
                                  </span>
                                  <span className="text-blue-500">
                                    • {allocation.durationWeeks || 2} weeks
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-blue-600">
                                    Daily: {formatTime(allocation.startTime)} - {formatTime(allocation.endTime)}
                                  </span>
                                  <span className="text-muted-foreground">
                                    ({Math.floor(allocation.duration / 60)}h {allocation.duration % 60}m per day)
                                  </span>
                                </div>
                                
                                <div className="flex items-center gap-4 text-muted-foreground mt-1">
                                  {allocation.classroom?.location && (
                                    <span>Location: {allocation.classroom.location}</span>
                                  )}
                                  {allocation.classroom?.capacity && (
                                    <span>Capacity: {allocation.classroom.capacity}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-500" />
                          <span className="font-semibold text-gray-600">Not allocated to any classroom</span>
                        </div>
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateLessonModal
        isOpen={isCreateLessonModalOpen}
        onClose={() => setIsCreateLessonModalOpen(false)}
        onSubmit={handleCreateLesson}
        designer={(user?.firstName && user?.lastName) ? `${user.firstName} ${user.lastName}` : "Designer"}
        courses={courses}
        courseId={courseId}
      />

      <EditLessonModal
        isOpen={isEditLessonModalOpen}
        onClose={() => {
          setIsEditLessonModalOpen(false)
          setEditingLesson(null)
        }}
        onSubmit={handleEditLesson}
        lesson={editingLesson}
        designer={(user?.firstName && user?.lastName) ? `${user.firstName} ${user.lastName}` : "Designer"}
        courses={courses}
      />
    </div>
  )
}
