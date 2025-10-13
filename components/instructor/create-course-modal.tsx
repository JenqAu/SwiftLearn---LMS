"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/lib/auth-context"

interface CreateCourseModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (course: any) => void
  director?: string
  initialValues?: any
}

export function CreateCourseModal({
  isOpen,
  onClose,
  onSubmit,
  director,
  initialValues,
}: CreateCourseModalProps) {
  const { instructors } = useAuth()
  const [id, setId] = useState(initialValues?.id || "")
  const [title, setTitle] = useState(initialValues?.title || "")
  const [selectedDirector, setSelectedDirector] = useState(initialValues?.director || director || "")
  const [status, setStatus] = useState<"active" | "inactive">(initialValues?.status || "inactive")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [availableLessons, setAvailableLessons] = useState<any[]>([])
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>(initialValues?.lessons?.map((l: any) => l.id) || [])

  useEffect(() => {
    setId(initialValues?.id || "")
    setTitle(initialValues?.title || "")
    setSelectedDirector(initialValues?.director || director || "")
    setStatus(initialValues?.status || "inactive")
    setSelectedLessonIds(initialValues?.lessons?.map((l: any) => l.id) || [])
  }, [initialValues, director])

  useEffect(() => {
    if (isOpen && !initialValues) {
      // Only fetch unassigned lessons when creating a new course
      fetchUnassignedLessons()
    }
  }, [isOpen, initialValues])

  const fetchUnassignedLessons = async () => {
    try {
      const response = await fetch('/api/lessons?courseId=null')
      if (response.ok) {
        const lessons = await response.json()
        setAvailableLessons(lessons)
      }
    } catch (error) {
      console.error('Failed to fetch unassigned lessons:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    const selectedLessons = availableLessons.filter(lesson => selectedLessonIds.includes(lesson.id))
    await onSubmit({
      id,
      title,
      director: selectedDirector,
      status,
      studentsEnrolled: initialValues?.studentsEnrolled || [],
      classrooms: initialValues?.classrooms || [],
      lessons: selectedLessons,
      totalCredit: initialValues?.totalCredit || 0,
    })
    setIsSubmitting(false)
    setId("")
    setTitle("")
    setSelectedDirector("")
    setStatus("inactive")
    setSelectedLessonIds([])
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialValues ? "Edit Course" : "Create New Course"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="course-id" className="block text-sm font-medium mb-1">Course ID</label>
          <Input
            id="course-id"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
            disabled={!!initialValues}
          />
          <label htmlFor="course-title" className="block text-sm font-medium mb-1">Course Title</label>
          <Input
            id="course-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <label htmlFor="course-director" className="block text-sm font-medium mb-1">Course Director</label>
          <select
            id="course-director"
            value={selectedDirector || ""}
            onChange={(e) => {
              setSelectedDirector(e.target.value)
            }}
            className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
          >
            <option value="">Select a course director</option>
            {instructors.length === 0 ? (
              <option disabled>Loading instructors...</option>
            ) : (
              instructors.map((instructor, index) => (
                <option key={`${instructor.id}-${index}`} value={instructor.id}>
                  {instructor.firstName} {instructor.lastName}
                </option>
              ))
            )}
          </select>
          <div className="flex gap-4 items-center">
            <label>Status:</label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="inactive"
                checked={status === "inactive"}
                onChange={() => setStatus("inactive")}
              />
              Inactive
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="active"
                checked={status === "active"}
                onChange={() => setStatus("active")}
              />
              Active
            </label>
          </div>

          {/* Lesson Selection */}
          {!initialValues && (
            <div className="space-y-2">
              <label className="block text-sm font-medium mb-1">Select Lessons to Include</label>
              <ScrollArea className="h-48 w-full border rounded-md p-2">
                {availableLessons.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No unassigned lessons available</p>
                ) : (
                  <div className="space-y-2">
                    {availableLessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        onClick={() => {
                          if (selectedLessonIds.includes(lesson.id)) {
                            setSelectedLessonIds(prev => prev.filter(id => id !== lesson.id))
                          } else {
                            setSelectedLessonIds(prev => [...prev, lesson.id])
                          }
                        }}
                        className={`p-3 border rounded-md cursor-pointer transition-colors hover:bg-muted/50 ${
                          selectedLessonIds.includes(lesson.id)
                            ? 'bg-primary/10 border-primary'
                            : 'bg-background border-border'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{lesson.title}</div>
                            <div className="text-xs text-muted-foreground">ID: {lesson.id} • Credits: {lesson.credits} • Designer: {lesson.designer}</div>
                          </div>
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            selectedLessonIds.includes(lesson.id)
                              ? 'bg-primary border-primary'
                              : 'border-muted-foreground'
                          }`}>
                            {selectedLessonIds.includes(lesson.id) && (
                              <div className="w-2 h-2 bg-primary-foreground rounded-full"></div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
              {selectedLessonIds.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="text-sm text-muted-foreground">Selected ({selectedLessonIds.length}):</span>
                  {selectedLessonIds.map(id => {
                    const lesson = availableLessons.find(l => l.id === id)
                    return lesson ? (
                      <Badge key={id} variant="secondary" className="text-xs">
                        {lesson.title}
                      </Badge>
                    ) : null
                  })}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (initialValues ? "Saving..." : "Creating...") : initialValues ? "Save Changes" : "Create Course"}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
