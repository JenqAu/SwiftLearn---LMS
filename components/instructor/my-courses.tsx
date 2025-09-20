"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Users, Clock } from "lucide-react"
import { CreateCourseModal } from "./create-course-modal"
import { useEnrollment } from "@/lib/enrollment-context"
import { useAuth } from "@/lib/auth-context"

export function MyCourses() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const { addNewCourse, instructorCourses, addInstructorCourse, deleteInstructorCourse, updateInstructorCourse } = useEnrollment()
  const [editingCourse, setEditingCourse] = useState<null | Course>(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  useEffect(() => {
    const key = user?.email?.trim().toLowerCase()
    if (key && instructorCourses[key]) {
      setCourses(instructorCourses[key])
    } else {
      setCourses([])
    }
  }, [user?.email, instructorCourses])

  const handleCreateCourse = (courseData: {
    title: string
    description: string
    credits: number
  }) => {
    const newCourse = {
      id: `course-${Date.now()}`,
      ...courseData,
      students: 0,
      status: "Draft" as const,
      duration: "12 weeks",
      createdAt: new Date().toISOString().split("T")[0],
    }

    const updatedCourses = [...courses, newCourse]
    setCourses(updatedCourses)

    if (user?.id) {
      const instructorKey = user?.email?.trim().toLowerCase()
      if (instructorKey) addInstructorCourse(instructorKey, { ...newCourse, instructor: instructorKey })
    }

    const availableCourse = {
      id: newCourse.id,
      title: newCourse.title,
      description: newCourse.description,
      instructor: user?.email?.trim().toLowerCase() || user?.lastName || "Instructor",
      credits: newCourse.credits,
      duration: newCourse.duration,
      students: 0,
      rating: 4.5,
      difficulty: "Beginner",
      category: "General",
    }

    addNewCourse(availableCourse)
    setIsCreateModalOpen(false)
  }

  const handleDelete = async (courseId: string) => {
    const instructorKey = user?.email?.trim().toLowerCase()
    if (!instructorKey) return
    if (!confirm("Delete this course? This action cannot be undone.")) return

    try {
      // optimistic UI remove for snappy response
      setCourses((prev) => prev.filter((c: any) => c.id !== courseId))

      // perform delete via provider (server)
      await deleteInstructorCourse(instructorKey, courseId)

      // reload authoritative list from the server to avoid cache inconsistencies
      const res = await fetch(`/api/instructor-courses?instructor=${encodeURIComponent(instructorKey)}`)
      if (res.ok) {
        const data = await res.json()
        setCourses(data)
      } else {
        console.error("Failed to reload courses after delete:", res.status)
      }
    } catch (err) {
      console.error("Delete course failed:", err)
      // restore from server if error
      try {
        const res = await fetch(`/api/instructor-courses?instructor=${encodeURIComponent(instructorKey)}`)
        if (res.ok) setCourses(await res.json())
      } catch (e) {
        console.error("Failed to restore courses after delete error:", e)
      }
    }
  }

  // edit submit handler
  const handleEditSubmit = async (data: { title: string; description: string; credits: number }) => {
    if (!editingCourse || !user?.email) return
    const instructorKey = user.email.trim().toLowerCase()
    try {
      const saved = await updateInstructorCourse(instructorKey, editingCourse.id, {
        ...editingCourse,
        title: data.title,
        description: data.description,
        credits: data.credits,
      })
      // update local UI
      setCourses((prev) => prev.map((c: any) => (c.id === saved.id ? saved : c)))
    } catch (err) {
      console.error("Update failed:", err)
    } finally {
      setEditingCourse(null)
      setIsEditModalOpen(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-800"
      case "Draft":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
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
          <Card key={course.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="font-heading text-lg leading-tight mb-2">{course.title}</CardTitle>
                  <CardDescription className="text-sm line-clamp-2">{course.description}</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Button onClick={() => { setEditingCourse(course); setIsEditModalOpen(true) }} size="sm" className="text-sm px-2">
                      Edit
                    </Button>
                    <Button onClick={() => handleDelete(course.id)} size="sm" className="text-sm px-2">
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="space-y-4">
                {/* Course Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{course.students} students</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>{course.duration}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-primary">{course.credits} credits</span>
                  <span className="text-xs text-muted-foreground">
                    Created {new Date(course.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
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

      {/* Edit Course Modal (reuse CreateCourseModal) */}
      <CreateCourseModal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setEditingCourse(null) }}
        onSubmit={handleEditSubmit}
        initialData={editingCourse ? { title: editingCourse.title, description: editingCourse.description, credits: editingCourse.credits } : undefined}
      />
    </div>
  )
}
