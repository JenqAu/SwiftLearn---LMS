"use client"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { BookOpen, LogOut, GraduationCap, Users, FileText, Settings, UsersRound, BarChart3 } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useRouter, usePathname } from "next/navigation"

interface InstructorSidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const sidebarItems = [
  { id: "my-courses", label: "My Courses", icon: BookOpen },
  { id: "my-lessons", label: "My Lessons", icon: FileText },
  { id: "my-classrooms", label: "My Classrooms", icon: Users },
  { id: "student", label: "Student", icon: UsersRound },
  { id: "report", label: "Report", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings }
]

export function InstructorSidebar({ activeTab, onTabChange }: InstructorSidebarProps) {
  const { logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  // Determine active tab based on current path
  const getActiveTab = () => {
    if (pathname === "/instructor/student") return "student"
    if (pathname === "/instructor/dashboard") {
      return activeTab
    }
    return activeTab
  }

  const currentActiveTab = getActiveTab()

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  const handleNavigation = (tabId: string) => {
    onTabChange(tabId)
    
    // Navigate to the appropriate page
    switch (tabId) {
      case "my-courses":
        router.push("/instructor/dashboard?tab=my-courses")
        break
      case "my-lessons":
        router.push("/instructor/dashboard?tab=my-lessons")
        break
      case "my-classrooms":
        router.push("/instructor/dashboard?tab=my-classrooms")
        break
      case "student":
        router.push("/instructor/student")
        break
      case "report":
        // For now, navigate to dashboard with report tab
        router.push("/instructor/dashboard?tab=report")
        break
      case "settings":
        // For now, navigate to dashboard with settings tab
        router.push("/instructor/dashboard?tab=settings")
        break
      default:
        // For tabs handled within the current page, use onTabChange
        onTabChange(tabId)
    }
  }

  return (
    <div className="fixed left-0 top-0 w-64 bg-card border-r border-border flex flex-col h-screen z-10">
      {/* Header */}
      <div className="p-6">
        <div className="flex items-center gap-2 mb-2">
          <GraduationCap className="w-5 h-5 text-primary" />
          <h2 className="font-heading text-xl font-bold text-foreground">SwiftLearn</h2>
        </div>
        <p className="text-sm text-muted-foreground">Instructor Portal</p>
      </div>

      <Separator />

      {/* Navigation */}
      <nav className="p-4">
        <div className="space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon
            return (
              <Button
                key={item.id}
                variant={currentActiveTab === item.id ? "secondary" : "ghost"}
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

      {/* Spacer to push footer to bottom */}
      <div className="flex-1"></div>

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
