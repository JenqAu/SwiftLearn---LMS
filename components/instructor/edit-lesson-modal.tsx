"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import { MapPin, Globe, Users, Clock } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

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
  const { user, instructors } = useAuth()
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
  const [existingLessons, setExistingLessons] = useState<any[]>([])
  const [selectedDesigner, setSelectedDesigner] = useState<string>(designer || user?.email || "")
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<string[]>([])
  const [courseCreditsInfo, setCourseCreditsInfo] = useState<{
    totalUsed: number
    remaining: number
    maxCredits: number
  }>({ totalUsed: 0, remaining: 30, maxCredits: 30 })
  const [creditError, setCreditError] = useState<string>("")
  const [classrooms, setClassrooms] = useState<any[]>([])
  const [classroomAllocations, setClassroomAllocations] = useState<Array<{
    id: string
    classroomId: string
    startDate: string
    durationWeeks: number
    startTime: string
    endTime: string
    duration: number
  }>>([])
  const [duplicateSchedules, setDuplicateSchedules] = useState<Set<number>>(new Set())
  const [conflictingSchedules, setConflictingSchedules] = useState<Set<number>>(new Set())
  const [allLessonAllocations, setAllLessonAllocations] = useState<any[]>([])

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
      setSelectedPrerequisites(lesson.prerequisites || [])
      setAssignmentList(lesson.assignmentList || [])
      setStatus(lesson.status || "draft")
      setCredits(lesson.credits || "")
      setSelectedCourseId(lesson.courseId || "")
      // Reset classroom allocations when lesson changes
      setClassroomAllocations([])
    }
  }, [lesson, isOpen])

  // Fetch existing lessons by the instructor when modal opens
  useEffect(() => {
    const activeDesigner = selectedDesigner || designer
    if (isOpen && activeDesigner) {
      fetch(`/api/lessons?designer=${encodeURIComponent(activeDesigner)}`)
        .then(res => res.json())
        .then(lessons => {
          // Filter out the current lesson being edited and lessons that would create circular dependencies
          setExistingLessons(lessons.filter((l: any) => l.id !== lesson?.id))
          // Calculate credits for initially selected course
          calculateCourseCredits(selectedCourseId, lessons, lesson?.id)
        })
        .catch(console.error)
    }
  }, [isOpen, designer, lesson?.id, selectedDesigner])

  // Recalculate credits when course selection changes
  useEffect(() => {
    calculateCourseCredits(selectedCourseId, existingLessons, lesson?.id)
  }, [selectedCourseId, existingLessons, lesson?.id])

  // Fetch classrooms when modal opens
  useEffect(() => {
    if (isOpen) {
      fetch('/api/classrooms')
        .then(res => res.json())
        .then(data => {
          setClassrooms(data)
        })
        .catch(console.error)
    }
  }, [isOpen])

  // Fetch all lesson-classroom allocations when modal opens
  useEffect(() => {
    if (isOpen) {
      fetch('/api/lesson-classroom')
        .then(res => res.json())
        .then(data => {
          setAllLessonAllocations(data)
        })
        .catch(console.error)
    }
  }, [isOpen])

  // Load existing allocations when lesson changes
  useEffect(() => {
    if (lesson && isOpen) {
      fetch(`/api/lesson-classroom?lessonId=${lesson.id}`)
        .then(res => res.json())
        .then(allocations => {
          const allocArray = allocations.map((alloc: any, index: number) => {
            const startDateTime = new Date(alloc.startTime)
            const endDateTime = new Date(alloc.endTime)
            
            // Recalculate duration based on the actual datetime values
            const duration = Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60))
            
            // Extract the start date (YYYY-MM-DD format)
            const startDate = startDateTime.toISOString().split('T')[0]
            
            // Calculate duration in weeks (default to 2 if not available)
            const durationWeeks = alloc.durationWeeks || 2
            
            return {
              id: `existing-${index}`,
              classroomId: alloc.classroomId,
              startDate: startDate,
              durationWeeks: durationWeeks,
              startTime: startDateTime.toTimeString().slice(0, 5), // HH:MM format
              endTime: endDateTime.toTimeString().slice(0, 5), // HH:MM format
              duration: duration
            }
          })
          setClassroomAllocations(allocArray)
        })
        .catch(console.error)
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
    setSelectedPrerequisites([])
    setAssignmentList([])
    setAssignmentInput("")
    setStatus("draft")
    setCredits("")
    setSelectedCourseId("")
    setCreditError("")
    setClassroomAllocations([])
    setDuplicateSchedules(new Set())
    setConflictingSchedules(new Set())
  }

  // Calculate course credits info (excluding current lesson for edit)
  const calculateCourseCredits = (courseId: string, lessons: any[], currentLessonId?: string) => {
    if (!courseId || courseId === "unassigned") {
      setCourseCreditsInfo({ totalUsed: 0, remaining: 30, maxCredits: 30 })
      return
    }

    const courseLessons = lessons.filter(lesson => lesson.courseId === courseId && lesson.id !== currentLessonId)
    const totalUsed = courseLessons.reduce((sum, lesson) => sum + (lesson.credits || 0), 0)
    const remaining = 30 - totalUsed
    setCourseCreditsInfo({ totalUsed, remaining, maxCredits: 30 })
  }

  const handleAddReading = () => {
    if (readingInput.trim()) {
      setReadingList((prev) => [...prev, readingInput.trim()])
      setReadingInput("")
    }
  }

  const handlePrerequisiteToggle = (lessonId: string) => {
    setSelectedPrerequisites(prev =>
      prev.includes(lessonId)
        ? prev.filter(id => id !== lessonId)
        : [...prev, lessonId]
    )
  }

  const handleCreditsChange = (value: string) => {
    setCreditError("")
    
    if (value === "") {
      setCredits("")
      return
    }

    const num = Number(value)
    if (isNaN(num) || num < 1) {
      setCreditError("Credits must be a positive number")
      return
    }

    if (selectedCourseId && selectedCourseId !== "unassigned") {
      if (num > courseCreditsInfo.remaining) {
        setCreditError(`You only have ${courseCreditsInfo.remaining} remaining credits available for this course.`)
        setCredits(num) // Still set the value but show error
        return
      }
    } else if (num > 30) {
      setCreditError("Maximum credits per course is 30")
      setCredits(num) // Still set the value but show error
      return
    }

    setCredits(num)
  }

  const addClassroomAllocation = () => {
    const newAllocation = {
      id: `alloc-${Date.now()}`,
      classroomId: "",
      startDate: "",
      durationWeeks: 2,
      startTime: "",
      endTime: "",
      duration: 0
    }
    setClassroomAllocations(prev => [...prev, newAllocation])
  }

  const removeClassroomAllocation = (allocationId: string) => {
    setClassroomAllocations(prev => prev.filter(alloc => alloc.id !== allocationId))
  }

  const updateClassroomAllocation = (allocationId: string, field: string, value: any) => {
    setClassroomAllocations(prev => prev.map(alloc => {
      if (alloc.id !== allocationId) return alloc
      
      const updated = { ...alloc, [field]: value }
      
      // Auto-calculate duration when start/end times change
      if (field === 'startTime' || field === 'endTime') {
        if (updated.startTime && updated.endTime) {
          const startDateTime = new Date(`2024-01-01T${updated.startTime}`) // Use a dummy date for time calculation
          const endDateTime = new Date(`2024-01-01T${updated.endTime}`)
          if (endDateTime > startDateTime) {
            updated.duration = Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60))
          }
        }
      }
      
      return updated
    }))
  }

  // Check for duplicate schedules and conflicts with other lessons whenever allocations change
  useEffect(() => {
    const duplicates = new Set<number>()
    const conflicts = new Set<number>()
    const scheduleMap = new Map<string, number>()
    
    // Check for duplicates within current allocations
    classroomAllocations.forEach((alloc, index) => {
      // Only check if all fields are filled
      if (alloc.classroomId && alloc.startDate && alloc.startTime && alloc.endTime) {
        const scheduleKey = `${alloc.classroomId}-${alloc.startDate}-${alloc.durationWeeks}-${alloc.startTime}-${alloc.endTime}`
        
        if (scheduleMap.has(scheduleKey)) {
          // Mark both the original and duplicate
          duplicates.add(scheduleMap.get(scheduleKey)!)
          duplicates.add(index)
        } else {
          scheduleMap.set(scheduleKey, index)
        }
      }
    })
    
    // Check for conflicts with other lessons
    classroomAllocations.forEach((alloc, index) => {
      if (alloc.classroomId && alloc.startDate && alloc.startTime && alloc.endTime) {
        // Find conflicting allocations from other lessons
        const conflictingAlloc = allLessonAllocations.find(existingAlloc => {
          // Skip allocations from the current lesson being edited
          if (existingAlloc.lessonId === lesson?.id) return false
          
          // Check if the schedule matches exactly
          const existingStartDate = new Date(existingAlloc.startTime).toISOString().split('T')[0]
          const existingStartTime = new Date(existingAlloc.startTime).toTimeString().slice(0, 5)
          const existingEndTime = new Date(existingAlloc.endTime).toTimeString().slice(0, 5)
          
          return (
            existingAlloc.classroomId === alloc.classroomId &&
            existingStartDate === alloc.startDate &&
            existingAlloc.durationWeeks === alloc.durationWeeks &&
            existingStartTime === alloc.startTime &&
            existingEndTime === alloc.endTime
          )
        })
        
        if (conflictingAlloc) {
          conflicts.add(index)
        }
      }
    })
    
    setDuplicateSchedules(duplicates)
    setConflictingSchedules(conflicts)
  }, [classroomAllocations, allLessonAllocations, lesson?.id])

  const handleAddAssignment = () => {
    if (assignmentInput.trim()) {
      setAssignmentList((prev) => [...prev, assignmentInput.trim()])
      setAssignmentInput("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate classroom allocations
    for (const alloc of classroomAllocations) {
      if (!alloc.classroomId || !alloc.startDate || !alloc.startTime || !alloc.endTime) {
        alert(`Please complete all fields for each classroom allocation`)
        return
      }
      const startDateTime = new Date(`2024-01-01T${alloc.startTime}`) // Use dummy date for validation
      const endDateTime = new Date(`2024-01-01T${alloc.endTime}`)
      if (startDateTime >= endDateTime) {
        alert(`End time must be after start time for ${classrooms.find(c => c.id === alloc.classroomId)?.name}`)
        return
      }
    }
    
    setIsSubmitting(true)
    await onSubmit({
      id,
      title,
      description,
      objective,
      readingList,
      estimatedEffortPerWeek: Number(estimatedEffortPerWeek),
      prerequisites: selectedPrerequisites,
      designer: selectedDesigner || designer,
      status,
      assignmentList,
      courseId: selectedCourseId === "unassigned" ? undefined : selectedCourseId || undefined,
      credits: credits === "" ? undefined : credits,
      classroomAllocations: classroomAllocations.map(alloc => {
        if (!alloc.classroomId || !alloc.startDate || !alloc.startTime || !alloc.endTime) {
          throw new Error(`Incomplete allocation`)
        }
        
        return {
          classroomId: alloc.classroomId,
          startDate: alloc.startDate,
          durationWeeks: alloc.durationWeeks,
          startTime: alloc.startTime,
          endTime: alloc.endTime,
          duration: alloc.duration
        }
      })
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
          <div className="space-y-3">
            <label className="block text-sm font-medium">Prerequisites</label>
            <p className="text-sm text-muted-foreground">
              Select lessons that must be completed before this lesson can be enrolled in.
            </p>

            {existingLessons.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                No existing lessons found. Prerequisites can be added after creating your first lessons.
              </p>
            ) : (
              <ScrollArea className="h-48 border rounded-md p-3">
                <div className="space-y-2">
                  {existingLessons.map((lessonItem) => (
                    <Card
                      key={lessonItem.id}
                      className={`transition-all cursor-pointer select-none ${
                        selectedPrerequisites.includes(lessonItem.id)
                          ? 'ring-2 ring-blue-500 bg-blue-50'
                          : 'hover:shadow-md'
                      }`}
                      onClick={() => handlePrerequisiteToggle(lessonItem.id)}
                    >
                      <CardContent className="p-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm leading-tight">
                            {lessonItem.title}
                          </h4>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {lessonItem.description}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {lessonItem.credits} credits
                            </Badge>
                            <Badge
                              variant={lessonItem.status === 'published' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {lessonItem.status}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}

            {selectedPrerequisites.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Selected Prerequisites:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedPrerequisites.map((lessonId) => {
                    const lessonItem = existingLessons.find(l => l.id === lessonId)
                    return (
                      <Badge key={lessonId} variant="secondary" className="flex items-center gap-1">
                        {lessonItem ? lessonItem.title : lessonId}
                        <button
                          type="button"
                          className="ml-1 text-xs hover:text-destructive"
                          onClick={() => handlePrerequisiteToggle(lessonId)}
                        >
                          ×
                        </button>
                      </Badge>
                    )
                  })}
                </div>
              </div>
            )}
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

          {/* Designer (selectable) */}
          <label htmlFor="lesson-designer" className="block text-sm font-medium mb-1">Designer</label>
          {instructors && instructors.length > 0 ? (
            <Select value={selectedDesigner} onValueChange={setSelectedDesigner}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select lesson designer" />
              </SelectTrigger>
              <SelectContent>
                {instructors.map((inst: any) => (
                  <SelectItem key={inst.id || inst.email} value={inst.email}>
                    {inst.title ? `${inst.title} ` : ''}{inst.firstName} {inst.lastName} {inst.email ? `(${inst.email})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input id="lesson-designer" value={designer} readOnly className="bg-muted" />
          )}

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
          <div className="space-y-2">
            <label htmlFor="lesson-credits" className="block text-sm font-medium mb-1">
              Credits {selectedCourseId && selectedCourseId !== "unassigned" ? `(Remaining: ${courseCreditsInfo.remaining} / ${courseCreditsInfo.maxCredits})` : "(max 30)"}
            </label>
            
            {selectedCourseId && selectedCourseId !== "unassigned" && (
              <div className="text-sm text-muted-foreground mb-2">
                Current total credits used: {courseCreditsInfo.totalUsed} / {courseCreditsInfo.maxCredits}
              </div>
            )}
            
            <Input
              id="lesson-credits"
              type="number"
              min={1}
              max={selectedCourseId && selectedCourseId !== "unassigned" ? courseCreditsInfo.remaining : 30}
              value={credits === "" ? "" : credits}
              onChange={e => handleCreditsChange(e.target.value)}
              required
              className={creditError ? "border-red-500" : ""}
            />
            
            {creditError && (
              <p className="text-sm text-red-600">{creditError}</p>
            )}
          </div>

          {/* Classroom Allocation */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium">Classroom Schedules</label>
              <Button type="button" onClick={addClassroomAllocation} variant="outline" size="sm">
                Add Schedule
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Add classroom schedules for this lesson. You can schedule the same classroom multiple times with different dates and times.
            </p>

            {classrooms.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                No classrooms available. Create classrooms first before scheduling lessons.
              </p>
            ) : classroomAllocations.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-muted-foreground/25 rounded-lg">
                <p className="text-sm text-muted-foreground mb-4">
                  No schedules added yet. Click "Add Schedule" to get started.
                </p>
                <Button type="button" onClick={addClassroomAllocation} variant="outline">
                  Add First Schedule
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {classroomAllocations.map((allocation, index) => {
                  const isDuplicate = duplicateSchedules.has(index)
                  const hasConflict = conflictingSchedules.has(index)
                  return (
                  <Card key={allocation.id} className={`p-4 ${isDuplicate ? 'border-2 border-red-500 bg-red-50' : hasConflict ? 'border-2 border-orange-500 bg-orange-50' : ''}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium">Schedule #{index + 1}</h4>
                        {isDuplicate && (
                          <Badge variant="destructive" className="text-xs">
                            ⚠️ Duplicate
                          </Badge>
                        )}
                        {hasConflict && !isDuplicate && (
                          <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800 border-orange-300">
                            ⚠️ Conflict
                          </Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        onClick={() => removeClassroomAllocation(allocation.id)}
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                      >
                        Remove
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {/* Classroom */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Classroom</Label>
                        <Select
                          value={allocation.classroomId}
                          onValueChange={(value) => updateClassroomAllocation(allocation.id, 'classroomId', value)}
                        >
                          <SelectTrigger className="h-10">
                            <SelectValue placeholder="Select classroom" />
                          </SelectTrigger>
                          <SelectContent>
                            {classrooms.map((classroom) => (
                              <SelectItem key={classroom.id} value={classroom.id}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{classroom.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {classroom.type === 'Physical' ? `Location: ${classroom.location}` : `Link: ${classroom.link}`}
                                    {classroom.capacity && ` • Capacity: ${classroom.capacity}`}
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Lesson Start Date */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Lesson Start Date</Label>
                        <Input
                          type="date"
                          value={allocation.startDate}
                          onChange={(e) => updateClassroomAllocation(allocation.id, 'startDate', e.target.value)}
                          className="h-10 w-48"
                        />
                      </div>

                      {/* Duration in Weeks */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Duration</Label>
                        <Select
                          value={allocation.durationWeeks.toString()}
                          onValueChange={(value) => updateClassroomAllocation(allocation.id, 'durationWeeks', parseInt(value))}
                        >
                          <SelectTrigger className="h-10">
                            <SelectValue placeholder="Select duration" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="2">2 weeks</SelectItem>
                            <SelectItem value="3">3 weeks</SelectItem>
                            <SelectItem value="4">4 weeks</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Time Row */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Start Time */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Start Time</Label>
                          <div className="relative">
                            <Input
                              type="text"
                              placeholder="HH:MM"
                              value={allocation.startTime}
                              onChange={(e) => updateClassroomAllocation(allocation.id, 'startTime', e.target.value)}
                              className="pr-12 h-10"
                            />
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                >
                                  <Clock className="h-4 w-4" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <div className="p-3">
                                  <div className="grid grid-cols-4 gap-2">
                                    {Array.from({ length: 24 }, (_, i) => {
                                      const hour = i.toString().padStart(2, '0')
                                      return (
                                        <Button
                                          key={`${hour}:00`}
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-12 text-xs"
                                          onClick={() => updateClassroomAllocation(allocation.id, 'startTime', `${hour}:00`)}
                                        >
                                          {hour}:00
                                        </Button>
                                      )
                                    })}
                                    {Array.from({ length: 24 }, (_, i) => {
                                      const hour = i.toString().padStart(2, '0')
                                      return (
                                        <Button
                                          key={`${hour}:30`}
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-12 text-xs"
                                          onClick={() => updateClassroomAllocation(allocation.id, 'startTime', `${hour}:30`)}
                                        >
                                          {hour}:30
                                        </Button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>

                        {/* End Time */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">End Time</Label>
                          <div className="relative">
                            <Input
                              type="text"
                              placeholder="HH:MM"
                              value={allocation.endTime}
                              onChange={(e) => updateClassroomAllocation(allocation.id, 'endTime', e.target.value)}
                              className="pr-12 h-10"
                            />
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                >
                                  <Clock className="h-4 w-4" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <div className="p-3">
                                  <div className="grid grid-cols-4 gap-2">
                                    {Array.from({ length: 24 }, (_, i) => {
                                      const hour = i.toString().padStart(2, '0')
                                      return (
                                        <Button
                                          key={`${hour}:00`}
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-12 text-xs"
                                          onClick={() => updateClassroomAllocation(allocation.id, 'endTime', `${hour}:00`)}
                                        >
                                          {hour}:00
                                        </Button>
                                      )
                                    })}
                                    {Array.from({ length: 24 }, (_, i) => {
                                      const hour = i.toString().padStart(2, '0')
                                      return (
                                        <Button
                                          key={`${hour}:30`}
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-12 text-xs"
                                          onClick={() => updateClassroomAllocation(allocation.id, 'endTime', `${hour}:30`)}
                                        >
                                          {hour}:30
                                        </Button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </div>
                      </div>

                      {allocation.startDate && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 rounded-md p-3">
                          <Clock className="h-4 w-4" />
                          <span>Starting {new Date(allocation.startDate).toLocaleDateString()} • {allocation.durationWeeks} weeks • Daily: {Math.floor(allocation.duration / 60)}h {allocation.duration % 60}m</span>
                        </div>
                      )}
                    </div>
                  </Card>
                  )
                })}

                <Button type="button" onClick={addClassroomAllocation} variant="outline" className="w-full">
                  Add Another Schedule
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            {(duplicateSchedules.size > 0 || conflictingSchedules.size > 0) && (
              <div className="w-full mb-3 space-y-2">
                {duplicateSchedules.size > 0 && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-800 font-medium">
                      ⚠️ Duplicate schedules detected. Please modify or remove duplicate schedules before updating.
                    </p>
                  </div>
                )}
                {conflictingSchedules.size > 0 && duplicateSchedules.size === 0 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-md">
                    <p className="text-sm text-orange-800 font-medium">
                      ⚠️ Schedule conflicts detected with other lessons. Please modify conflicting schedules before updating.
                    </p>
                  </div>
                )}
              </div>
            )}
            <Button type="submit" disabled={isSubmitting || duplicateSchedules.size > 0 || conflictingSchedules.size > 0 || !!creditError}>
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