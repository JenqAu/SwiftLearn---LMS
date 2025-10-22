"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useAuth } from "@/lib/auth-context"
import { useEnrollment } from "@/lib/enrollment-context"
import { BookOpen, FileText, Clock, Award, X, ArrowLeft, Layers, CheckCircle, MapPin } from "lucide-react"
import { LessonTimeslotSelector } from "@/components/student/lesson-timeslot-selector"

export default function StudentCoursePage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const { refreshEnrolledCourses } = useEnrollment()
  const [lessons, setLessons] = useState<any[]>([])
  const [enrolledLessons, setEnrolledLessons] = useState<any[]>([])
  const [selectedLessons, setSelectedLessons] = useState<string[]>([])
  const [isEnrolledInCourse, setIsEnrolledInCourse] = useState(false)
  const [unenrollingLesson, setUnenrollingLesson] = useState<string | null>(null)
  const [completingLesson, setCompletingLesson] = useState<string | null>(null)
  const [timeslotSelectorOpen, setTimeslotSelectorOpen] = useState(false)
  const [selectedLessonForTimeslot, setSelectedLessonForTimeslot] = useState<{ id: string; title: string } | null>(null)
  const courseId = params?.courseId as string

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

      fetch(`/api/student-lesson-enrollments?studentId=${user?.id}&courseId=${courseId}`)
        .then(res => res.json())
        .then(setEnrolledLessons)
    }
  }, [courseId, user?.id])

  const handleLessonToggle = (lessonId: string, lessonTitle: string) => {
    // Only allow one lesson selection at a time
    setSelectedLessons([lessonId])
    setSelectedLessonForTimeslot({ id: lessonId, title: lessonTitle })
    setTimeslotSelectorOpen(true)
  }

  const handleTimeslotEnrolled = () => {
    // Refresh enrolled lessons after successful timeslot enrollment
    fetch(`/api/student-lesson-enrollments?studentId=${user?.id}&courseId=${courseId}`)
      .then(res => res.json())
      .then(setEnrolledLessons)
    setSelectedLessons([])
    setTimeslotSelectorOpen(false)
    setSelectedLessonForTimeslot(null)
  }

  const isEnrolledInLesson = (lessonId: string) =>
    enrolledLessons.some((enrollment: any) => enrollment.lessonId === lessonId)

  const isLessonCompleted = (lessonId: string) =>
    enrolledLessons.some((enrollment: any) => enrollment.lessonId === lessonId && enrollment.progress === 100)

  const getLessonName = (lessonId: string) => {
    const lesson = lessons.find(l => l.id === lessonId)
    return lesson ? lesson.title : `Lesson ${lessonId}`
  }

  const getPrerequisiteStatus = (lesson: any) => {
    if (!lesson.prerequisites || lesson.prerequisites.length === 0) {
      return { isMet: true, unmetPrerequisites: [] }
    }
    const unmetPrerequisites = lesson.prerequisites.filter((prereqId: string) => !isLessonCompleted(prereqId))
    return {
      isMet: unmetPrerequisites.length === 0,
      unmetPrerequisites: lesson.prerequisites.filter((prereqId: string) => !isLessonCompleted(prereqId))
    }
  }

  const handleUnenrollLesson = async (lessonId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!user?.id) return
    setUnenrollingLesson(lessonId)
    try {
      const res = await fetch('/api/student-lesson-enrollments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user?.id,
          lessonId,
          courseId,
        }),
      })
      if (res.ok) {
        // Refresh enrolled lessons
        fetch(`/api/student-lesson-enrollments?studentId=${user?.id}&courseId=${courseId}`)
          .then(res => res.json())
          .then(setEnrolledLessons)
      }
    } catch (error) {
      console.error('Failed to unenroll', error)
    } finally {
      setUnenrollingLesson(null)
    }
  }

  const handleCompleteLesson = async (lessonId: string) => {
    if (!user?.id) return
    setCompletingLesson(lessonId)
    try {
      const res = await fetch('/api/complete-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user?.id,
          lessonId,
          courseId,
        }),
      })
      if (res.ok) {
        // Refresh enrolled lessons for this course
        fetch(`/api/student-lesson-enrollments?studentId=${user?.id}&courseId=${courseId}`)
          .then(res => res.json())
          .then(setEnrolledLessons)

        // Refresh enrolled courses data for dashboard/reports
        await refreshEnrolledCourses()
      }
    } catch (error) {
      console.error('Failed to complete lesson', error)
    } finally {
      setCompletingLesson(null)
    }
  }

  return (
    <div className="p-8">
      {/* Back to Dashboard Button */}
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => router.push('/student/dashboard')}
          className="flex items-center gap-2 hover:bg-primary/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </div>

      <h1 className="text-2xl font-bold mb-6">Course Lessons</h1>

      {/* Quick Stats */}
      {isEnrolledInCourse && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="text-center">
            <CardContent className="pt-6">
              <Layers className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <div className="text-2xl font-bold">{lessons.length}</div>
              <div className="text-sm text-muted-foreground">Total Lessons</div>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="pt-6">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <div className="text-2xl font-bold">{enrolledLessons.length}</div>
              <div className="text-sm text-muted-foreground">Enrolled Lessons</div>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="pt-6">
              <Award className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
              <div className="text-2xl font-bold">
                {enrolledLessons
                  .filter(enrollment => enrollment.progress === 100)
                  .reduce((sum, enrollment) => sum + (lessons.find(l => l.id === enrollment.lessonId)?.credits || 0), 0)}
              </div>
              <div className="text-sm text-muted-foreground">Earned Credits</div>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="pt-6">
              <Clock className="w-8 h-8 mx-auto mb-2 text-purple-500" />
              <div className="text-2xl font-bold">
                {Math.round(enrolledLessons.reduce((sum, lesson) => sum + (lesson.progress || 0), 0) / Math.max(enrolledLessons.length, 1))}%
              </div>
              <div className="text-sm text-muted-foreground">Avg Progress</div>
            </CardContent>
          </Card>
        </div>
      )}

      {isEnrolledInCourse ? (
        <>
          {/* Lessons Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Available Lessons
              <span className="text-sm text-muted-foreground font-normal">
                ({lessons.length} total)
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((lesson) => {
              const isEnrolled = isEnrolledInLesson(lesson.id)
              const isSelected = selectedLessons.includes(lesson.id)
              const enrollment = enrolledLessons.find((e: any) => e.lessonId === lesson.id)
              const prerequisiteStatus = getPrerequisiteStatus(lesson)
              const canEnroll = !isEnrolled && prerequisiteStatus.isMet
              const cardAppearance = (() => {
                if (isEnrolled) {
                  return "ring-2 ring-green-500 bg-green-50"
                }
                if (isSelected) {
                  return "ring-2 ring-primary bg-primary/5"
                }
                if (canEnroll) {
                  return "hover:ring-1 hover:ring-border"
                }
                return "opacity-60 cursor-not-allowed"
              })()
              const prerequisiteSuffix = prerequisiteStatus.unmetPrerequisites.length === 1 ? "" : "s"
              return (
                <Card
                  key={lesson.id}
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${cardAppearance}`}
                  onClick={() => isEnrolledInCourse && canEnroll && handleLessonToggle(lesson.id, lesson.title)}
                >
                  <CardHeader>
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
                      </Badge>
                    </div>
                    {/* Show classroom information if enrolled with timeslot */}
                    {isEnrolled && enrollment?.classroomId && enrollment?.startTime && enrollment?.endTime && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                        <div className="text-sm font-medium text-blue-900 mb-2">Enrolled Schedule</div>
                        
                        {/* Classroom */}
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-blue-700">📍</span>
                          <span className="text-blue-700 font-medium">Classroom:</span>
                          <span className="text-blue-800">{enrollment.classroomDetails?.name || "Unknown Classroom"}</span>
                        </div>

                        {/* Location */}
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-blue-700">🏫</span>
                          <span className="text-blue-700 font-medium">Location:</span>
                          <span className="text-blue-800">
                            {enrollment.classroomDetails?.type === "Online"
                              ? (enrollment.classroomDetails?.link || "Online Classroom")
                              : (enrollment.classroomDetails?.location || "Physical Classroom")
                            }
                          </span>
                        </div>

                        {/* Start Date */}
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-blue-700">📅</span>
                          <span className="text-blue-700 font-medium">Start Date:</span>
                          <span className="text-blue-800">
                            {enrollment.scheduleDetails?.startDate 
                              ? new Date(enrollment.scheduleDetails.startDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short', 
                                  day: 'numeric'
                                })
                              : new Date(enrollment.startTime).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })
                            }
                          </span>
                        </div>

                        {/* Duration */}
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-blue-700">⏱</span>
                          <span className="text-blue-700 font-medium">Duration:</span>
                          <span className="text-blue-800">{enrollment.scheduleDetails?.durationWeeks || 2} weeks</span>
                        </div>

                        {/* Time */}
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-blue-700">🕓</span>
                          <span className="text-blue-700 font-medium">Time:</span>
                          <span className="text-blue-800">
                            {new Date(enrollment.startTime).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            })} - {new Date(enrollment.endTime).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true
                            })}
                          </span>
                        </div>

                        {/* Enrolled Count */}
                        {enrollment.scheduleDetails && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-blue-700">👥</span>
                            <span className="text-blue-700 font-medium">Enrolled:</span>
                            <span className={`text-blue-800 ${enrollment.scheduleDetails.enrolledCount >= enrollment.scheduleDetails.maxCapacity ? 'text-red-600 font-medium' : ''}`}>
                              {enrollment.scheduleDetails.enrolledCount} / {enrollment.scheduleDetails.maxCapacity} students
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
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

                        {enrollment.progress === 100 ? (
                          <div className="flex items-center gap-2 mt-2 text-green-600 text-sm">
                            <CheckCircle className="w-4 h-4" />
                            Completed
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            className="mt-2 w-full"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCompleteLesson(lesson.id)
                            }}
                            disabled={completingLesson === lesson.id}
                          >
                            {completingLesson === lesson.id ? "Marking Complete..." : "Mark as Done"}
                          </Button>
                        )}
                      </div>
                    )}
                    {!prerequisiteStatus.isMet && !isEnrolled && (
                      <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
                        <div className="flex items-center gap-2 text-yellow-800 text-sm">
                          <Clock className="w-4 h-4" />
                          <span>Prerequisites required</span>
                        </div>
                        <div className="text-xs text-yellow-700 mt-1">
                          Complete the following lesson{prerequisiteSuffix} first:
                        </div>
                        <div className="text-xs text-yellow-700 mt-1 space-y-1">
                          {prerequisiteStatus.unmetPrerequisites.map((prereqId: string) => (
                            <div key={prereqId} className="flex items-center gap-1">
                              <span>•</span>
                              <span>{getLessonName(prereqId)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground">
                      Designer: {lesson.designer}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Progress Summary */}
          {enrolledLessons.length > 0 && (
            <Card className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{enrolledLessons.length}</div>
                    <div className="text-sm text-green-700">Lessons Started</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {enrolledLessons.filter(e => e.progress === 100).length}
                    </div>
                    <div className="text-sm text-blue-700">Lessons Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Math.round(enrolledLessons.reduce((sum, e) => sum + (e.progress || 0), 0) / enrolledLessons.length)}%
                    </div>
                    <div className="text-sm text-purple-700">Average Progress</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <Card className="max-w-2xl mx-auto text-center p-8 border-dashed">
          <CardContent>
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">Not Enrolled Yet</h3>
            <p className="text-muted-foreground mb-6">
              You need to enroll in this course first before you can access the lessons.
            </p>
            <Button onClick={() => router.push('/student/enrollment')} className="mr-4">
              Browse Courses
            </Button>
            <Button variant="outline" onClick={() => router.push('/student/dashboard')}>
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Timeslot Selector */}
      {selectedLessonForTimeslot && (
        <LessonTimeslotSelector
          isOpen={timeslotSelectorOpen}
          onClose={() => {
            setTimeslotSelectorOpen(false)
            setSelectedLessonForTimeslot(null)
            setSelectedLessons([])
          }}
          lessonId={selectedLessonForTimeslot.id}
          lessonTitle={selectedLessonForTimeslot.title}
          courseId={courseId}
          onEnrolled={handleTimeslotEnrolled}
        />
      )}
    </div>
  )
}