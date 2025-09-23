"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface EditLessonModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (lesson: any) => void
  lesson: any
  designer: string
  courses: any[] // Array of courses for the instructor
}

export function EditLessonModal({
  isOpen,
  onClose,
  onSubmit,
  lesson,
  designer,
  courses,
}: EditLessonModalProps) {
  const [id, setId] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [objective, setObjective] = useState("")
  const [readingList, setReadingList] = useState<string[]>([])
  const [readingInput, setReadingInput] = useState("")
  const [estimatedEffortPerWeek, setEstimatedEffortPerWeek] = useState("")
  const [prerequisites, setPrerequisites] = useState<string[]>([])
  const [prereqInput, setPrereqInput] = useState("")
  const [assignmentList, setAssignmentList] = useState<string[]>([])
  const [assignmentInput, setAssignmentInput] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [credits, setCredits] = useState<number | "">("")
  const [selectedCourseId, setSelectedCourseId] = useState<string>("")

  // Populate form when lesson changes
  useEffect(() => {
    if (lesson && isOpen) {
      setId(lesson.id || "")
      setTitle(lesson.title || "")
      setDescription(lesson.description || "")
      setObjective(lesson.objective || "")
      setReadingList(lesson.readingList || [])
      setEstimatedEffortPerWeek(lesson.estimatedEffortPerWeek?.toString() || "")
      setPrerequisites(lesson.prerequisites || [])
      setAssignmentList(lesson.assignmentList || [])
      setStatus(lesson.status || "draft")
      setCredits(lesson.credits || "")
      setSelectedCourseId(lesson.courseId || "")
    }
  }, [lesson, isOpen])

  const resetForm = () => {
    setId("")
    setTitle("")
    setDescription("")
    setObjective("")
    setReadingList([])
    setReadingInput("")
    setEstimatedEffortPerWeek("")
    setPrerequisites([])
    setPrereqInput("")
    setAssignmentList([])
    setAssignmentInput("")
    setStatus("draft")
    setCredits("")
    setSelectedCourseId("")
  }

  const handleAddReading = () => {
    if (readingInput.trim()) {
      setReadingList((prev) => [...prev, readingInput.trim()])
      setReadingInput("")
    }
  }

  const handleAddPrereq = () => {
    if (prereqInput.trim()) {
      setPrerequisites((prev) => [...prev, prereqInput.trim()])
      setPrereqInput("")
    }
  }

  const handleAddAssignment = () => {
    if (assignmentInput.trim()) {
      setAssignmentList((prev) => [...prev, assignmentInput.trim()])
      setAssignmentInput("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    await onSubmit({
      id,
      title,
      description,
      objective,
      readingList,
      estimatedEffortPerWeek: Number(estimatedEffortPerWeek),
      prerequisites,
      designer,
      status,
      assignmentList,
      courseId: selectedCourseId === "unassigned" ? undefined : selectedCourseId || undefined,
      credits: credits === "" ? undefined : credits,
    })
    setIsSubmitting(false)
    resetForm()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Lesson</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Unit ID */}
          <label htmlFor="lesson-unit-id" className="block text-sm font-medium mb-1">Unit Identifier (e.g. 1.1)</label>
          <Input
            id="lesson-unit-id"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
          />

          {/* Lesson Title */}
          <label htmlFor="lesson-title" className="block text-sm font-medium mb-1">Lesson Title</label>
          <Input
            id="lesson-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          {/* Course Selection */}
          <label className="block text-sm font-medium mb-1">Assign to Course</label>
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a course (or leave unassigned)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Lesson Description */}
          <label htmlFor="lesson-description" className="block text-sm font-medium mb-1">Lesson Description</label>
          <Textarea
            id="lesson-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          {/* Lesson Objective */}
          <label htmlFor="lesson-objective" className="block text-sm font-medium mb-1">Lesson Objective</label>
          <Textarea
            id="lesson-objective"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            required
          />

          {/* Reading List */}
          <label className="block text-sm font-medium mb-1">Reading List</label>
          <div className="flex gap-2 mb-2">
            <Input
              placeholder="Add reading material"
              value={readingInput}
              onChange={(e) => setReadingInput(e.target.value)}
            />
            <Button type="button" onClick={handleAddReading} disabled={!readingInput.trim()}>
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {readingList.map((item, idx) => (
              <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                {item}
                <button
                  type="button"
                  className="ml-1 text-xs"
                  onClick={() =>
                    setReadingList((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>

          {/* Estimated Effort */}
          <label htmlFor="lesson-effort" className="block text-sm font-medium mb-1">Estimated Effort Per Week (hours)</label>
          <Input
            id="lesson-effort"
            type="number"
            min={1}
            value={estimatedEffortPerWeek}
            onChange={(e) => setEstimatedEffortPerWeek(e.target.value)}
            required
          />

          {/* Prerequisites */}
          <label className="block text-sm font-medium mb-1">Prerequisites</label>
          <div className="flex gap-2 mb-2">
            <Input
              placeholder="Add prerequisite"
              value={prereqInput}
              onChange={(e) => setPrereqInput(e.target.value)}
            />
            <Button type="button" onClick={handleAddPrereq} disabled={!prereqInput.trim()}>
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {prerequisites.map((item, idx) => (
              <Badge key={idx} variant="outline" className="flex items-center gap-1">
                {item}
                <button
                  type="button"
                  className="ml-1 text-xs"
                  onClick={() =>
                    setPrerequisites((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>

          {/* Assignment List */}
          <label className="block text-sm font-medium mb-1">Assignment List</label>
          <div className="flex gap-2 mb-2">
            <Input
              placeholder="Add assignment"
              value={assignmentInput}
              onChange={(e) => setAssignmentInput(e.target.value)}
            />
            <Button type="button" onClick={handleAddAssignment} disabled={!assignmentInput.trim()}>
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {assignmentList.map((item, idx) => (
              <Badge key={idx} variant="outline" className="flex items-center gap-1">
                {item}
                <button
                  type="button"
                  className="ml-1 text-xs"
                  onClick={() =>
                    setAssignmentList((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>

          {/* Designer (readonly) */}
          <label htmlFor="lesson-designer" className="block text-sm font-medium mb-1">Designer</label>
          <Input id="lesson-designer" value={designer} readOnly className="bg-muted" />

          {/* Status */}
          <label className="block text-sm font-medium mb-1">Status</label>
          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="draft"
                checked={status === "draft"}
                onChange={() => setStatus("draft")}
              />
              Draft
            </label>
            <label className="flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="published"
                checked={status === "published"}
                onChange={() => setStatus("published")}
              />
              Published
            </label>
          </div>

          {/* Credits */}
          <label htmlFor="lesson-credits" className="block text-sm font-medium mb-1">Credits (max 30)</label>
          <Input
            id="lesson-credits"
            type="number"
            min={1}
            max={30}
            value={credits === "" ? "" : credits}
            onChange={e => {
              const val = e.target.value;
              // Allow empty string for clearing the field
              if (val === "") {
                setCredits("");
              } else {
                const num = Number(val);
                // Only set if valid number and within range
                if (!isNaN(num) && num <= 30 && num >= 1) {
                  setCredits(num);
                }
              }
            }}
            required
          />

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Lesson"}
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