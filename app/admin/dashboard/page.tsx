"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { UserPlus } from "lucide-react"
import { CreateInstructorModal } from "@/components/admin/create-instructor-modal"
import { RouteGuard } from "@/components/auth/route-guard"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { useAuth } from "@/lib/auth-context"
import { ThemeToggle } from "@/components/theme-toggle"

function AdminDashboardContent() {
  const { createInstructor, instructors } = useAuth()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("users")

  const handleCreateInstructor = (instructorData: {
    title: string
    firstName: string
    lastName: string
    email: string
    password: string
  }) => {
    console.log("Creating instructor:", instructorData)
    createInstructor(instructorData)
    setIsCreateModalOpen(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex">
      <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground mb-2">Admin Dashboard</h1>
              <p className="text-lg text-muted-foreground">Create and manage instructor accounts</p>
            </div>

            {/* Toggle aligned right */}
            <ThemeToggle />
          </div>


          {activeTab === "users" && (
            <>
              <div className="grid md:grid-cols-1 gap-6 mb-8 max-w-md">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Instructors</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{instructors.length}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="font-heading flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-primary" />
                    Instructor Management
                  </CardTitle>
                  <CardDescription>Create new instructor accounts for the platform</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">
                      Create instructor accounts to expand your teaching team
                    </p>
                    <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2 mx-auto">
                      <UserPlus className="w-4 h-4" />
                      Create Instructor Account
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === "overview" && (
            <Card>
              <CardHeader>
                <CardTitle>System Overview</CardTitle>
                <CardDescription>Platform statistics and insights</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Overview content coming soon...</p>
              </CardContent>
            </Card>
          )}

          {activeTab === "courses" && (
            <Card>
              <CardHeader>
                <CardTitle>Course Management</CardTitle>
                <CardDescription>Manage all courses on the platform</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Course management content coming soon...</p>
              </CardContent>
            </Card>
          )}

          {activeTab === "analytics" && (
            <Card>
              <CardHeader>
                <CardTitle>Analytics</CardTitle>
                <CardDescription>Platform usage and performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Analytics content coming soon...</p>
              </CardContent>
            </Card>
          )}

          {activeTab === "settings" && (
            <Card>
              <CardHeader>
                <CardTitle>System Settings</CardTitle>
                <CardDescription>Configure platform settings</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Settings content coming soon...</p>
              </CardContent>
            </Card>
          )}

          {/* Create Instructor Modal */}
          <CreateInstructorModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
            onSubmit={handleCreateInstructor}
          />
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <RouteGuard allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </RouteGuard>
  )
}
