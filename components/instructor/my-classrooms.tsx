"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, Trash2, MapPin, Users, Calendar, Clock, User2, BookOpen, Globe, Monitor } from "lucide-react"
import { CreateClassroomModal } from "./create-classroom-modal"
import { EditClassroomModal } from "./edit-classroom-modal"
import { AssignLessonModal } from "./assign-lesson-modal"
import { useAuth } from "@/lib/auth-context"

interface Classroom {
  id: string
  name: string
  type: "online" | "physical"
  location?: string
  enrolledStudents: string[]
  allocatedLessons: string[]
  supervisor: string
  duration: 2 | 3 | 4
  startDate: string
  endDate: string
  status: "active" | "inactive" | "completed"
  maxCapacity: number
  description?: string
  enrolledStudentsCount?: number // Add this field for calculated count
}

export function MyClassrooms() {
  const { user } = useAuth()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [lessonDetails, setLessonDetails] = useState<Record<string, any>>({}) // Store lesson details by ID
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isAssignLessonModalOpen, setIsAssignLessonModalOpen] = useState(false)
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null)
  const [assigningClassroom, setAssigningClassroom] = useState<Classroom | null>(null)
  const [loading, setLoading] = useState(true)

  // Fetch instructor's courses
  useEffect(() => {
    const director =
      (user?.firstName && user?.lastName)
        ? `${user.firstName} ${user.lastName}`
        : user?.email || ""
    if (director) {
      fetch(`/api/instructor-courses?director=${encodeURIComponent(director)}`)
        .then(res => res.json())
        .then(setCourses)
        .catch(console.error)
    }
  }, [user?.firstName, user?.lastName, user?.email])

  // Fetch classrooms for instructor
  useEffect(() => {
    const instructor = (user?.firstName && user?.lastName)
      ? `${user.firstName} ${user.lastName}`
      : user?.email || ""
    
    console.log("Fetching classrooms for instructor:", instructor)
    
    if (instructor) {
      setLoading(true)
      // Fetch all classrooms and filter by instructor on the frontend
      fetch('/api/classrooms')
        .then(res => res.json())
        .then((allClassrooms: Classroom[]) => {
          console.log("Fetched classrooms:", allClassrooms)
          // For now, we'll show all classrooms - in production you'd filter by instructor
          setClassrooms(allClassrooms)
          setLoading(false)
        })
        .catch(error => {
          console.error("Error fetching classrooms:", error)
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }, [user?.firstName, user?.lastName, user?.email])

  // Separate effect to fetch lesson details when both classrooms and courses are available
  useEffect(() => {
    if (classrooms.length > 0 && courses.length > 0) {
      // Fetch lesson details for all allocated lessons
      const allLessonIds = new Set<string>()
      classrooms.forEach(classroom => {
        classroom.allocatedLessons?.forEach((lessonId: string) => {
          allLessonIds.add(lessonId)
        })
      })
      
      console.log("All lesson IDs to fetch:", Array.from(allLessonIds))
      
      if (allLessonIds.size > 0) {
        // Fetch lesson details for each course
        Promise.all(
          courses.map(course =>
            fetch(`/api/lessons?courseId=${course.id}`)
              .then(res => res.json())
          )
        )
          .then(lessonResults => {
            const allLessons = lessonResults.flat()
            console.log("All lessons fetched:", allLessons)
            const lessonMap: Record<string, any> = {}
            allLessons.forEach(lesson => {
              lessonMap[lesson.id] = lesson
            })
            console.log("Lesson details map:", lessonMap)
            setLessonDetails(lessonMap)
          })
          .catch(console.error)
      }
    }
  }, [classrooms.length, courses.length]) // Use length to avoid object reference issues

  const handleCreateClassroom = async (classroomData: Partial<Classroom>) => {
    try {
      const res = await fetch("/api/classrooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(classroomData),
      })
      
      if (res.ok) {
        const newClassroom = await res.json()
        setClassrooms(prev => [newClassroom, ...prev])
        
        // If lessons were allocated during creation, update the lessons' allocatedClassrooms
        if (newClassroom.allocatedLessons && newClassroom.allocatedLessons.length > 0) {
          // Use the allocate-lessons API to properly update both classroom and lessons
          await fetch('/api/allocate-lessons', {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              lessonIds: newClassroom.allocatedLessons, 
              classroomId: newClassroom.id, 
              action: "allocate" 
            }),
          }).catch(error => {
            console.error("Failed to update lesson allocations during classroom creation:", error)
          })
          
          // Fetch lesson details for the new classroom's allocated lessons
          const newLessonIds = newClassroom.allocatedLessons.filter((id: string) => !lessonDetails[id])
          
          // Only fetch if we have new lesson IDs and courses are available
          if (newLessonIds.length > 0 && courses.length > 0) {
            Promise.all(
              courses.map(course =>
                fetch(`/api/lessons?courseId=${course.id}`)
                  .then(res => res.json())
              )
            )
              .then(lessonResults => {
                const allLessons = lessonResults.flat()
                const newLessonMap: Record<string, any> = {}
                allLessons.forEach(lesson => {
                  if (newLessonIds.includes(lesson.id)) {
                    newLessonMap[lesson.id] = lesson
                  }
                })
                // Update lesson details with only the new lessons
                setLessonDetails(prev => ({ ...prev, ...newLessonMap }))
              })
              .catch(console.error)
          }
        }
        
        setIsCreateModalOpen(false)
      } else {
        console.error("Failed to create classroom")
      }
    } catch (error) {
      console.error("Error creating classroom:", error)
    }
  }

  const handleEditClassroom = async (classroomData: Partial<Classroom>) => {
    if (!editingClassroom) return

    try {
      const res = await fetch(`/api/classrooms?id=${editingClassroom.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(classroomData),
      })
      
      if (res.ok) {
        const updatedClassroom = await res.json()
        setClassrooms(prev => 
          prev.map(classroom => 
            classroom.id === editingClassroom.id ? updatedClassroom : classroom
          )
        )
        setIsEditModalOpen(false)
        setEditingClassroom(null)
      } else {
        console.error("Failed to update classroom")
      }
    } catch (error) {
      console.error("Error updating classroom:", error)
    }
  }

  const handleDeleteClassroom = async (classroomId: string) => {
    if (!confirm("Are you sure you want to delete this classroom?")) return

    try {
      const res = await fetch(`/api/classrooms?id=${classroomId}`, {
        method: "DELETE",
      })
      
      if (res.ok) {
        setClassrooms(prev => prev.filter(classroom => classroom.id !== classroomId))
      } else {
        console.error("Failed to delete classroom")
      }
    } catch (error) {
      console.error("Error deleting classroom:", error)
    }
  }

  const handleAssignLessons = async (lessonIds: string[]) => {
    if (!assigningClassroom) return;

    try {
      const currentLessonIds = assigningClassroom.allocatedLessons;
      
      // Determine which lessons to allocate and deallocate
      const lessonsToAllocate = lessonIds.filter(id => !currentLessonIds.includes(id));
      const lessonsToDeallocate = currentLessonIds.filter(id => !lessonIds.includes(id));

      console.log('Current lessons:', currentLessonIds);
      console.log('Selected lessons:', lessonIds);
      console.log('Lessons to allocate:', lessonsToAllocate);
      console.log('Lessons to deallocate:', lessonsToDeallocate);

      // Allocate new lessons
      if (lessonsToAllocate.length > 0) {
        const allocateRes = await fetch('/api/allocate-lessons', {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            lessonIds: lessonsToAllocate, 
            classroomId: assigningClassroom.id, 
            action: "allocate" 
          }),
        });

        if (!allocateRes.ok) {
          throw new Error('Failed to allocate lessons');
        }
      }

      // Deallocate removed lessons
      if (lessonsToDeallocate.length > 0) {
        const deallocateRes = await fetch('/api/allocate-lessons', {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            lessonIds: lessonsToDeallocate, 
            classroomId: assigningClassroom.id, 
            action: "deallocate" 
          }),
        });

        if (!deallocateRes.ok) {
          throw new Error('Failed to deallocate lessons');
        }
      }

      // Refetch all classrooms from backend to ensure state is up to date
      const refreshed = await fetch('/api/classrooms');
      if (refreshed.ok) {
        const classrooms = await refreshed.json();
        setClassrooms(classrooms);
      }

      // Update lesson details if needed
      const newLessonIds = lessonsToAllocate.filter(id => !lessonDetails[id]);

      if (newLessonIds.length > 0 && courses.length > 0) {
        Promise.all(
          courses.map(course =>
            fetch(`/api/lessons?courseId=${course.id}`)
              .then(res => res.json())
          )
        )
          .then(lessonResults => {
            const allLessons = lessonResults.flat();
            const newLessonMap: Record<string, any> = {};
            allLessons.forEach(lesson => {
              if (newLessonIds.includes(lesson.id)) {
                newLessonMap[lesson.id] = lesson;
              }
            });
            setLessonDetails(prev => ({ ...prev, ...newLessonMap }));
          })
          .catch(console.error);
      }

      setIsAssignLessonModalOpen(false);
      setAssigningClassroom(null);
    } catch (error) {
      console.error("Error updating lesson assignments:", error);
      alert("Failed to update lesson assignments. Please try again.");
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      case "completed":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const calculateClassroomStatus = (startDate: string, endDate: string): "active" | "inactive" | "completed" => {
    const now = new Date()
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    // Set time to start of day for accurate comparison
    now.setHours(0, 0, 0, 0)
    start.setHours(0, 0, 0, 0)
    end.setHours(23, 59, 59, 999)
    
    if (now < start) {
      return "inactive" // Before start date
    } else if (now > end) {
      return "completed" // After end date
    } else {
      return "active" // Between start and end date
    }
  }

  const getActualStatus = (classroom: Classroom) => {
    return calculateClassroomStatus(classroom.startDate, classroom.endDate)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const findCourseName = (courseId: string) => {
    const course = courses.find(c => c.id === courseId)
    return course?.title || "Unknown Course"
  }

  const getClassroomCoursesDisplay = (classroom: Classroom) => {
    // Filter out lessons that don't exist in lessonDetails
    const validLessonIds = classroom.allocatedLessons?.filter(lessonId => lessonDetails[lessonId]) || []
    
    if (!validLessonIds || validLessonIds.length === 0) {
      return "No lessons assigned"
    }

    // Get all courses that have lessons in this classroom
    const coursesWithLessons = new Set<string>()
    validLessonIds.forEach(lessonId => {
      const lesson = Object.values(lessonDetails).find(l => l.id === lessonId)
      if (lesson && lesson.courseId) {
        const course = courses.find(c => c.id === lesson.courseId)
        if (course) {
          coursesWithLessons.add(course.title)
        }
      }
    })

    const courseNames = Array.from(coursesWithLessons)
    if (courseNames.length === 0) {
      return `${validLessonIds.length} lessons`
    } else if (courseNames.length === 1) {
      return courseNames[0]
    } else if (courseNames.length === 2) {
      return `${courseNames[0]} & ${courseNames[1]}`
    } else {
      return `${courseNames[0]} & ${courseNames.length - 1} more courses`
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">My Classrooms</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My Classrooms</h2>
          <p className="text-muted-foreground">Manage your classroom sessions and allocate lessons</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Classroom
        </Button>
      </div>

      {classrooms.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No classrooms yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first classroom to start organizing lessons and managing students.
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Classroom
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-2">
          {classrooms.map((classroom) => (
            <Card key={classroom.id} className="hover:shadow-lg transition-shadow p-1">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{classroom.name}</CardTitle>
                    <CardDescription className="text-sm">
                      {getClassroomCoursesDisplay(classroom)}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingClassroom(classroom)
                        setIsEditModalOpen(true)
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClassroom(classroom.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Badge className={getStatusColor(getActualStatus(classroom))}>
                    {getActualStatus(classroom)}
                  </Badge>
                  <Badge variant="outline">
                    {classroom.type}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 text-sm">
                  {/* Location/Type Info - Added Indicator for both online and physical */}
                  {classroom.type === "physical" && classroom.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span>{classroom.location}</span>
                    </div>
                  )}
                  {classroom.type === "online" && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-muted-foreground" />
                      <span>Online Classroom</span>
                    </div>
                  )}
                  
                  {/* Supervisor and Capacity in a row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center gap-2">
                      <User2 className="w-4 h-4 text-muted-foreground" />
                      <span className="truncate">Supervisor: {classroom.supervisor}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span>{classroom.enrolledStudentsCount || classroom.enrolledStudents.length}/{classroom.maxCapacity} students</span>
                    </div>
                  </div>
                  
                  {/* Duration and Lessons in a row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span>{classroom.duration} weeks duration</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 text-muted-foreground">📚</div>
                      <span>{classroom.allocatedLessons.filter(lessonId => lessonDetails[lessonId]).length} lessons allocated</span>
                    </div>
                  </div>
                  
                  {/* Date Information - More Prominent */}
                  <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                    <div className="flex items-center gap-2 font-medium text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span className="text-xs uppercase tracking-wide">Schedule</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Start:</span> 
                        <span className="ml-1 font-medium">{formatDate(classroom.startDate)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">End:</span> 
                        <span className="ml-1 font-medium">{formatDate(classroom.endDate)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                {classroom.description && (
                  <p className="text-sm text-muted-foreground border-t pt-2">
                    {classroom.description}
                  </p>
                )}
                
                {/* Show allocated lesson details */}
                {classroom.allocatedLessons.filter(lessonId => lessonDetails[lessonId]).length > 0 && (
                  <div className="border-t pt-3 mt-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">ALLOCATED LESSONS:</p>
                    <div className="flex flex-wrap gap-1">
                      {classroom.allocatedLessons
                        .filter(lessonId => lessonDetails[lessonId]) // Only show lessons that exist
                        .slice(0, 3)
                        .map((lessonId) => {
                          const lesson = lessonDetails[lessonId]
                          return (
                            <Badge key={lessonId} variant="secondary" className="text-xs">
                              {lesson.title}
                            </Badge>
                          )
                        })}
                      {classroom.allocatedLessons.filter(lessonId => lessonDetails[lessonId]).length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{classroom.allocatedLessons.filter(lessonId => lessonDetails[lessonId]).length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Assign Lesson Button */}
                <div className="pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      // Always get the latest classroom object by ID from classrooms state
                      const latest = classrooms.find(c => c.id === classroom.id);
                      if (latest) setAssigningClassroom(latest);
                      setIsAssignLessonModalOpen(true);
                    }}
                    className="w-full"
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    Assign/Manage Lessons
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateClassroomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateClassroom}
        courses={courses}
      />

      <EditClassroomModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingClassroom(null)
        }}
        onSubmit={handleEditClassroom}
        classroom={editingClassroom}
      />

      {assigningClassroom && (
        <AssignLessonModal
          isOpen={isAssignLessonModalOpen}
          onClose={() => {
            setIsAssignLessonModalOpen(false)
            setAssigningClassroom(null)
          }}
          onSubmit={handleAssignLessons}
          courses={courses}
          currentLessonIds={assigningClassroom.allocatedLessons}
          classroomName={assigningClassroom.name}
        />
      )}
    </div>
  )
}