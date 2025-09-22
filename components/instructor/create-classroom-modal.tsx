"use client"

import { useState, useEffect, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { BookOpen, Users, Check, ChevronDown } from "lucide-react"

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

interface CreateClassroomModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (formData: any) => Promise<void>
  courses: Course[]
}

export function CreateClassroomModal({
  isOpen,
  onClose,
  onSubmit,
  courses,
}: CreateClassroomModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    type: "online" as "online" | "physical",
    location: "",
    supervisor: "",
    duration: 2,
    startDate: new Date().toISOString().split('T')[0], // Default to today
    maxCapacity: 30,
    description: "",
  })
  const [selectedLessons, setSelectedLessons] = useState<string[]>([])
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({})
  const [loadingLessons, setLoadingLessons] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch lessons for a specific course
  const fetchLessonsForCourse = useCallback(async (courseId: string) => {
    if (lessonsByCourse[courseId] || loadingLessons[courseId]) return

    setLoadingLessons(prev => ({ ...prev, [courseId]: true }))
    
    try {
      const response = await fetch(`/api/lessons?courseId=${courseId}`)
      if (response.ok) {
        const lessons = await response.json()
        setLessonsByCourse(prev => ({ ...prev, [courseId]: lessons }))
      }
    } catch (error) {
      console.error('Failed to fetch lessons:', error)
    } finally {
      setLoadingLessons(prev => ({ ...prev, [courseId]: false }))
    }
  }, [lessonsByCourse, loadingLessons])

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const handleLessonToggle = useCallback((lessonId: string) => {
    setSelectedLessons(prev => 
      prev.includes(lessonId) 
        ? prev.filter(id => id !== lessonId)
        : [...prev, lessonId]
    )
  }, [])

  const calculateEndDate = (startDate: string, duration: number): string => {
    const start = new Date(startDate)
    const end = new Date(start)
    end.setDate(start.getDate() + (duration * 7)) // Add weeks in days
    return end.toISOString().split('T')[0]
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "online",
      location: "",
      supervisor: "",
      duration: 2,
      startDate: new Date().toISOString().split('T')[0],
      maxCapacity: 30,
      description: "",
    })
    setSelectedLessons([])
    setErrors({})
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.name.trim()) newErrors.name = "Classroom name is required"
    if (!formData.supervisor.trim()) newErrors.supervisor = "Supervisor is required"
    if (formData.type === "physical" && !formData.location.trim()) {
      newErrors.location = "Location is required for physical classrooms"
    }
    if (selectedLessons.length === 0) {
      newErrors.lessons = "At least one lesson must be selected"
    }
    
    // Validate start date is not in the past
    const today = new Date().toISOString().split('T')[0]
    if (formData.startDate < today) {
      newErrors.startDate = "Start date cannot be in the past"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const endDate = calculateEndDate(formData.startDate, formData.duration)
      await onSubmit({
        ...formData,
        endDate,
        allocatedLessons: selectedLessons
      })
      resetForm()
      onClose()
    } catch (error) {
      console.error('Failed to create classroom:', error)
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

  const getCourseName = (courseId: string) => {
    return courses.find(course => course.id === courseId)?.title || 'Unknown Course'
  }

  if (!isOpen) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Classroom</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Create a classroom with lessons from multiple courses
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Classroom Details Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Classroom Details</h3>
            
            {/* Classroom Name */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Classroom Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="e.g., Multi-Course Programming Session"
                />
                {errors.name && <p className="text-sm text-red-500">{errors.name}</p>}
              </div>

              {/* Supervisor */}
              <div className="space-y-2">
                <Label htmlFor="supervisor">Classroom Supervisor *</Label>
                <Input
                  id="supervisor"
                  value={formData.supervisor}
                  onChange={(e) => handleInputChange("supervisor", e.target.value)}
                  placeholder="Enter supervisor name"
                />
                {errors.supervisor && <p className="text-sm text-red-500">{errors.supervisor}</p>}
              </div>
            </div>

            {/* Type and Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              {/* Classroom Type */}
              <div className="space-y-3">
                <Label>Classroom Type *</Label>
                <RadioGroup
                  value={formData.type}
                  onValueChange={(value) => handleInputChange("type", value)}
                  className="flex flex-col space-y-3"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online">Online</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="physical" id="physical" />
                    <Label htmlFor="physical">Physical</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Start Date */}
              <div className="space-y-2 lg:col-span-2">
                <Label htmlFor="startDate">Start Date *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleInputChange("startDate", e.target.value)}
                  min={new Date().toISOString().split('T')[0]} // Prevent past dates
                  className={errors.startDate ? "border-red-500" : ""}
                />
                {errors.startDate && (
                  <p className="text-xs text-red-500">{errors.startDate}</p>
                )}
                <div className="bg-blue-50 border border-blue-200 rounded p-2">
                  <p className="text-xs text-blue-800">
                    <span className="font-medium">Calculated end date:</span> {new Date(calculateEndDate(formData.startDate, formData.duration)).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (weeks) *</Label>
                <Select
                  value={formData.duration.toString()}
                  onValueChange={(value) => handleInputChange("duration", parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2 weeks</SelectItem>
                    <SelectItem value="3">3 weeks</SelectItem>
                    <SelectItem value="4">4 weeks</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Max Capacity */}
              <div className="space-y-2">
                <Label htmlFor="maxCapacity">Max Capacity</Label>
                <Input
                  id="maxCapacity"
                  type="number"
                  value={formData.maxCapacity}
                  onChange={(e) => handleInputChange("maxCapacity", parseInt(e.target.value) || 30)}
                  min="1"
                  max="100"
                />
              </div>
            </div>

            {/* Location (for physical classrooms) */}
            {formData.type === "physical" && (
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => handleInputChange("location", e.target.value)}
                  placeholder="e.g., Level 1 Room 4"
                />
                {errors.location && <p className="text-sm text-red-500">{errors.location}</p>}
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Brief description of the classroom and its objectives"
                rows={3}
              />
            </div>
          </div>

          {/* Selected Lessons Summary */}
          {selectedLessons.length > 0 && (
            <Card className="bg-green-50 border-green-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-green-700">
                  ✓ {selectedLessons.length} Lesson(s) Selected
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {getSelectedLessonsData().map(lesson => lesson && (
                    <Badge key={lesson.id} variant="outline" className="text-xs">
                      {lesson.title} ({getCourseName(lesson.courseId)})
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Course and Lesson Selection */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold">Select Lessons from Courses</h3>
              <p className="text-sm text-muted-foreground">
                Expand courses to view and select lessons. You can select lessons from multiple courses.
              </p>
            </div>

            {courses.length > 0 ? (
              <Accordion type="multiple" className="space-y-2">
                {courses.map((course) => (
                  <AccordionItem key={course.id} value={course.id} className="border rounded-lg">
                    <AccordionTrigger 
                      className="px-4 hover:no-underline"
                      onClick={() => fetchLessonsForCourse(course.id)}
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        <span>{course.title}</span>
                        {lessonsByCourse[course.id] && (
                          <Badge variant="secondary" className="text-xs">
                            {lessonsByCourse[course.id].length} lessons
                          </Badge>
                        )}
                        {/* Show selected lessons count for this course */}
                        {(() => {
                          const courseSelectedCount = selectedLessons.filter(lessonId => 
                            lessonsByCourse[course.id]?.some(lesson => lesson.id === lessonId)
                          ).length
                          return courseSelectedCount > 0 && (
                            <Badge variant="default" className="text-xs bg-green-600">
                              {courseSelectedCount} selected
                            </Badge>
                          )
                        })()}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4">
                      {loadingLessons[course.id] ? (
                        <div className="text-center py-4">
                          <p className="text-muted-foreground">Loading lessons...</p>
                        </div>
                      ) : lessonsByCourse[course.id]?.length > 0 ? (
                        <div className="grid gap-3">
                          {lessonsByCourse[course.id].map((lesson) => (
                            <Card 
                              key={lesson.id} 
                              className={`cursor-pointer transition-colors ${
                                selectedLessons.includes(lesson.id) 
                                  ? 'bg-primary/10 border-primary' 
                                  : 'hover:bg-muted/50'
                              }`}
                            >
                              <CardContent className="p-3">
                                <div className="flex items-start space-x-3">
                                  <Checkbox
                                    checked={selectedLessons.includes(lesson.id)}
                                    onCheckedChange={() => handleLessonToggle(lesson.id)}
                                    className="mt-1"
                                  />
                                  <div className="flex-1 space-y-2" onClick={() => handleLessonToggle(lesson.id)}>
                                    <div className="flex items-center justify-between">
                                      <h4 className="font-medium">{lesson.title}</h4>
                                      {selectedLessons.includes(lesson.id) && (
                                        <Check className="w-4 h-4 text-primary" />
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                      {lesson.description}
                                    </p>
                                    <div className="flex gap-2">
                                      <Badge variant="outline" className="text-xs">
                                        {lesson.credits} credits
                                      </Badge>
                                      <Badge 
                                        variant={lesson.status === "published" ? "default" : "secondary"}
                                        className="text-xs"
                                      >
                                        {lesson.status}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground">
                            No lessons found for this course.
                          </p>
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    No courses available. Create some courses first.
                  </p>
                </CardContent>
              </Card>
            )}

            {errors.lessons && <p className="text-sm text-red-500">{errors.lessons}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Classroom"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}