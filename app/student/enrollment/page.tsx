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

export default function EnrollmentPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { availableCourses } = useEnrollment()
  const courses: Course[] = availableCourses as Course[];
  const [selectedCourses, setSelectedCourses] = useState<string[]>([])
  const [initialEnrolledCourses, setInitialEnrolledCourses] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("my-courses")

  // REMOVE maxCourses restriction
  const creditsPerCourse = 30
  const totalCredits = selectedCourses.length * creditsPerCourse

  // Only show active courses for enrollment
  const allCourses = (availableCourses as unknown as Course[]).filter((course) => course.status === "active")

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/courses?studentId=${user.id}`)
        .then((res) => res.json())
        .then((data) => {
          const ids = data.map((c: any) => c.id);
          setSelectedCourses(ids);
          setInitialEnrolledCourses(ids);
        })
    }
  }, [user?.id])

  const handleCourseToggle = (courseId: string) => {
    setSelectedCourses((prev) => {
      if (prev.includes(courseId)) {
        return prev.filter((id) => id !== courseId)
      } else {
        return [...prev, courseId]
      }
    })
  }

  const handleConfirmEnrollment = async () => {
    setIsLoading(true)
    try {
      if (!user?.id) return;
      // Find courses to add and remove
      const toAdd = selectedCourses.filter(id => !initialEnrolledCourses.includes(id));
      const toRemove = initialEnrolledCourses.filter(id => !selectedCourses.includes(id));

      // Add new enrollments
      if (toAdd.length > 0) {
        await fetch("/api/enrolled-courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseIds: toAdd, studentId: user.id, action: "add" }),
        });
      }
      // Remove unenrolled courses
      if (toRemove.length > 0) {
        await fetch("/api/enrolled-courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseIds: toRemove, studentId: user.id, action: "remove" }),
        });
      }
      router.push("/student/dashboard");
    } catch (error) {
      console.error("Enrollment failed:", error);
    } finally {
      setIsLoading(false);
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
              Browse available courses and enroll in any you like. Your existing enrollments will be preserved.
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
                    {selectedCourses.length}
                  </span>
                </div>
                <Progress value={selectedCourses.length > 0 ? 100 : 0} className="h-2" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total Credits</span>
                  <span className="text-sm text-muted-foreground">
                    {totalCredits}
                  </span>
                </div>
              </div>
              {selectedCourses.length > 0 && (
                <Alert className="mt-4 border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Ready! You can confirm your enrollment.
                  </AlertDescription>
                </Alert>
              )}
              {selectedCourses.length === 0 && (
                <Alert className="mt-4">
                  <AlertDescription>
                    Please select at least one course to enroll.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Course Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {allCourses.map((course) => {
              const isSelected = selectedCourses.includes(course.id)

              return (
                <Card
                  key={course.id}
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    isSelected
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:ring-1 hover:ring-border"
                  }`}
                  onClick={() => handleCourseToggle(course.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="font-heading text-lg leading-tight mb-2">{course.title}</CardTitle>

                        <div className="text-xs text-muted-foreground">
                          Instructor: {course.director ?? 'N/A'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Enrolled: {Array.isArray(course.studentsEnrolled) ? course.studentsEnrolled.length : 0} students
                        </div>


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
              disabled={selectedCourses.length === 0 || isLoading}
              size="lg"
              className="px-8"
            >
              {isLoading ? "Confirming Enrollment..." : "Confirm Enrollment"}
            </Button>
            {selectedCourses.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">Select at least one course to proceed</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}