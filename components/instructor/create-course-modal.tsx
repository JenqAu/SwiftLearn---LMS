"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  const [selectedDirector, setSelectedDirector] = useState("")
  const [status, setStatus] = useState<"active" | "inactive">(initialValues?.status || "inactive")
  const [publishStatus, setPublishStatus] = useState<"draft" | "published">(initialValues?.publishStatus || "draft")
  const [numberOfLessons, setNumberOfLessons] = useState<string | number>(initialValues?.numberOfLessons || 1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setId(initialValues?.id || "")
    setTitle(initialValues?.title || "")

    // Set selectedDirector to the ID that matches the director name
    if (initialValues?.director) {
      const instructor = instructors.find(inst => `${inst.firstName} ${inst.lastName}` === initialValues.director)
      setSelectedDirector(instructor?.id || initialValues.director)
    } else if (director) {
      const instructor = instructors.find(inst => `${inst.firstName} ${inst.lastName}` === director)
      setSelectedDirector(instructor?.id || "")
    } else {
      setSelectedDirector("")
    }

    setStatus(initialValues?.status || "inactive")
    setPublishStatus(initialValues?.publishStatus || "draft")
    setNumberOfLessons(initialValues?.numberOfLessons || 1)
  }, [initialValues, director, instructors])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    console.log('========== MODAL SUBMIT ==========')
    console.log('numberOfLessons value:', numberOfLessons, 'type:', typeof numberOfLessons)
    
    // Ensure numberOfLessons is a valid number
    const numLessons = typeof numberOfLessons === 'string' ? parseInt(numberOfLessons) : numberOfLessons
    console.log('Parsed numLessons:', numLessons)
    
    if (!numLessons || numLessons < 1 || numLessons > 20) {
      alert("Please enter a valid number of lessons (1-20)")
      return
    }
    
    // Force status to inactive for new courses (when creating, not editing)
    const courseStatus = initialValues ? status : "inactive"
    
    // Validate publish status - can only publish if total credits >= 30
    if (initialValues && publishStatus === "published" && (initialValues.totalCredit || 0) < 30) {
      alert("Cannot publish course: Total credits must be 30 or more. Current total: " + (initialValues.totalCredit || 0))
      return
    }
    
    console.log('Validation passed, submitting with:', {
      id,
      title,
      director: selectedDirector,
      status: courseStatus,
      publishStatus,
      numberOfLessons: numLessons
    })
    
    setIsSubmitting(true)
    await onSubmit({
      id,
      title,
      director: selectedDirector,
      status: courseStatus,
      publishStatus,
      studentsEnrolled: initialValues?.studentsEnrolled || [],
      classrooms: initialValues?.classrooms || [],
      numberOfLessons: numLessons,
      totalCredit: initialValues?.totalCredit || 0,
    })
    console.log('onSubmit completed')
    setIsSubmitting(false)
    setId("")
    setTitle("")
    setSelectedDirector("")
    setStatus("inactive")
    setPublishStatus("draft")
    setNumberOfLessons(1)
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

          {/* Publish Status */}
          {initialValues && (
            <div className="flex gap-4 items-center">
              <label>Publish Status:</label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="publishStatus"
                  value="draft"
                  checked={publishStatus === "draft"}
                  onChange={() => setPublishStatus("draft")}
                />
                Draft
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="publishStatus"
                  value="published"
                  checked={publishStatus === "published"}
                  onChange={() => setPublishStatus("published")}
                  disabled={(initialValues.totalCredit || 0) < 30}
                />
                Published {(initialValues.totalCredit || 0) < 30 && "(Requires 30 total credits)"}
              </label>
            </div>
          )}

          {/* Number of Lessons */}
          {!initialValues && (
            <div className="space-y-2">
              <label htmlFor="number-of-lessons" className="block text-sm font-medium mb-1">Number of Lessons</label>
              <Input
                id="number-of-lessons"
                type="number"
                value={numberOfLessons || ""}
                onChange={(e) => {
                  const value = e.target.value
                  if (value === "") {
                    setNumberOfLessons("")
                  } else {
                    const num = parseInt(value)
                    if (!isNaN(num) && num >= 1 && num <= 20) {
                      setNumberOfLessons(num)
                    }
                  }
                }}
                required
              />
              <p className="text-xs text-muted-foreground">
                Placeholder lessons will be created for this course. You can edit them later.
              </p>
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
