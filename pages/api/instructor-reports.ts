import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"

interface InstructorReportResponse {
  metrics: {
    totalStudents: number
    averageCompletion: number
    activeThisWeek: number
  }
  progressByCourse: Array<{ course: string; completed: number; total: number }>
  graduationDistribution: Array<{ name: string; value: number; color: string }>
  activityByMonth: Array<{ month: string; activeStudents: number; totalStudents: number }>
}

type CourseDocumentLike = {
  id: string
  title: string
  studentsEnrolled?: string[]
}

type EnrollmentDocumentLike = {
  studentId: string
  courseId: string
  progress?: number
  status?: string
  updatedAt?: Date
}

const ON_TRACK_THRESHOLD = 70
const AT_RISK_THRESHOLD = 40
const MAX_CHART_MONTHS = 6

function unique<T>(items: Iterable<T>): T[] {
  return Array.from(new Set(items))
}

function getMonthLabel(date: Date): string {
  return date.toLocaleString("default", { month: "short" })
}

function average(numbers: number[]): number {
  if (numbers.length === 0) return 0
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length
}

function getProgressValue(record: EnrollmentDocumentLike): number {
  if (typeof record.progress === "number") {
    return record.progress
  }
  return record.status === "completed" ? 100 : 0
}

function buildEmptyReport(): InstructorReportResponse {
  return {
    metrics: {
      totalStudents: 0,
      averageCompletion: 0,
      activeThisWeek: 0,
    },
    progressByCourse: [],
    graduationDistribution: [
      { name: "On Track", value: 0, color: "#22c55e" },
      { name: "At Risk", value: 0, color: "#f59e0b" },
      { name: "Off Track", value: 0, color: "#ef4444" },
    ],
    activityByMonth: [],
  }
}

function normalizeCourse(course: any): CourseDocumentLike {
  return {
    id: String(course.id),
    title: course.title,
    studentsEnrolled: course.studentsEnrolled ?? [],
  }
}

function normalizeEnrollment(enrollment: any): EnrollmentDocumentLike {
  return {
    studentId: String(enrollment.studentId),
    courseId: String(enrollment.courseId),
    progress: enrollment.progress,
    status: enrollment.status,
    updatedAt: enrollment.updatedAt ? new Date(enrollment.updatedAt) : undefined,
  }
}

function collectUniqueStudentIds(courses: CourseDocumentLike[], enrollments: EnrollmentDocumentLike[]): string[] {
  const fromCourses = courses.flatMap((course) => course.studentsEnrolled ?? [])
  const fromEnrollments = enrollments.map((enrollment) => enrollment.studentId)
  return unique([...fromCourses, ...fromEnrollments])
}

function groupEnrollmentsByCourse(enrollments: EnrollmentDocumentLike[]): Map<string, EnrollmentDocumentLike[]> {
  const map = new Map<string, EnrollmentDocumentLike[]>()
  for (const enrollment of enrollments) {
    const courseId = enrollment.courseId
    const bucket = map.get(courseId)
    if (bucket) {
      bucket.push(enrollment)
    } else {
      map.set(courseId, [enrollment])
    }
  }
  return map
}

function calculateProgressByCourse(
  courses: CourseDocumentLike[],
  enrollmentsByCourse: Map<string, EnrollmentDocumentLike[]>
): { progressByCourse: InstructorReportResponse["progressByCourse"]; averageCompletion: number } {
  const progressByCourse = courses.map((course) => {
    const courseEnrollments = enrollmentsByCourse.get(course.id) ?? []
    const progressValues = courseEnrollments.map(getProgressValue)
    const completionRate = Math.round(average(progressValues))
    return {
      course: course.title,
      completed: completionRate,
      total: 100,
    }
  })

  const averageCompletion = Math.round(average(progressByCourse.map((course) => course.completed)))

  return { progressByCourse, averageCompletion }
}

function calculateActiveThisWeek(enrollments: EnrollmentDocumentLike[]): number {
  const now = new Date()
  const weekAgo = new Date(now)
  weekAgo.setDate(now.getDate() - 7)
  const active = enrollments.filter((enrollment) => enrollment.updatedAt && enrollment.updatedAt >= weekAgo)
  return unique(active.map((enrollment) => enrollment.studentId)).length
}

