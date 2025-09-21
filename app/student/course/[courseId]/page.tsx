"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"

export default function StudentCoursePage() {
  const params = useParams()
  const { user } = useAuth()
  const [lessons, setLessons] = useState<any[]>([])
  const [enrolledLessons, setEnrolledLessons] = useState<any[]>([])
  const [selectedLessons, setSelectedLessons] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isEnrolledInCourse, setIsEnrolledInCourse] = useState(false)
  const courseId = params.courseId as string

  useEffect(() => {
    fetch(`/api/lessons?courseId=${courseId}`)
      .then(res => res.json())
      .then(data => setLessons(data.filter((l: any) => l.status === "published")))

    if (user?.id) {
      // Check if student is enrolled in this course
      fetch(`/api/courses?studentId=${user.id}`)
        .then(res => res.json())
        .then(data => {
          setIsEnrolledInCourse(data.some((c: any) => c.id === courseId))
        })

      fetch(`/api/student-lesson-enrollments?studentId=${user.id}&courseId=${courseId}`)
        .then(res => res.json())
        .then(setEnrolledLessons)
    }
  }, [courseId, user?.id])

  const handleLessonToggle = (lessonId: string) => {
    setSelectedLessons(prev =>
      prev.includes(lessonId) ? prev.filter(id => id !== lessonId) : [...prev, lessonId]
    )
  }

  const handleEnrollInLessons = async () => {
    if (selectedLessons.length === 0) return
    setIsLoading(true)
    await fetch("/api/student-lesson-enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: user?.id,
        lessonIds: selectedLessons,
        courseId,
      }),
    })
    fetch(`/api/student-lesson-enrollments?studentId=${user.id}&courseId=${courseId}`)
      .then(res => res.json())
      .then(setEnrolledLessons)
    setSelectedLessons([])
    setIsLoading(false)
  }

  const isEnrolledInLesson = (lessonId: string) =>
    enrolledLessons.some((enrollment: any) => enrollment.lessonId === lessonId)

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Course Lessons</h1>
      {!isEnrolledInCourse ? (
        <div className="mb-8 text-red-600 font-semibold">
          You must enroll in this course before you can enroll in its lessons.
        </div>
      ) : (
        <>
          {selectedLessons.length > 0 && (
            <div className="mb-4">
              <Button onClick={handleEnrollInLessons} disabled={isLoading}>
                {isLoading ? "Enrolling..." : "Enroll in Selected Lessons"}
              </Button>
            </div>
          )}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((lesson) => {
              const isEnrolled = isEnrolledInLesson(lesson.id)
              const isSelected = selectedLessons.includes(lesson.id)
              return (
                <Card
                  key={lesson.id}
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    isEnrolled
                      ? "ring-2 ring-green-500 bg-green-50"
                      : isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:ring-1 hover:ring-border"
                  }`}
                  onClick={() => isEnrolledInCourse && !isEnrolled && handleLessonToggle(lesson.id)}
                >
                  <CardHeader>
                    <CardTitle>{lesson.title}</CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-muted-foreground">Unit: {lesson.id}</span>
                      <Badge
                        className={
                          lesson.status === "published"
                            ? "bg-green-100 text-green-800"
                            : "bg-orange-100 text-orange-800"
                        }
                      >
                        {lesson.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground">
                      Designer: {lesson.designer}
                      <br />
                      Estimated Effort: {lesson.estimatedEffortPerWeek}h/week
                      <br />
                      Assignments: {lesson.assignmentList?.length || 0}
                      <br />
                      Created: {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString() : ""}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}