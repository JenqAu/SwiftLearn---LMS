"use client"

import { useState, useEffect, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { MapPin, Globe, Users, CalendarIcon, Clock } from "lucide-react"
import { format } from "date-fns"

interface CreateLessonModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (lesson: any) => void
  designer: string
  courseId: string
}

export function CreateLessonModal({
  isOpen,
  onClose,
  onSubmit,
  designer,
  courseId,
}: CreateLessonModalProps) {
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
  const [existingLessons, setExistingLessons] = useState<any[]>([])
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<string[]>([])
  const [classrooms, setClassrooms] = useState<any[]>([])
  const [selectedClassrooms, setSelectedClassrooms] = useState<string[]>([])
  const [classroomAllocations, setClassroomAllocations] = useState<Record<string, {
    date: Date | undefined
    startTime: string
    endTime: string
    duration: number
  }>>({})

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
    setSelectedClassrooms([])
    setClassroomAllocations({})
  }

  // Fetch existing lessons by the instructor when modal opens
  useEffect(() => {
    if (isOpen && designer) {
      fetch(`/api/lessons?designer=${encodeURIComponent(designer)}`)
        .then(res => res.json())
        .then(lessons => {
          // Filter out lessons that would create circular dependencies
          // For now, just show all lessons - we'll add circular validation later
          setExistingLessons(lessons)
        })
        .catch(console.error)
    }
  }, [isOpen, designer])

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

  const handleClassroomToggle = (classroomId: string) => {
    setSelectedClassrooms(prev =>
      prev.includes(classroomId)
        ? prev.filter(id => id !== classroomId)
        : [...prev, classroomId]
    )
    
    // Initialize allocation when selecting a classroom
    if (!selectedClassrooms.includes(classroomId)) {
      setClassroomAllocations(prev => ({
        ...prev,
        [classroomId]: {
          date: undefined,
          startTime: '',
          endTime: '',
          duration: 0
        }
      }))
    } else {
      // Remove allocation when deselecting
      setClassroomAllocations(prev => {
        const newAlloc = { ...prev }
        delete newAlloc[classroomId]
        return newAlloc
      })
    }
  }

  const updateClassroomAllocation = (classroomId: string, field: string, value: any) => {
    setClassroomAllocations(prev => {
      const current = prev[classroomId] || { date: undefined, startTime: '', endTime: '', duration: 0 }
      const updated = { ...current, [field]: value }
      
      // Auto-calculate duration when start/end times change
      if (field === 'startTime' || field === 'endTime') {
        if (updated.startTime && updated.endTime && updated.date) {
          const startDateTime = new Date(`${format(updated.date, 'yyyy-MM-dd')}T${updated.startTime}`)
          const endDateTime = new Date(`${format(updated.date, 'yyyy-MM-dd')}T${updated.endTime}`)
          if (endDateTime > startDateTime) {
            updated.duration = Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60))
          }
        }
      }
      
      return {
        ...prev,
        [classroomId]: updated
      }
    })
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
    
    // Prepare classroom allocations
    const allocations = selectedClassrooms.map(classroomId => {
      const alloc = classroomAllocations[classroomId]
      if (!alloc?.date || !alloc?.startTime || !alloc?.endTime) {
        throw new Error(`Incomplete allocation for classroom ${classroomId}`)
      }
      
      const dateStr = format(alloc.date, 'yyyy-MM-dd')
      const startTime = `${dateStr}T${alloc.startTime}`
      const endTime = `${dateStr}T${alloc.endTime}`
      
      return {
        lessonId: id,
        classroomId,
        startTime,
        endTime,
        duration: alloc.duration
      }
    }).filter(allocation => allocation.startTime && allocation.endTime)
    
    await onSubmit({
      id,
      title,
      description,
      objective,
      readingList,
      estimatedEffortPerWeek: Number(estimatedEffortPerWeek),
      prerequisites: selectedPrerequisites,
      designer,
      status,
      assignmentList,
      courseId,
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

          {/* Classroom Allocation */}
          <div className="space-y-3">
            <label className="block text-sm font-medium">Allocate to Classrooms (Optional)</label>
            <p className="text-sm text-muted-foreground">
              Select classrooms where this lesson will be taught and set the schedule for each.
            </p>

            {classrooms.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                No classrooms available. Create classrooms first to allocate lessons.
              </p>
            ) : (
              <ScrollArea className="h-64 border rounded-md p-3">
                <div className="space-y-3">
                  {classrooms.map((classroom) => (
                    <Card key={classroom.id} className="border">
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            checked={selectedClassrooms.includes(classroom.id)}
                            onCheckedChange={() => handleClassroomToggle(classroom.id)}
                            className="mt-1"
                          />
                          <div className="flex-1 space-y-3">
                            <div>
                              <h4 className="font-medium">{classroom.name}</h4>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                {classroom.type === "Physical" ? (
                                  <><MapPin className="w-3 h-3" /> {classroom.location}</>
                                ) : (
                                  <><Globe className="w-3 h-3" /> Online Classroom</>
                                )}
                                <><Users className="w-3 h-3" /> {classroom.capacity} capacity</>
                              </div>
                            </div>

                            {selectedClassrooms.includes(classroom.id) && (
                              <div className="space-y-3 p-3 bg-muted/50 rounded-md">
                                {/* Date Picker */}
                                <div className="space-y-1">
                                  <Label className="text-xs font-medium">Date</Label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                      >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {classroomAllocations[classroom.id]?.date ? (
                                          format(classroomAllocations[classroom.id].date!, "PPP")
                                        ) : (
                                          <span>Pick a date</span>
                                        )}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                      <Calendar
                                        mode="single"
                                        selected={classroomAllocations[classroom.id]?.date}
                                        onSelect={(date) => updateClassroomAllocation(classroom.id, "date", date)}
                                        disabled={(date) => date < new Date()}
                                        initialFocus
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </div>

                                {/* Time Pickers */}
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-xs font-medium">Start Time</Label>
                                    <Select
                                      value={classroomAllocations[classroom.id]?.startTime || ""}
                                      onValueChange={(value) => updateClassroomAllocation(classroom.id, "startTime", value)}
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="Start time" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const hour = i.toString().padStart(2, '0')
                                          return (
                                            <SelectItem key={`${hour}:00`} value={`${hour}:00`}>
                                              {hour}:00
                                            </SelectItem>
                                          )
                                        })}
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const hour = i.toString().padStart(2, '0')
                                          return (
                                            <SelectItem key={`${hour}:30`} value={`${hour}:30`}>
                                              {hour}:30
                                            </SelectItem>
                                          )
                                        })}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs font-medium">End Time</Label>
                                    <Select
                                      value={classroomAllocations[classroom.id]?.endTime || ""}
                                      onValueChange={(value) => updateClassroomAllocation(classroom.id, "endTime", value)}
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="End time" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const hour = i.toString().padStart(2, '0')
                                          return (
                                            <SelectItem key={`${hour}:00`} value={`${hour}:00`}>
                                              {hour}:00
                                            </SelectItem>
                                          )
                                        })}
                                        {Array.from({ length: 24 }, (_, i) => {
                                          const hour = i.toString().padStart(2, '0')
                                          return (
                                            <SelectItem key={`${hour}:30`} value={`${hour}:30`}>
                                              {hour}:30
                                            </SelectItem>
                                          )
                                        })}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>

                                {/* Duration Display */}
                                {classroomAllocations[classroom.id]?.duration > 0 && (
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Clock className="w-3 h-3" />
                                    Duration: {Math.floor(classroomAllocations[classroom.id].duration / 60)}h {classroomAllocations[classroom.id].duration % 60}m
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}

            {selectedClassrooms.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Selected Classrooms: {selectedClassrooms.length}</p>
                <div className="flex flex-wrap gap-2">
                  {selectedClassrooms.map((classroomId) => {
                    const classroom = classrooms.find(c => c.id === classroomId)
                    return (
                      <Badge key={classroomId} variant="secondary" className="flex items-center gap-1">
                        {classroom ? classroom.name : classroomId}
                        <button
                          type="button"
                          className="ml-1 text-xs hover:text-destructive"
                          onClick={() => handleClassroomToggle(classroomId)}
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