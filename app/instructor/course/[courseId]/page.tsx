"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { ArrowLeft, Users, BookOpen, FileText, Settings, Plus, Edit, Trash2, Eye } from "lucide-react"
import Link from "next/link"

// Mock course data - in real app, this would be fetched based on courseId
const courseData = {
  id: "cs101",
  title: "Introduction to Computer Science",
  description:
    "Learn the fundamentals of programming and computational thinking with hands-on projects and real-world applications",
  credits: 30,
  duration: "12 weeks",
  status: "Active",
  createdAt: "2024-01-15",
  enrolledStudents: 89,
  maxStudents: 100,
  instructor: "Dr. Sarah Johnson",
}

const enrolledStudents = [
  { id: "1", name: "Alice Johnson", email: "alice@example.com", progress: 85, lastActive: "2 hours ago" },
  { id: "2", name: "Bob Smith", email: "bob@example.com", progress: 72, lastActive: "1 day ago" },
  { id: "3", name: "Carol Davis", email: "carol@example.com", progress: 94, lastActive: "30 minutes ago" },
  { id: "4", name: "David Wilson", email: "david@example.com", progress: 68, lastActive: "3 hours ago" },
  { id: "5", name: "Eva Brown", email: "eva@example.com", progress: 91, lastActive: "1 hour ago" },
]

const courseContent = [
  {
    id: "1",
    title: "Introduction to Programming",
    type: "lesson",
    duration: "45 min",
    completed: 89,
    total: 89,
  },
  {
    id: "2",
    title: "Variables and Data Types",
    type: "lesson",
    duration: "60 min",
    completed: 87,
    total: 89,
  },
  {
    id: "3",
    title: "Programming Assignment 1",
    type: "assignment",
    duration: "2 hours",
    completed: 82,
    total: 89,
  },
  {
    id: "4",
    title: "Control Structures",
    type: "lesson",
    duration: "50 min",
    completed: 78,
    total: 89,
  },
  {
    id: "5",
    title: "Functions and Methods",
    type: "lesson",
    duration: "55 min",
    completed: 65,
    total: 89,
  },
]

const assignments = [
  {
    id: "1",
    title: "Hello World Program",
    dueDate: "2024-02-15",
    submitted: 85,
    total: 89,
    status: "Active",
  },
  {
    id: "2",
    title: "Calculator Project",
    dueDate: "2024-02-28",
    submitted: 67,
    total: 89,
    status: "Active",
  },
  {
    id: "3",
    title: "Final Project Proposal",
    dueDate: "2024-03-15",
    submitted: 23,
    total: 89,
    status: "Upcoming",
  },
]

export default function CourseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("overview")

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/instructor/dashboard"
            className="inline-flex items-center text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">{courseData.title}</h1>
              <p className="text-lg text-muted-foreground mb-4">{courseData.description}</p>
              <div className="flex items-center gap-4">
                <Badge className="bg-green-100 text-green-800">{courseData.status}</Badge>
                <span className="text-sm text-muted-foreground">{courseData.credits} credits</span>
                <span className="text-sm text-muted-foreground">{courseData.duration}</span>
              </div>
            </div>
            <Button>
              <Settings className="w-4 h-4 mr-2" />
              Course Settings
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Enrolled Students</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{courseData.enrolledStudents}</div>
              <div className="text-xs text-muted-foreground">
                {courseData.maxStudents - courseData.enrolledStudents} spots remaining
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Average Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(
                  enrolledStudents.reduce((sum, student) => sum + student.progress, 0) / enrolledStudents.length,
                )}
                %
              </div>
              <div className="text-xs text-muted-foreground">Across all students</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Content Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{courseContent.length}</div>
              <div className="text-xs text-muted-foreground">Lessons & assignments</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completion Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(
                  (courseContent.reduce((sum, item) => sum + item.completed, 0) /
                    (courseContent.length * courseData.enrolledStudents)) *
                    100,
                )}
                %
              </div>
              <div className="text-xs text-muted-foreground">Overall completion</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="assignments">Assignments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-heading">Recent Activity</CardTitle>
                  <CardDescription>Latest student interactions and submissions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50">
                      <div className="w-2 h-2 rounded-full bg-green-500 mt-2" />
                      <div>
                        <p className="font-medium text-sm">Alice Johnson submitted assignment</p>
                        <p className="text-xs text-muted-foreground">Calculator Project - 2 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-2" />
                      <div>
                        <p className="font-medium text-sm">5 students completed lesson</p>
                        <p className="text-xs text-muted-foreground">Functions and Methods - 4 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50">
                      <div className="w-2 h-2 rounded-full bg-yellow-500 mt-2" />
                      <div>
                        <p className="font-medium text-sm">Bob Smith asked a question</p>
                        <p className="text-xs text-muted-foreground">About variable scope - 6 hours ago</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Course Progress */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-heading">Course Progress</CardTitle>
                  <CardDescription>Student completion by content section</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {courseContent.slice(0, 5).map((item) => (
                      <div key={item.id}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">{item.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {item.completed}/{item.total}
                          </span>
                        </div>
                        <Progress value={(item.completed / item.total) * 100} className="h-2" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="students" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-heading flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Enrolled Students ({enrolledStudents.length})
                </CardTitle>
                <CardDescription>Manage and track student progress</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {enrolledStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="font-medium text-primary">{student.name.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="font-medium">{student.name}</p>
                          <p className="text-sm text-muted-foreground">{student.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm font-medium">{student.progress}% complete</p>
                          <p className="text-xs text-muted-foreground">Last active: {student.lastActive}</p>
                        </div>
                        <Progress value={student.progress} className="w-20 h-2" />
                        <Button variant="outline" size="sm" className="bg-transparent">
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="font-heading flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      Course Content
                    </CardTitle>
                    <CardDescription>Manage lessons, materials, and resources</CardDescription>
                  </div>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Content
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {courseContent.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <Badge variant="outline" className="text-xs">
                              {item.type}
                            </Badge>
                            <span>{item.duration}</span>
                            <span>
                              {item.completed}/{item.total} completed
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" className="bg-transparent">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive bg-transparent"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="font-heading flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Assignments
                    </CardTitle>
                    <CardDescription>Track assignment submissions and grades</CardDescription>
                  </div>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Assignment
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {assignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                    >
                      <div>
                        <p className="font-medium">{assignment.title}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
                          <Badge
                            variant="outline"
                            className={assignment.status === "Active" ? "text-green-600" : "text-yellow-600"}
                          >
                            {assignment.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {assignment.submitted}/{assignment.total} submitted
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {Math.round((assignment.submitted / assignment.total) * 100)}% completion
                          </p>
                        </div>
                        <Button variant="outline" size="sm" className="bg-transparent">
                          <Eye className="w-4 h-4 mr-1" />
                          Review
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
