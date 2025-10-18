"use client"
import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Circle, BookOpen, Clock, Users } from "lucide-react"
import { StudentSidebar } from "@/components/student/student-sidebar"
import { useEnrollment } from "@/lib/enrollment-context"

// Add Course type to match backend
interface Course {
  id: string;
  title: string;
  director: string;
  status: string;
  studentsEnrolled: string[];
  // ...other fields as needed
}


function EnrollmentPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { availableCourses, enrolledCourses, enrollInCourses } = useEnrollment()
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("my-courses")

  // Enrollment limits
  const MAX_COURSES = 4
  const MIN_COURSES = 1
  const creditsPerCourse = 30
  const totalCredits = selectedCourses.length * creditsPerCourse

  // Only show active AND published courses for enrollment
  const allCourses = (availableCourses as unknown as Course[]).filter(
    (course) => course.status === "active" && (course as any).publishStatus === "published"
  )

  useEffect(() => {
    // Pre-select courses the student is already enrolled in
    const enrolledIds = enrolledCourses.map(course => course.id)
    console.log("Enrolled courses:", enrolledCourses)
    console.log("Available courses:", availableCourses)
    console.log("Pre-selecting course IDs:", enrolledIds)
    setSelectedCourses(enrolledIds)
  }, [enrolledCourses, availableCourses])

  const handleCourseToggle = (courseId: string) => {
    setSelectedCourses((prev) => {
      if (prev.includes(courseId)) {
        return prev.filter((id) => id !== courseId)
      } else {
        // Prevent selecting more than MAX_COURSES
        if (prev.length >= MAX_COURSES) {
          alert(`You can only enroll in a maximum of ${MAX_COURSES} courses.`)
          return prev
        }
        return [...prev, courseId]
      }
    })
  }

  const handleConfirmEnrollment = async () => {

    setIsLoading(true)
    try {
      await enrollInCourses(selectedCourses)
      router.push("/student/dashboard")
    } catch (error) {
      console.error("Enrollment update failed:", error)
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
            <h1 className="font-heading text-4xl font-bold text-foreground mb-4">Manage Course Enrollment</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Select between {MIN_COURSES} and {MAX_COURSES} courses to enroll in. Unselected courses will be unenrolled.
            </p>
          </div>

          {/* Progress Section */}
          <Card className="mb-8 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="font-heading flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                Enrollment Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Courses Selected</span>
                  <span className={`text-sm font-semibold ${
                    selectedCourses.length > MAX_COURSES ? 'text-red-600' :
                    selectedCourses.length < MIN_COURSES ? 'text-orange-600' : 'text-green-600'
                  }`}>
                    {selectedCourses.length} / {MAX_COURSES} (Min: {MIN_COURSES})
                  </span>
                </div>
                <Progress 
                  value={Math.min((selectedCourses.length / MAX_COURSES) * 100, 100)} 
                  className={`h-2 ${selectedCourses.length > MAX_COURSES ? 'bg-red-100' : ''}`} 
                />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total Credits</span>
                  <span className="text-sm text-muted-foreground">
                    {totalCredits}
                  </span>
                </div>
              </div>
              {selectedCourses.length > MAX_COURSES && (
                <Alert className="mt-4 border-red-200 bg-red-50">
                  <AlertDescription className="text-red-800">
                    ⚠️ You have selected more than the maximum of {MAX_COURSES} courses. Please remove some courses.
                  </AlertDescription>
                </Alert>
              )}
              {selectedCourses.length < MIN_COURSES && selectedCourses.length > 0 && (
                <Alert className="mt-4 border-orange-200 bg-orange-50">
                  <AlertDescription className="text-orange-800">
                    ⚠️ You must enroll in at least {MIN_COURSES} course.
                  </AlertDescription>
                </Alert>
              )}
              {selectedCourses.length >= MIN_COURSES && selectedCourses.length <= MAX_COURSES && (
                <Alert className="mt-4 border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    ✅ Ready! You will be enrolled in {selectedCourses.length} course{selectedCourses.length !== 1 ? 's' : ''}.
                  </AlertDescription>
                </Alert>
              )}
              {selectedCourses.length === 0 && (
                <Alert className="mt-4">
                  <AlertDescription>
                    You will be unenrolled from all courses. Select courses to enroll.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Course Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {allCourses.map((course) => {
              const isSelected = selectedCourses.includes(course.id)
              const canSelect = !isSelected && selectedCourses.length >= MAX_COURSES
              return (
                <Card
                  key={course.id}
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : canSelect
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:ring-1 hover:ring-border"
                  }`}
                  onClick={() => !canSelect && handleCourseToggle(course.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="font-heading text-lg leading-tight mb-2">{course.title}</CardTitle>
                        <div className="text-xs text-muted-foreground">
                          Director: {course.director}
                        </div>
                      </div>
                      <div className="ml-2 flex-shrink-0">
                        {isSelected ? (
                          <CheckCircle className="w-6 h-6 text-primary" />
                        ) : canSelect ? (
                          <Circle className="w-6 h-6 text-muted-foreground opacity-50" />
                        ) : (
                          <Circle className="w-6 h-6 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <div className="text-xs text-muted-foreground">
                        Enrolled: {course.studentsEnrolled?.length || 0} students
                      </div>
                      {canSelect && (
                        <div className="text-xs text-orange-600 font-medium">
                          Max courses reached
                        </div>
                      )}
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
              disabled={isLoading || selectedCourses.length < MIN_COURSES || selectedCourses.length > MAX_COURSES}
              size="lg"
              className="px-8"
            >
              {isLoading ? "Saving Changes..." : "Save Enrollment Changes"}
            </Button>
            {selectedCourses.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">You can save with no courses selected to unenroll from all</p>
            )}
            {selectedCourses.length > MAX_COURSES && (
              <p className="text-sm text-red-600 mt-2">Please select no more than {MAX_COURSES} courses</p>
            )}
            {selectedCourses.length > 0 && selectedCourses.length < MIN_COURSES && (
              <p className="text-sm text-orange-600 mt-2">Please select at least {MIN_COURSES} course</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EnrollmentPage
