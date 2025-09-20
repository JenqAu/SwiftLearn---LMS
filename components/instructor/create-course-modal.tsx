"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface CreateCourseModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (courseData: {
    title: string
    description: string
    credits: number
  }) => void
  initialData?: {
    title?: string
    description?: string
    credits?: number
  }
}

export function CreateCourseModal({ isOpen, onClose, onSubmit, initialData }: CreateCourseModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    credits: 30,
  })
  const [errors, setErrors] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (initialData) {
      setFormData((prev) => ({ ...prev, ...initialData }))
    }
  }, [initialData])

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors([])
  }

  const validateForm = () => {
    const newErrors: string[] = []

    if (!formData.title.trim()) {
      newErrors.push("Course title is required")
    }

    if (!formData.description.trim()) {
      newErrors.push("Course description is required")
    }

    if (formData.credits < 1 || formData.credits > 30) {
      newErrors.push("Credits must be between 1 and 30")
    }

    return newErrors
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const validationErrors = validateForm()
    if (validationErrors.length > 0) {
      setErrors(validationErrors)
      return
    }

    setIsLoading(true)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      onSubmit({
        title: formData.title,
        description: formData.description,
        credits: Number(formData.credits),
      })

      // Reset form
      setFormData({
        title: "",
        description: "",
        credits: 30,
      })
      setErrors([])
    } catch (error) {
      setErrors(["An error occurred while creating the course. Please try again."])
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setFormData({
        title: "",
        description: "",
        credits: 30,
      })
      setErrors([])
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Create New Course</DialogTitle>
          <DialogDescription>Fill in the details below to create a new course for your students.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Course Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Enter course title"
                disabled={isLoading}
              />
            </div>

            <div>
              <Label htmlFor="description">Course Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe what students will learn in this course"
                rows={4}
                disabled={isLoading}
              />
            </div>

            <div>
              <Label htmlFor="credits">Maximum Credits</Label>
              <Input
                id="credits"
                type="number"
                min="1"
                max="30"
                value={formData.credits}
                onChange={(e) => handleInputChange("credits", Number.parseInt(e.target.value) || 30)}
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground mt-1">Students can earn up to 30 credits per course</p>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 bg-transparent"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? "Creating Course..." : "Create Course"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
