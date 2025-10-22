"use client"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { BookOpen, User, Settings, LogOut, GraduationCap, MapPin, FileText, BarChart3, UsersRound } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"

interface StudentSidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const sidebarItems = [
  { id: "my-courses", label: "My Courses", icon: BookOpen },
  // { id: "my-lessons", label: "My Lessons", icon: FileText },
  { id: "my-classrooms", label: "My Classrooms", icon: MapPin },
  { id: "student", label: "Student", icon: UsersRound },
  { id: "report", label: "Report", icon: BarChart3 },
  // { id: "profile", label: "Profile", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
]

export function StudentSidebar({ activeTab, onTabChange }: StudentSidebarProps) {
  const { logout } = useAuth()
  const router = useRouter()

  const handleNavigation = (tabId: string) => {
    onTabChange(tabId)
    
    // Navigate to the appropriate page
    switch (tabId) {
      case "my-courses":
        router.push("/student/dashboard?tab=my-courses")
        break
      case "my-lessons":
        router.push("/student/lessons")
        break
      case "my-classrooms":
        router.push("/student/classroom")
        break
      case "student":
        router.push("/student/student")
        break
      case "report":
        router.push("/student/dashboard?tab=report")
        break
      case "profile":
        // Profile page not implemented yet
        break
      case "settings":
        router.push("/student/dashboard?tab=settings")
        break
    }
  }

  const handleLogout = () => {
    logout()
    router.push("/auth/login")
  }

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-6">
        <div className="flex items-center gap-2 mb-2">
          <GraduationCap className="w-5 h-5 text-primary" />
          <h2 className="font-heading text-xl font-bold text-foreground">SwiftLearn</h2>
        </div>
        <p className="text-sm text-muted-foreground">Student Portal</p>
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon
            return (
              <Button
                key={item.id}
                variant={activeTab === item.id ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => handleNavigation(item.id)}
              >
                <Icon className="w-4 h-4 mr-3" />
                {item.label}
              </Button>
            )
          })}
        </div>
      </nav>

      <Separator />

      {/* Footer */}
      <div className="p-4">
        <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-3" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}
