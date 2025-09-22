"use client"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Checkbox } from "@/components/ui/checkbox"
import { BookOpen, Users, Check } from "lucide-react"

interface Course {
  id: string
  title: string
  lessons?: string[]
}

interface Lesson {
  id: string
  title: string
  description: string
  credits: number
  status: string
  courseId: string
}

interface AssignLessonModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (lessonIds: string[]) => Promise<void>
  courses: Course[]
  currentLessonIds: string[] // Already assigned lessons
  classroomName: string
}

export function AssignLessonModal({
  isOpen,
  onClose,
  onSubmit,
  courses,
  currentLessonIds,
  classroomName,
}: AssignLessonModalProps) {
  const [selectedLessons, setSelectedLessons] = useState<string[]>([])
  // Initialize selectedLessons with currentLessonIds when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedLessons(currentLessonIds)
    }
  }, [isOpen, currentLessonIds])
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Create a stable reference for currentLessonIds to prevent infinite loops
  const currentLessonIdsStr = useMemo(() => 
    currentLessonIds.sort().join(','), [currentLessonIds]
  )

  // Fetch lessons for all courses
  useEffect(() => {
    if (courses.length > 0 && isOpen) {
      Promise.all(
        courses.map(course =>
          fetch(`/api/lessons?courseId=${course.id}`)
            .then(res => res.json())
            .then(lessons => ({ courseId: course.id, lessons }))
        )
      )
        .then(results => {
          const lessonMap: Record<string, Lesson[]> = {}
          results.forEach(({ courseId, lessons }) => {
            // Show ALL lessons for the course, so user can unassign as well
            lessonMap[courseId] = lessons
          })
          setLessonsByCourse(lessonMap)
        })
        .catch(console.error)
    }
  }, [courses.length, isOpen, currentLessonIdsStr])

  const handleLessonToggle = (lessonId: string) => {
    setSelectedLessons(prev =>
      prev.includes(lessonId)
        ? prev.filter(id => id !== lessonId)
        : [...prev, lessonId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    console.log('Submit triggered with lessons:', selectedLessons)
    
    if (selectedLessons.length === 0) {
      alert("Please select at least one lesson to assign")
      return
    }

    setIsSubmitting(true)
    try {
      console.log('Calling onSubmit with lessons:', selectedLessons)
      await onSubmit(selectedLessons)
      setSelectedLessons([])
      onClose()
    } catch (error) {
      console.error('Failed to assign lessons:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getSelectedLessonsData = () => {
    const allLessons = Object.values(lessonsByCourse).flat()
    return selectedLessons.map(lessonId => 
      allLessons.find(lesson => lesson.id === lessonId)
    ).filter(Boolean)
  }

  const getCourseLessonCount = (courseId: string) => {
    return lessonsByCourse[courseId]?.length || 0
  }

  const getSelectedLessonCount = (courseId: string) => {
    const courseLessons = lessonsByCourse[courseId] || []
    return courseLessons.filter(lesson => selectedLessons.includes(lesson.id)).length
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign Additional Lessons to {classroomName}</DialogTitle>
          {/* Debug info */}
          <div className="text-xs text-gray-500">
            Debug: Selected lessons count: {selectedLessons.length} | 
            Available courses: {courses.length} | 
            Lesson sets loaded: {Object.keys(lessonsByCourse).length}
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Selected Lessons Summary */}
          {selectedLessons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" />
                  Selected Lessons ({selectedLessons.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 md:grid-cols-2">
                  {getSelectedLessonsData().map((lesson) => (
                    <Badge key={lesson?.id} variant="secondary" className="justify-start">
                      {lesson?.title}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Course Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select Lessons from Courses</h3>
            
            {courses.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No courses available</p>
                </CardContent>
              </Card>
            ) : (
              <Accordion type="multiple" className="w-full">
                {courses.map((course) => {
                  const lessonCount = getCourseLessonCount(course.id)
                  const selectedCount = getSelectedLessonCount(course.id)
                  
                  return (
                    <AccordionItem key={course.id} value={course.id}>
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center justify-between w-full mr-4">
                          <div className="flex items-center gap-3">
                            <BookOpen className="w-5 h-5 text-blue-600" />
                            <div className="text-left">
                              <h3 className="font-semibold">{course.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                {lessonCount} available lessons
                              </p>
                            </div>
                          </div>
                          {selectedCount > 0 && (
                            <Badge variant="secondary">
                              {selectedCount} selected
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="pt-4">
                          {lessonsByCourse[course.id]?.length === 0 ? (
                            <p className="text-sm text-muted-foreground py-4">
                              All lessons from this course are already assigned to this classroom.
                            </p>
                          ) : (
                            <div className="grid gap-3 md:grid-cols-2">
                              {lessonsByCourse[course.id]?.map((lesson) => (
                                <Card
                                  key={lesson.id}
                                  className={`transition-all cursor-pointer select-none ${
                                    selectedLessons.includes(lesson.id)
                                      ? 'ring-2 ring-blue-500 bg-blue-50'
                                      : 'hover:shadow-md'
                                  }`}
                                  onClick={() => handleLessonToggle(lesson.id)}
                                >
                                  <CardContent className="p-4">
                                    <div className="flex-1 min-w-0">
                                      <h4 className="font-medium text-sm leading-tight">
                                        {lesson.title}
                                      </h4>
                                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                        {lesson.description}
                                      </p>
                                      <div className="flex items-center gap-2 mt-2">
                                        <Badge variant="outline" className="text-xs">
                                          {lesson.credits} credits
                                        </Badge>
                                        <Badge
                                          variant={lesson.status === 'published' ? 'default' : 'secondary'}
                                          className="text-xs"
                                        >
                                          {lesson.status}
                                        </Badge>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className={selectedLessons.length === 0 ? "opacity-50" : ""}
            >
              {isSubmitting ? "Assigning..." : `Assign ${selectedLessons.length} Lesson${selectedLessons.length !== 1 ? 's' : ''}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}