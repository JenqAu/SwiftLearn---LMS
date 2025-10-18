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
    type: "Online" | "Physical"
    location?: string
    link?: string
    supervisor: string
    capacity: number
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
    type: "Online" as "Online" | "Physical",
    location: "",
    link: "",
    supervisor: "",
    capacity: 30 as number | string,
    description: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Update form data when classroom prop changes
  useEffect(() => {
    if (classroom) {
      setFormData({
        name: classroom.name || "",
        type: classroom.type || "Online",
        location: classroom.location || "",
        link: classroom.link || "",
        supervisor: classroom.supervisor || "",
        capacity: classroom.capacity || 30,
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
    if (formData.type === "Physical" && !formData.location.trim()) {
      alert("Location is required for physical classrooms")
      return false
    }
    if (formData.type === "Online" && !formData.link.trim()) {
      alert("Link is required for online classrooms")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      // Convert empty capacity to 0
      const submitData = {
        ...formData,
        capacity: formData.capacity === "" ? 0 : Number(formData.capacity)
      }
      await onSubmit(submitData)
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
      type: "Online",
      location: "",
      link: "",
      supervisor: "",
      capacity: 30,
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
                type: value as "Online" | "Physical",
                location: value === "Online" ? "" : prev.location,
                link: value === "Physical" ? "" : prev.link,
                capacity: value === "Online" ? 100 : 30
              }))}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="Online" id="online" />
                <Label htmlFor="online">Online</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="Physical" id="physical" />
                <Label htmlFor="physical">Physical</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Location (conditional) */}
          {formData.type === "Physical" && (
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

          {/* Link (conditional) */}
          {formData.type === "Online" && (
            <div className="space-y-2">
              <Label htmlFor="link">Meeting Link *</Label>
              <Input
                id="link"
                value={formData.link}
                onChange={(e) => setFormData(prev => ({ ...prev, link: e.target.value }))}
                placeholder="e.g., https://zoom.us/j/123456789"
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

          {/* Capacity */}
          <div className="space-y-2">
            <Label htmlFor="capacity">Capacity</Label>
            <Input
              id="capacity"
              type="number"
              min="0"
              max="200"
              value={formData.capacity}
              onChange={(e) => setFormData(prev => ({ ...prev, capacity: e.target.value === "" ? "" : parseInt(e.target.value) || 0 }))}
            />
            <p className="text-sm text-muted-foreground">
              Default: {formData.type === "Physical" ? "30" : "100"} students
            </p>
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