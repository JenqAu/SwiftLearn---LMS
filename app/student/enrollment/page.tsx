"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Circle, BookOpen, Clock, Users, Star } from "lucide-react"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useEnrollment } from "@/lib/enrollment-context"

const difficultyColors = {
  Beginner: "bg-green-100 text-green-800",
  Intermediate: "bg-yellow-100 text-yellow-800",
  Advanced: "bg-red-100 text-red-800",
}

export default function EnrollmentPage() {
  const router = useRouter()
  const { availableCourses, enrollInCourses, isEnrolled } = useEnrollment()
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("my-courses")

  const maxCourses = 4
  const creditsPerCourse = 30
  const totalCredits = selectedCourses.length * creditsPerCourse
  const maxCredits = maxCourses * creditsPerCourse

  const availableForEnrollment = availableCourses.filter((course) => !isEnrolled(course.id))

  const handleCourseToggle = (courseId: string) => {
    setSelectedCourses((prev) => {
      if (prev.includes(courseId)) {
        // Remove course
        return prev.filter((id) => id !== courseId)
      } else if (prev.length < maxCourses) {
        // Add course if under limit
        return [...prev, courseId]
      }
      // Do nothing if at max courses
      return prev
    })
  }

  const handleConfirmEnrollment = async () => {
    if (selectedCourses.length === 0 || selectedCourses.length > maxCourses) {
      return
    }

    setIsLoading(true)

    try {
      console.log("Enrolling in courses:", selectedCourses)
      
      // Actually enroll in courses and wait for it to complete
      await enrollInCourses(selectedCourses)
      
      // Redirect to student dashboard
      router.push("/student/dashboard")
    } catch (error) {
      console.error("Enrollment failed:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <StudentSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="font-heading text-4xl font-bold text-foreground mb-4">Course Enrollment</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Select up to 4 courses to complete your enrollment. Each course is worth 30 credits.
            </p>
          </div>

          {/* Progress Section */}
          <Card className="mb-8 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Enrollment Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Courses Selected</span>
                  <span className="text-sm text-muted-foreground">
                    {selectedCourses.length} / {maxCourses}
                  </span>
                </div>
                <Progress value={(selectedCourses.length / maxCourses) * 100} className="h-2" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total Credits</span>
                  <span className="text-sm text-muted-foreground">
                    {totalCredits} / {maxCredits}
                  </span>
                </div>
              </div>

              {selectedCourses.length === maxCourses && (
                <Alert className="mt-4 border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Perfect! You've selected all 4 required courses. Ready to confirm enrollment.
                  </AlertDescription>
                </Alert>
              )}

              {selectedCourses.length > 0 && selectedCourses.length < maxCourses && (
                <Alert className="mt-4">
                  <AlertDescription>
                    You can select {maxCourses - selectedCourses.length} more course
                    {maxCourses - selectedCourses.length !== 1 ? "s" : ""} to complete your enrollment.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Course Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {availableForEnrollment.map((course) => {
              const isSelected = selectedCourses.includes(course.id)
              const canSelect = selectedCourses.length < maxCourses || isSelected

              return (
                <Card
                  key={course.id}
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : canSelect
                        ? "hover:ring-1 hover:ring-border"
                        : "opacity-60 cursor-not-allowed"
                  }`}
                  onClick={() => canSelect && handleCourseToggle(course.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="font-heading text-lg leading-tight mb-2">{course.title}</CardTitle>
                        <CardDescription className="text-sm line-clamp-2">{course.description}</CardDescription>
                      </div>
                      <div className="ml-2 flex-shrink-0">
                        {isSelected ? (
                          <CheckCircle className="w-6 h-6 text-primary" />
                        ) : (
                          <Circle className="w-6 h-6 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Users className="w-4 h-4" />
                        <span>{course.instructor}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className={difficultyColors[course.difficulty as keyof typeof difficultyColors]}
                        >
                          {course.difficulty}
                        </Badge>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span>{course.rating}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{course.duration}</span>
                        </div>
                        <span className="font-medium text-primary">{course.credits} credits</span>
                      </div>

                      <div className="text-xs text-muted-foreground">{course.students} students enrolled</div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Confirm Enrollment Button */}
          <div className="text-center">
            <Button
              onClick={handleConfirmEnrollment}
              disabled={selectedCourses.length === 0 || selectedCourses.length > maxCourses || isLoading}
              size="lg"
              className="px-8"
            >
              {isLoading ? "Confirming Enrollment..." : "Confirm Enrollment"}
            </Button>

            {selectedCourses.length !== maxCourses && (
              <p className="text-sm text-muted-foreground mt-2">Select at least 1 course to proceed</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
