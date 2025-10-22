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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { MapPin, Globe, Users, Clock } from "lucide-react"

interface CreateLessonModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (lesson: any) => void
  designer: string
  courses: any[] // Array of courses for the instructor
  courseId?: string // Optional - for when creating from a specific course page
}

export function CreateLessonModal({
  isOpen,
  onClose,
  onSubmit,
  designer,
  courses,
  courseId,
}: CreateLessonModalProps) {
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
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courseId || "")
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
    setSelectedCourseId(courseId || "")
    setCreditError("")
    setClassroomAllocations([])
  }

  // Calculate course credits info
  const calculateCourseCredits = (courseId: string, lessons: any[]) => {
    if (!courseId || courseId === "unassigned") {
      setCourseCreditsInfo({ totalUsed: 0, remaining: 30, maxCredits: 30 })
      return
    }

    const courseLessons = lessons.filter(lesson => lesson.courseId === courseId)
    const totalUsed = courseLessons.reduce((sum, lesson) => sum + (lesson.credits || 0), 0)
    const remaining = 30 - totalUsed
    setCourseCreditsInfo({ totalUsed, remaining, maxCredits: 30 })
  }

  // Fetch existing lessons by the instructor when modal opens
  useEffect(() => {
    const activeDesigner = selectedDesigner || designer
    if (isOpen && activeDesigner) {
      fetch(`/api/lessons?designer=${encodeURIComponent(activeDesigner)}`)
        .then(res => res.json())
        .then(lessons => {
          // Filter out lessons that would create circular dependencies
          // For now, just show all lessons - we'll add circular validation later
          setExistingLessons(lessons)
          // Calculate credits for initially selected course
          calculateCourseCredits(selectedCourseId, lessons)
        })
        .catch(console.error)
    }
  }, [isOpen, designer, selectedDesigner])

  // Recalculate credits when course selection changes
  useEffect(() => {
    calculateCourseCredits(selectedCourseId, existingLessons)
  }, [selectedCourseId, existingLessons])

  // Fetch available classrooms
  useEffect(() => {
    if (isOpen) {
      fetch('/api/classrooms')
        .then(res => res.json())
        .then(classrooms => setClassrooms(classrooms))
        .catch(console.error)
    }
  }, [isOpen])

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

  const handleAddAssignment = () => {
    if (assignmentInput.trim()) {
      setAssignmentList((prev) => [...prev, assignmentInput.trim()])
      setAssignmentInput("")
    }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate credits
    if (selectedCourseId && selectedCourseId !== "unassigned") {
      const creditValue = credits === "" ? 0 : credits
      if (creditValue > courseCreditsInfo.remaining) {
        setCreditError(`You only have ${courseCreditsInfo.remaining} remaining credits available for this course.`)
        return
      }
    }
    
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
    
    // Validate for overlapping time slots on the same classroom and day
    const classroomDayGroups: { [key: string]: typeof classroomAllocations } = {}
    for (const alloc of classroomAllocations) {
      const key = `${alloc.classroomId}-${alloc.startDate}`
      if (!classroomDayGroups[key]) {
        classroomDayGroups[key] = []
      }
      classroomDayGroups[key].push(alloc)
    }
    
    for (const [key, allocations] of Object.entries(classroomDayGroups)) {
      if (allocations.length > 1) {
        const classroom = classrooms.find(c => c.id === allocations[0].classroomId)
        const startDate = allocations[0].startDate
        
        // Sort allocations by start time for easier overlap checking
        const sortedAllocations = allocations.sort((a, b) => a.startTime.localeCompare(b.startTime))
        
        for (let i = 0; i < sortedAllocations.length - 1; i++) {
          const current = sortedAllocations[i]
          const next = sortedAllocations[i + 1]
          
          const currentStart = new Date(`2024-01-01T${current.startTime}`)
          const currentEnd = new Date(`2024-01-01T${current.endTime}`)
          const nextStart = new Date(`2024-01-01T${next.startTime}`)
          const nextEnd = new Date(`2024-01-01T${next.endTime}`)
          
          // Check for overlap: current overlaps with next if current.start < next.end AND next.start < current.end
          if (currentStart < nextEnd && nextStart < currentEnd) {
            alert(`Time slot overlap detected for ${classroom?.name} on ${new Date(startDate).toLocaleDateString()}. The time slots ${current.startTime}-${current.endTime} and ${next.startTime}-${next.endTime} overlap.`)
            return
          }
        }
      }
    }
    
    setIsSubmitting(true)
    
    // Prepare classroom allocations for submission
    const allocations = classroomAllocations.map(alloc => {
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
      classroomAllocations: allocations
    })
    setIsSubmitting(false)
    resetForm()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Lesson</DialogTitle>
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
              {courses.map((course) => {
                const courseLessons = existingLessons.filter(lesson => lesson.courseId === course.id)
                const courseCreditsUsed = courseLessons.reduce((sum, lesson) => sum + (lesson.credits || 0), 0)
                const isAtLimit = courseCreditsUsed >= 30
                
                return (
                  <SelectItem 
                    key={course.id} 
                    value={course.id}
                    disabled={isAtLimit}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{course.title}</span>
                      <span className={`text-xs ml-2 ${isAtLimit ? 'text-red-500' : 'text-muted-foreground'}`}>
                        ({courseCreditsUsed}/30 credits)
                      </span>
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          
          {selectedCourseId && selectedCourseId !== "unassigned" && courseCreditsInfo.remaining === 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">
                You cannot assign anymore lessons to <strong>{courses.find(c => c.id === selectedCourseId)?.title}</strong> as you have reached the credits limit for the course.
              </p>
            </div>
          )}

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
                  {existingLessons.map((lesson) => (
                    <Card
                      key={lesson.id}
                      className={`transition-all cursor-pointer select-none ${
                        selectedPrerequisites.includes(lesson.id)
                          ? 'ring-2 ring-blue-500 bg-blue-50'
                          : 'hover:shadow-md'
                      }`}
                      onClick={() => handlePrerequisiteToggle(lesson.id)}
                    >
                      <CardContent className="p-3">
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
              </ScrollArea>
            )}

            {selectedPrerequisites.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Selected Prerequisites:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedPrerequisites.map((lessonId) => {
                    const lesson = existingLessons.find(l => l.id === lessonId)
                    return (
                      <Badge key={lessonId} variant="secondary" className="flex items-center gap-1">
                        {lesson ? lesson.title : lessonId}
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
                {classroomAllocations.map((allocation, index) => (
                  <Card key={allocation.id} className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="text-sm font-medium">Schedule #{index + 1}</h4>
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
                ))}

                <Button type="button" onClick={addClassroomAllocation} variant="outline" className="w-full">
                  Add Another Schedule
                </Button>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Lesson"}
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