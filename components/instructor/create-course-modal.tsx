"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface CreateCourseModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (course: any) => void
  director: string
  initialValues?: any
}

export function CreateCourseModal({
  isOpen,
  onClose,
  onSubmit,
  director,
  initialValues,
}: CreateCourseModalProps) {
  const [id, setId] = useState(initialValues?.id || "")
  const [title, setTitle] = useState(initialValues?.title || "")
  const [status, setStatus] = useState<"active" | "inactive">(initialValues?.status || "inactive")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setId(initialValues?.id || "")
    setTitle(initialValues?.title || "")
    setStatus(initialValues?.status || "inactive")
  }, [initialValues])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    await onSubmit({
      id,
      title,
      director,
      status,
      studentsEnrolled: initialValues?.studentsEnrolled || [],
      classrooms: initialValues?.classrooms || [],
      lessons: initialValues?.lessons || [],
      totalCredit: initialValues?.totalCredit || 0,
    })
    setIsSubmitting(false)
    setId("")
    setTitle("")
    setStatus("inactive")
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
          <Input
            value={director}
            readOnly
            className="bg-muted"
            placeholder="Course Director"
          />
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
