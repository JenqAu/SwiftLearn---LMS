"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { CreateCourseModal } from "./create-course-modal"
import { useAuth } from "@/lib/auth-context"
import { Users, Clock, Award, Info, User } from "lucide-react"

export function MyCourses() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<any[]>([])
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<any | null>(null)

  useEffect(() => {
    const director =
      (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || ""
    if (director) {
      fetch(`/api/instructor-courses?director=${encodeURIComponent(director)}`)
        .then(res => res.json())
        .then(setCourses)
    }
  }, [user?.firstName, user?.lastName, user?.email])

  const handleCreateCourse = async (courseData: { id: string; title: string; status: string }) => {
    // Use full name if available, fallback to email
    const director =
      (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || "Director"
    const res = await fetch("/api/instructor-courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...courseData,
        director, // <-- full name here
        studentsEnrolled: [],
        classrooms: [],
        lessons: [],
        totalCredit: 0,
      }),
    })
    if (res.ok) {
      const newCourse = await res.json()
      setCourses((prev) => [...prev, newCourse])
    }
    setIsCreateModalOpen(false)
  }

  const handleEditCourse = async (courseData: any) => {
    const director =
      (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || "Director"
    const res = await fetch("/api/instructor-courses", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...courseData,
        director,
      }),
    })
    if (res.ok) {
      const updated = await res.json()
      setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    }
    setIsEditModalOpen(false)
    setEditingCourse(null)
  }

  const handleDeleteCourse = async (courseId: string) => {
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
                </div>
                <CardDescription className="text-base text-foreground mb-2">{course.description}</CardDescription>
                <div className="flex flex-wrap gap-3 mt-2">
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <User className="w-4 h-4 text-primary" />
                    <span className="font-medium">{course.director}</span>
                  </div>
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <Users className="w-4 h-4 text-primary" />
                    <span>{course.studentsEnrolled?.length || 0} Students</span>
                  </div>
                  <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded">
                    <Award className="w-4 h-4 text-primary" />
                    <span>{course.totalCredit} Credits</span>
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
                        handleDeleteCourse(course.id)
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
        director={
          (user?.firstName && user?.lastName)
            ? `${user.firstName} ${user.lastName}`
            : user?.email || "Director"
        }
      />

      {/* Edit Course Modal */}
      {editingCourse && (
        <CreateCourseModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false)
            setEditingCourse(null)
          }}
          onSubmit={handleEditCourse}
          director={
            (user?.firstName && user?.lastName)
              ? `${user.firstName} ${user.lastName}`
              : user?.email || "Director"
          }
          initialValues={editingCourse}
        />
      )}
    </div>
  )
}
