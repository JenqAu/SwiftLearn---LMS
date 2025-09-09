"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plus, Search, Edit, Trash2, Eye } from "lucide-react"
import { CreateInstructorModal } from "./create-instructor-modal"

// Mock users data
const users = [
  {
    id: "1",
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@swiftlearn.edu",
    role: "instructor",
    status: "Active",
    courses: 3,
    students: 156,
    joinDate: "2024-01-15",
  },
  {
    id: "2",
    name: "Prof. Michael Chen",
    email: "michael.chen@swiftlearn.edu",
    role: "instructor",
    status: "Active",
    courses: 2,
    students: 89,
    joinDate: "2024-02-01",
  },
  {
    id: "3",
    name: "Alice Johnson",
    email: "alice.johnson@student.edu",
    role: "student",
    status: "Active",
    courses: 4,
    progress: 85,
    joinDate: "2024-03-10",
  },
  {
    id: "4",
    name: "Bob Smith",
    email: "bob.smith@student.edu",
    role: "student",
    status: "Active",
    courses: 4,
    progress: 72,
    joinDate: "2024-03-12",
  },
  {
    id: "5",
    name: "Dr. Emily Rodriguez",
    email: "emily.rodriguez@swiftlearn.edu",
    role: "instructor",
    status: "Inactive",
    courses: 1,
    students: 23,
    joinDate: "2024-01-20",
  },
]

export function UserManagement() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRole, setSelectedRole] = useState("all")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = selectedRole === "all" || user.role === selectedRole
    return matchesSearch && matchesRole
  })

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800"
      case "instructor":
        return "bg-blue-100 text-blue-800"
      case "student":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusColor = (status: string) => {
    return status === "Active" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
  }

  const handleCreateInstructor = (instructorData: {
    title: string
    firstName: string
    lastName: string
    email: string
  }) => {
    console.log("Creating instructor:", instructorData)
    // TODO: Implement actual instructor creation
    setIsCreateModalOpen(false)
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold text-foreground mb-2">User Management</h1>
          <p className="text-muted-foreground">Manage students, instructors, and administrators</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Create Instructor
        </Button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Instructors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.filter((u) => u.role === "instructor").length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.filter((u) => u.role === "student").length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.filter((u) => u.status === "Active").length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="font-heading">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedRole === "all" ? "default" : "outline"}
                onClick={() => setSelectedRole("all")}
                className={selectedRole !== "all" ? "bg-transparent" : ""}
              >
                All
              </Button>
              <Button
                variant={selectedRole === "instructor" ? "default" : "outline"}
                onClick={() => setSelectedRole("instructor")}
                className={selectedRole !== "instructor" ? "bg-transparent" : ""}
              >
                Instructors
              </Button>
              <Button
                variant={selectedRole === "student" ? "default" : "outline"}
                onClick={() => setSelectedRole("student")}
                className={selectedRole !== "student" ? "bg-transparent" : ""}
              >
                Students
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading">Users ({filteredUsers.length})</CardTitle>
          <CardDescription>Manage user accounts and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="font-medium text-primary">{user.name.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex gap-2">
                    <Badge className={getRoleColor(user.role)}>{user.role}</Badge>
                    <Badge className={getStatusColor(user.status)}>{user.status}</Badge>
                  </div>

                  <div className="text-right text-sm">
                    {user.role === "instructor" ? (
                      <>
                        <p className="font-medium">{user.courses} courses</p>
                        <p className="text-muted-foreground">{user.students} students</p>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">{user.courses} enrolled</p>
                        <p className="text-muted-foreground">{user.progress}% progress</p>
                      </>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="bg-transparent">
                      <Eye className="w-4 h-4" />
                    </Button>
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
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create Instructor Modal */}
      <CreateInstructorModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateInstructor}
      />
    </div>
  )
}