function calculateGraduationDistribution(
  studentIds: string[],
  enrollments: EnrollmentDocumentLike[]
): InstructorReportResponse["graduationDistribution"] {
  if (studentIds.length === 0) {
    return [
      { name: "On Track", value: 0, color: "#22c55e" },
      { name: "At Risk", value: 0, color: "#f59e0b" },
      { name: "Off Track", value: 0, color: "#ef4444" },
    ]
  }

  let onTrack = 0
  let atRisk = 0
  let offTrack = 0

  for (const studentId of studentIds) {
    const studentEnrollments = enrollments.filter((enrollment) => enrollment.studentId === studentId)
    const progressValues = studentEnrollments.map(getProgressValue)
    const averageProgress = average(progressValues)

    if (averageProgress >= ON_TRACK_THRESHOLD) {
      onTrack += 1
    } else if (averageProgress >= AT_RISK_THRESHOLD) {
      atRisk += 1
    } else {
      offTrack += 1
    }
  }

  return [
    { name: "On Track", value: onTrack, color: "#22c55e" },
    { name: "At Risk", value: atRisk, color: "#f59e0b" },
    { name: "Off Track", value: offTrack, color: "#ef4444" },
  ]
}

function buildMonthBuckets(reference: Date): Array<{ month: string; start: Date; end: Date }> {
  const buckets: Array<{ month: string; start: Date; end: Date }> = []
  for (let i = MAX_CHART_MONTHS - 1; i >= 0; i -= 1) {
    const start = new Date(reference.getFullYear(), reference.getMonth() - i, 1)
    const end = new Date(reference.getFullYear(), reference.getMonth() - i + 1, 0, 23, 59, 59, 999)
    buckets.push({ month: getMonthLabel(start), start, end })
  }
  return buckets
}

function calculateActivityByMonth(
  enrollments: EnrollmentDocumentLike[],
  totalStudents: number
): InstructorReportResponse["activityByMonth"] {
  const now = new Date()
  const buckets = buildMonthBuckets(now)

  return buckets.map(({ month, start, end }) => {
    const activeStudentIds = unique(
      enrollments
        .filter((enrollment) => enrollment.updatedAt && enrollment.updatedAt >= start && enrollment.updatedAt <= end)
        .map((enrollment) => enrollment.studentId)
    )
    return {
      month,
      activeStudents: activeStudentIds.length,
      totalStudents,
    }
  })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<InstructorReportResponse | { error: string }>) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  try {
    await connectToDatabase()

    const identifiers = new Set<string>()
    const instructorId = typeof req.query.instructorId === "string" ? req.query.instructorId.trim() : undefined
    const directorName = typeof req.query.director === "string" ? req.query.director.trim() : undefined
    const email = typeof req.query.email === "string" ? req.query.email.trim() : undefined

    if (instructorId) identifiers.add(instructorId)
    if (directorName) identifiers.add(directorName)
    if (email) identifiers.add(email)

    if (identifiers.size === 0) {
      return res.status(400).json({ error: "Missing instructor identifier" })
    }

    const courseDocuments = await InstructorCourse.find({ director: { $in: Array.from(identifiers) } })
    if (courseDocuments.length === 0) {
      return res.status(200).json(buildEmptyReport())
    }

    const courses = courseDocuments.map(normalizeCourse)
    const enrollmentsRaw = await StudentLessonEnrollment.find({
      courseId: { $in: courses.map((course) => course.id) },
    })
    const enrollments = enrollmentsRaw.map(normalizeEnrollment)

    const uniqueStudentIds = collectUniqueStudentIds(courses, enrollments)
    const enrollmentsByCourse = groupEnrollmentsByCourse(enrollments)
    const { progressByCourse, averageCompletion } = calculateProgressByCourse(courses, enrollmentsByCourse)
    const activeThisWeek = calculateActiveThisWeek(enrollments)
    const graduationDistribution = calculateGraduationDistribution(uniqueStudentIds, enrollments)
    const activityByMonth = calculateActivityByMonth(enrollments, uniqueStudentIds.length)

    return res.status(200).json({
      metrics: {
        totalStudents: uniqueStudentIds.length,
        averageCompletion,
        activeThisWeek,
      },
      progressByCourse,
      graduationDistribution,
      activityByMonth,
    })
  } catch (error) {
    console.error("Failed to build instructor report", error)
    return res.status(500).json({ error: "Failed to build instructor report" })
  }
}
