"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
<<<<<<< HEAD
import { useAuth } from "@/lib/auth-context"
=======
import { Progress } from "@/components/ui/progress"
import { useAuth } from "@/lib/auth-context"
import { BookOpen, FileText, Clock, Award, X } from "lucide-react"
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471

export default function StudentCoursePage() {
  const params = useParams()
  const { user } = useAuth()
  const [lessons, setLessons] = useState<any[]>([])
  const [enrolledLessons, setEnrolledLessons] = useState<any[]>([])
  const [selectedLessons, setSelectedLessons] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isEnrolledInCourse, setIsEnrolledInCourse] = useState(false)
<<<<<<< HEAD
=======
  const [unenrollingLesson, setUnenrollingLesson] = useState<string | null>(null)
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471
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

<<<<<<< HEAD
=======
  const handleUnenrollLesson = async (lessonId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!user?.id) return
    setUnenrollingLesson(lessonId)
    try {
      const res = await fetch('/api/student-lesson-enrollments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user.id,
          lessonId,
          courseId,
        }),
      })
      if (res.ok) {
        // Refresh enrolled lessons
        fetch(`/api/student-lesson-enrollments?studentId=${user.id}&courseId=${courseId}`)
          .then(res => res.json())
          .then(setEnrolledLessons)
      }
    } catch (error) {
      console.error('Failed to unenroll', error)
    } finally {
      setUnenrollingLesson(null)
    }
  }

>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471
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
<<<<<<< HEAD
=======
              const enrollment = enrolledLessons.find((e: any) => e.lessonId === lesson.id)
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471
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
<<<<<<< HEAD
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
=======
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{lesson.title}</CardTitle>
                      {isEnrolled && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 hover:bg-red-100 hover:text-red-600"
                          onClick={(e) => handleUnenrollLesson(lesson.id, e)}
                          disabled={unenrollingLesson === lesson.id}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      )}
                      {!isEnrolled && (
                        <Badge
                          className={
                            lesson.status === "published"
                              ? "bg-green-100 text-green-800"
                              : "bg-orange-100 text-orange-800"
                          }
                        >
                          {lesson.status}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-sm text-muted-foreground">Unit: {lesson.id}</span>
                      <Badge variant="outline" className="text-xs">
                        {lesson.credits} Credits
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
<<<<<<< HEAD
                    <div className="text-xs text-muted-foreground">
                      Designer: {lesson.designer}
                      <br />
                      Estimated Effort: {lesson.estimatedEffortPerWeek}h/week
                      <br />
                      Assignments: {lesson.assignmentList?.length || 0}
                      <br />
                      Created: {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString() : ""}
=======
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {lesson.description}
                    </p>
                    <div className="space-y-2 mb-3">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <BookOpen className="w-3 h-3" />
                        <span>{lesson.readingList?.length || 0} Readings</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <FileText className="w-3 h-3" />
                        <span>{lesson.assignmentList?.length || 0} Assignments</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{lesson.estimatedEffortPerWeek}h/week</span>
                      </div>
                    </div>
                    {isEnrolled && enrollment && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span>Progress</span>
                          <span>{enrollment.progress || 0}%</span>
                        </div>
                        <Progress value={enrollment.progress || 0} className="h-2" />
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Designer: {lesson.designer}
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471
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