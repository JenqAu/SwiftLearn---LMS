"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { TrendingUp, Users, Clock } from "lucide-react"

// Mock data for demonstration
const studentProgressData = [
  { course: "Computer Science 101", completed: 85, total: 100 },
  { course: "Data Structures", completed: 72, total: 100 },
  { course: "Algorithms", completed: 90, total: 100 },
  { course: "Web Development", completed: 68, total: 100 },
  { course: "Database Systems", completed: 78, total: 100 },
]

const graduationData = [
  { name: "On Track", value: 65, color: "#22c55e" },
  { name: "At Risk", value: 25, color: "#f59e0b" },
  { name: "Off Track", value: 10, color: "#ef4444" },
]

const activityData = [
  { month: "Jan", activeStudents: 120, totalStudents: 150 },
  { month: "Feb", activeStudents: 135, totalStudents: 150 },
  { month: "Mar", activeStudents: 142, totalStudents: 150 },
  { month: "Apr", activeStudents: 138, totalStudents: 150 },
  { month: "May", activeStudents: 145, totalStudents: 150 },
  { month: "Jun", activeStudents: 148, totalStudents: 150 },
]

export function InstructorReports() {
  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,247</div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Completion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">78.5%</div>
            <p className="text-xs text-muted-foreground">
              +2.1% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active This Week</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">892</div>
            <p className="text-xs text-muted-foreground">
              +8% from last week
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student Progress Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Student Progress by Course</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={studentProgressData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="course"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  fontSize={12}
                />
                <YAxis />
                <Tooltip
                  formatter={(value, name) => [
                    name === 'completed' ? `${value}%` : value,
                    name === 'completed' ? 'Completion Rate' : 'Total'
                  ]}
                />
                <Bar dataKey="completed" fill="#3b82f6" name="completed" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Graduation Status Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Graduation Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={graduationData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {graduationData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Activity Monitoring Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Student Activity Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip
                formatter={(value, name) => [
                  value,
                  name === 'activeStudents' ? 'Active Students' : 'Total Students'
                ]}
              />
              <Bar dataKey="activeStudents" fill="#10b981" name="activeStudents" />
              <Bar dataKey="totalStudents" fill="#e5e7eb" name="totalStudents" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}