"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { MapPin, Globe, Clock, Users, Calendar, CheckCircle, AlertCircle } from "lucide-react"
import { useAuth } from "@/lib/auth-context"

interface Timeslot {
  id: string
  lessonId: string
  classroomId: string
  classroomName: string
  classroomType: "Physical" | "Online"
  location?: string
  link?: string
  startTime: string
  endTime: string
  duration: number
  durationWeeks: number
  capacity: number
  currentEnrollments: number
  remainingCapacity: number
  isFull: boolean
}

interface LessonTimeslotSelectorProps {
  isOpen: boolean
  onClose: () => void
  lessonId: string
  lessonTitle: string
  courseId: string
  onEnrolled?: () => void
}

export function LessonTimeslotSelector({
  isOpen,
  onClose,
  lessonId,
  lessonTitle,
  courseId,
  onEnrolled
}: LessonTimeslotSelectorProps) {
  const { user } = useAuth()
  const [timeslots, setTimeslots] = useState<Timeslot[]>([])
  const [loading, setLoading] = useState(false)
  const [enrolling, setEnrolling] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && user?.id) {
      fetchTimeslots()
    }
  }, [isOpen, user?.id])

  const fetchTimeslots = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/lesson-timeslots?studentId=${user?.id}&lessonId=${lessonId}`)
      if (response.ok) {
        const lessonTimeslots = await response.json()
        setTimeslots(lessonTimeslots)
      } else {
        setError("Failed to load available timeslots")
      }
    } catch (error) {
      console.error('Failed to fetch timeslots:', error)
      setError("Failed to load available timeslots")
    } finally {
      setLoading(false)
    }
  }

  const handleEnroll = async (timeslot: Timeslot) => {
    try {
      setEnrolling(timeslot.id)
      setError(null)

      const response = await fetch('/api/enroll-timeslot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user?.id,
          lessonId,
          courseId,
          classroomId: timeslot.classroomId,
          startTime: timeslot.startTime
        })
      })

      if (response.ok) {
        const result = await response.json()
        onEnrolled?.()
        onClose()
      } else {
        const errorData = await response.json()
        setError(errorData.error || "Failed to enroll in timeslot")
      }
    } catch (error) {
      console.error('Failed to enroll:', error)
      setError("Failed to enroll in timeslot")
    } finally {
      setEnrolling(null)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'long' })
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    return `${dayOfWeek}, ${dateStr}`
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const getCapacityColor = (remainingCapacity: number, capacity: number) => {
    const percentage = (remainingCapacity / capacity) * 100
    if (percentage > 50) return "text-green-600"
    if (percentage > 20) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enroll in a Classroom - {lessonTitle}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Select a timeslot for this lesson. You can only enroll in one timeslot per lesson.
          </p>
        </DialogHeader>

        {error && (
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading available timeslots...</p>
          </div>
        ) : timeslots.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No Timeslots Available</h3>
            <p className="text-muted-foreground">
              There are no classroom timeslots scheduled for this lesson yet.
              <br />
              Please check back later or contact your instructor.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Found {timeslots.length} available timeslot{timeslots.length !== 1 ? 's' : ''}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {timeslots.map((timeslot) => (
                <Card
                  key={timeslot.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    timeslot.isFull ? 'opacity-60 border-red-200' : 'hover:border-primary/50'
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2">{timeslot.classroomName}</CardTitle>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant={timeslot.classroomType === "Online" ? "default" : "secondary"}>
                            {timeslot.classroomType}
                          </Badge>
                          {timeslot.isFull && (
                            <Badge variant="destructive" className="text-xs">
                              Full
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Schedule Details */}
                    <div className="bg-gray-50 p-3 rounded-lg space-y-2">
                      <h4 className="font-medium text-sm text-gray-900">Schedule Details</h4>
                      
                      {/* Classroom Location */}
                      <div className="flex items-center gap-2 text-sm">
                        {timeslot.classroomType === "Physical" ? (
                          <MapPin className="w-4 h-4 text-gray-500" />
                        ) : (
                          <Globe className="w-4 h-4 text-gray-500" />
                        )}
                        <span className="text-gray-700">
                          {timeslot.classroomType === "Physical" 
                            ? (timeslot.location || "Physical Classroom")
                            : (timeslot.link || "Online Classroom")
                          }
                        </span>
                      </div>

                      {/* Start Date */}
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-700">
                          Start Date: {formatDate(timeslot.startTime)}
                        </span>
                      </div>

                      {/* Duration */}
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-700">
                          Duration: {timeslot.durationWeeks} week{timeslot.durationWeeks !== 1 ? 's' : ''}
                        </span>
                      </div>

                      {/* Time */}
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-700">
                          Time: {formatTime(timeslot.startTime)} - {formatTime(timeslot.endTime)}
                        </span>
                      </div>

                      {/* Enrollment Count */}
                      <div className="flex items-center gap-2 text-sm">
                        <Users className="w-4 h-4 text-gray-500" />
                        <span className={`${getCapacityColor(timeslot.remainingCapacity, timeslot.capacity)} font-medium`}>
                          {timeslot.currentEnrollments}/{timeslot.capacity} enrolled
                          ({timeslot.remainingCapacity} spots remaining)
                        </span>
                      </div>
                    </div>

                    {/* Enroll Button */}
                    <div className="pt-2">
                      <Button
                        onClick={() => handleEnroll(timeslot)}
                        disabled={timeslot.isFull || enrolling === timeslot.id}
                        className="w-full"
                        variant={timeslot.isFull ? "secondary" : "default"}
                      >
                        {enrolling === timeslot.id ? (
                          "Enrolling..."
                        ) : timeslot.isFull ? (
                          "Timeslot Full"
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Enroll in This Timeslot
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}