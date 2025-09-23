"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

interface EditClassroomModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (formData: any) => Promise<void>
  classroom: {
    id: string
    name: string
    type: "online" | "physical"
    location?: string
    supervisor: string
    duration: 2 | 3 | 4
    maxCapacity: number
    description?: string
  } | null
}

export function EditClassroomModal({
  isOpen,
  onClose,
  onSubmit,
  classroom,
}: EditClassroomModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    type: "online" as "online" | "physical",
    location: "",
    supervisor: "",
    duration: 2 as 2 | 3 | 4,
    maxCapacity: 30,
    description: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Update form data when classroom prop changes
  useEffect(() => {
    if (classroom) {
      setFormData({
        name: classroom.name || "",
        type: classroom.type || "online",
        location: classroom.location || "",
        supervisor: classroom.supervisor || "",
        duration: classroom.duration || 2,
        maxCapacity: classroom.maxCapacity || 30,
        description: classroom.description || "",
      })
    }
  }, [classroom])

  const validateForm = () => {
    if (!formData.name.trim()) {
      alert("Classroom name is required")
      return false
    }
    if (!formData.supervisor.trim()) {
      alert("Supervisor name is required")
      return false
    }
    if (formData.type === "physical" && !formData.location.trim()) {
      alert("Location is required for physical classrooms")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      await onSubmit(formData)
      onClose()
    } catch (error) {
      console.error('Failed to update classroom:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "online",
      location: "",
      supervisor: "",
      duration: 2,
      maxCapacity: 30,
      description: "",
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Classroom</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Classroom Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Classroom Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter classroom name"
              required
            />
          </div>

          {/* Classroom Type */}
          <div className="space-y-3">
            <Label>Classroom Type *</Label>
            <RadioGroup
              value={formData.type}
              onValueChange={(value) => setFormData(prev => ({ 
                ...prev, 
                type: value as "online" | "physical",
                location: value === "online" ? "" : prev.location
              }))}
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

          {/* Location (conditional) */}
          {formData.type === "physical" && (
            <div className="space-y-2">
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., Level 1 Room 4"
                required
              />
            </div>
          )}

          {/* Supervisor */}
          <div className="space-y-2">
            <Label htmlFor="supervisor">Supervisor *</Label>
            <Input
              id="supervisor"
              value={formData.supervisor}
              onChange={(e) => setFormData(prev => ({ ...prev, supervisor: e.target.value }))}
              placeholder="Enter supervisor name"
              required
            />
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="duration">Duration *</Label>
            <Select value={formData.duration.toString()} onValueChange={(value) => setFormData(prev => ({ ...prev, duration: parseInt(value) as 2 | 3 | 4 }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select duration" />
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
            <Label htmlFor="maxCapacity">Maximum Capacity</Label>
            <Input
              id="maxCapacity"
              type="number"
              min="1"
              max="100"
              value={formData.maxCapacity}
              onChange={(e) => setFormData(prev => ({ ...prev, maxCapacity: parseInt(e.target.value) || 30 }))}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter classroom description (optional)"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Classroom"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}