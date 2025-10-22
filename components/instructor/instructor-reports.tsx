"use client"

import { useEffect, useState, type ReactNode } from "react"
import { TrendingUp, Users, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

type InstructorReportPayload = {
  metrics: {
    totalStudents: number
    averageCompletion: number
    activeThisWeek: number
  }
  progressByCourse: Array<{ course: string; completed: number; total: number }>
  graduationDistribution: Array<{ name: string; value: number; color: string }>
  activityByMonth: Array<{ month: string; activeStudents: number; totalStudents: number }>
}

type MetricCardProps = Readonly<{
  title: string
  icon: ReactNode
  value: string
  description: string
  loading: boolean
}>

function MetricCard({ title, icon, value, description, loading }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{loading ? "…" : value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

type ChartCardProps = Readonly<{
  title: string
  loading: boolean
  error: string | null
  hasData: boolean
  emptyMessage: string
  children: ReactNode
}>

function ChartCard({ title, loading, error, hasData, emptyMessage, children }: ChartCardProps) {
  let content: ReactNode

  if (error) {
    content = <p className="text-sm text-destructive">{error}</p>
  } else if (loading) {
    content = <p className="text-sm text-muted-foreground">Loading insights…</p>
  } else if (hasData) {
    content = children
  } else {
    content = <p className="text-sm text-muted-foreground">{emptyMessage}</p>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  )
}

export function InstructorReports() {
  const { user } = useAuth()
  const [reportData, setReportData] = useState<InstructorReportPayload | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user?.id) {
      setReportData(null)
      return
    }

    let isActive = true // Avoid state updates if the component unmounts mid-fetch.
    const loadReport = async () => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({ instructorId: user.id })
        if (user.firstName && user.lastName) {
          params.set("director", `${user.firstName} ${user.lastName}`)
        }
        if (user.email) {
          params.set("email", user.email)
        }

        const response = await fetch(`/api/instructor-reports?${params.toString()}`)
        if (!response.ok) {
          throw new Error("Failed to load instructor insights")
        }

        const data = (await response.json()) as InstructorReportPayload
        if (isActive) {
          setReportData(data)
        }
      } catch (fetchError) {
        if (isActive) {
          setError(fetchError instanceof Error ? fetchError.message : "Something went wrong")
          setReportData(null)
        }
      } finally {
        if (isActive) {
          setLoading(false)
        }
      }
    }

    void loadReport()

    return () => {
      isActive = false
    }
  }, [user?.id])

  if (!user) {
    return <p className="text-sm text-muted-foreground">Sign in as an instructor to see analytics.</p>
  }

  const totalStudents = reportData?.metrics.totalStudents ?? 0
  const averageCompletion = reportData?.metrics.averageCompletion ?? 0
  const activeThisWeek = reportData?.metrics.activeThisWeek ?? 0

  const showProgressChart = (reportData?.progressByCourse.length ?? 0) > 0
  const showGraduationChart = (reportData?.graduationDistribution.some((entry) => entry.value > 0) ?? false)
  const showActivityChart = (reportData?.activityByMonth.length ?? 0) > 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title="Total Students"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          value={totalStudents.toLocaleString()}
          description="Students across your courses"
          loading={loading}
        />

        <MetricCard
          title="Average Completion Rate"
          icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
          value={`${averageCompletion}%`}
          description="Across all active enrollments"
          loading={loading}
        />

        <MetricCard
          title="Active This Week"
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          value={activeThisWeek.toLocaleString()}
          description="Students engaging in the past 7 days"
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Student Progress by Course"
          loading={loading}
          error={error}
          hasData={showProgressChart}
          emptyMessage="No course progress data yet."
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={reportData?.progressByCourse ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="course" angle={-45} textAnchor="end" height={80} fontSize={12} />
              <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
              <Tooltip formatter={(value: number, name: string) => [name === "completed" ? `${value}%` : value, "Completion Rate"]} />
              <Bar dataKey="completed" fill="#3b82f6" name="completed" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Graduation Status Distribution"
          loading={loading}
          error={error}
          hasData={showGraduationChart}
          emptyMessage="No student graduation data yet."
        >
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={reportData?.graduationDistribution ?? []}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                dataKey="value"
              >
                {reportData?.graduationDistribution.map((entry) => (
                  <Cell key={`grad-${entry.name}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Student Activity Over Time"
        loading={loading}
        error={error}
        hasData={showActivityChart}
        emptyMessage="No activity recorded for your courses yet."
      >
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={reportData?.activityByMonth ?? []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis allowDecimals={false} />
            <Tooltip formatter={(value: number, name: string) => [value, name === "activeStudents" ? "Active Students" : "Total Students"]} />
            <Bar dataKey="activeStudents" fill="#10b981" name="activeStudents" />
            <Bar dataKey="totalStudents" fill="#e5e7eb" name="totalStudents" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}