import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import Lesson from "@/models/Lesson"

interface CourseSummary {
  id: string
  title: string
  description: string
  instructor: string
  credits: number
  duration: string
  students: number
  rating: number
  difficulty: string
  category: string
  progress: number
  nextDeadline: string
  totalLessons: number
  completedLessons: number
}

const DEFAULT_COURSE_CREDITS = 30

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return 0
}

function normalizeId(value: unknown): string {
  if (value && typeof (value as { toString: () => string }).toString === "function") {
    try {
      const stringValue = (value as { toString: () => string }).toString()
      if (stringValue && stringValue !== "[object Object]") {
        return stringValue
      }
    } catch (error) {
      console.warn("Failed to normalize identifier", value, error)
    }
  }
  if (value === null || value === undefined) {
    return ""
  }
  if (typeof value === "object") {
    try {
      const serialized = JSON.stringify(value)
      if (serialized) {
        return serialized
      }
    } catch (error) {
      console.warn("Failed to JSON stringify identifier", value, error)
    }
    return "[object Object]"
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    return String(value)
  }
  return ""
}

async function buildEnrolledCourseSummaries(studentId: string): Promise<CourseSummary[]> {
  const enrolledCourses = await InstructorCourse.find({
    studentsEnrolled: studentId,
  }).sort({ createdAt: -1 })

  if (enrolledCourses.length === 0) {
    return []
  }

  const courseIds = enrolledCourses.map((course) => normalizeId(course.id))
  const explicitLessonIds = new Set<string>()
  for (const course of enrolledCourses) {
    for (const lessonId of course.lessons || []) {
      explicitLessonIds.add(normalizeId(lessonId))
    }
  }

  const lessonEnrollmentDocs = await StudentLessonEnrollment.find({
    studentId,
    courseId: { $in: courseIds },
  })

  const enrollmentLessonIds = new Set<string>()
  for (const enrollment of lessonEnrollmentDocs) {
    if (enrollment.lessonId) {
      enrollmentLessonIds.add(normalizeId(enrollment.lessonId))
    }
  }

  const lessonFilters: any[] = [{ courseId: { $in: courseIds } }]
  if (explicitLessonIds.size > 0) {
    lessonFilters.push({ id: { $in: Array.from(explicitLessonIds) } })
  }
  if (enrollmentLessonIds.size > 0) {
    lessonFilters.push({ id: { $in: Array.from(enrollmentLessonIds) } })
  }

  const lessons = await Lesson.find({ $or: lessonFilters })
  const lessonsById = new Map<string, typeof lessons[number]>()
  for (const lesson of lessons) {
    lessonsById.set(normalizeId(lesson.id), lesson)
  }

  return enrolledCourses.map((courseDoc) => {
    const course = courseDoc.toObject()
    const normalizedCourseId = normalizeId(course.id)
    const courseLessonIds = new Set<string>((course.lessons || []).map((id: unknown) => normalizeId(id)))
    const courseLessons = lessons.filter(
      (lesson) => normalizeId(lesson.courseId) === normalizedCourseId || courseLessonIds.has(normalizeId(lesson.id))
    )
    const courseEnrollments = lessonEnrollmentDocs.filter(
      (enrollment) => normalizeId(enrollment.courseId) === normalizedCourseId
    )

    const totalLessons = courseLessons.length || courseEnrollments.length || 0
    const completedLessons = courseEnrollments.filter(
      (enrollment) => enrollment.status === "completed" || (enrollment.progress ?? 0) >= 100
    ).length
    const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

    const creditsFromLessons = courseLessons.reduce((sum, lesson) => sum + toNumber(lesson.credits), 0)

    let credits = toNumber(course.totalCredit ?? course.credits)
    if (credits <= 0) {
      credits = creditsFromLessons
    }
    if (credits <= 0) {
      const inferredFromEnrollments = courseEnrollments.reduce((sum, enrollment) => {
        const lesson = lessonsById.get(normalizeId(enrollment.lessonId))
        return sum + toNumber(lesson?.credits)
      }, 0)
      credits = inferredFromEnrollments
    }
    if (credits <= 0) {
      credits = DEFAULT_COURSE_CREDITS
    }

    const nextDeadlineDate = courseEnrollments
      .filter((enrollment) => enrollment.status !== "completed" && enrollment.startTime)
      .map((enrollment) => enrollment.startTime as Date)
      .sort((a, b) => a.getTime() - b.getTime())[0] ?? null

    return {
      id: normalizedCourseId,
      title: course.title,
      description: course.description ?? "",
      instructor: course.director ?? course.instructor ?? "",
      credits,
      duration: course.duration ?? "",
      students: Array.isArray(course.studentsEnrolled) ? course.studentsEnrolled.length : 0,
      rating: course.rating ?? 0,
      difficulty: course.difficulty ?? "",
      category: course.category ?? "",
      progress,
      nextDeadline: nextDeadlineDate ? nextDeadlineDate.toISOString() : "",
      totalLessons,
      completedLessons,
    }
  })
}

async function handleGetEnrolledCourses(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { studentId } = req.query
    if (!studentId) {
      return res.status(400).json({ error: "Missing studentId" })
    }

    const summaries = await buildEnrolledCourseSummaries(String(studentId))

    res.status(200).json(summaries)
  } catch (error) {
    console.error("Failed to fetch enrolled courses", error)
    res.status(500).json({ error: "Failed to fetch enrolled courses" })
  }
}

async function handlePostEnrolledCourses(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { courseIds, studentId, action = "set" } = req.body
    if (!Array.isArray(courseIds) || !studentId) {
      return res.status(400).json({ error: "Missing courseIds or studentId" })
    }

    const selectedCount = courseIds.length
    if (selectedCount > 4) {
      return res.status(400).json({
        error: "Maximum enrollment limit exceeded. Students can enroll in a maximum of 4 courses.",
      })
    }
    if (selectedCount < 1) {
      return res.status(400).json({
        error: "Minimum enrollment requirement not met. Students must enroll in at least 1 course.",
      })
    }

    const allCourses = await InstructorCourse.find({})

    for (const course of allCourses) {
      const isSelected = courseIds.includes(course.id)
      const isEnrolled = course.studentsEnrolled.includes(studentId)

      if (isSelected && !isEnrolled) {
        course.studentsEnrolled.push(studentId)
        await course.save()
        continue
      }

      if (action === "set" && !isSelected && isEnrolled) {
        course.studentsEnrolled = course.studentsEnrolled.filter((id: string) => id !== studentId)
        await course.save()

        await StudentLessonEnrollment.deleteMany({
          studentId,
          courseId: course.id,
        })
      }
    }

    res.status(200).json({ success: true })
  } catch (error) {
    console.error("Failed to update enrollments", error)
    res.status(500).json({ error: "Failed to update enrollments" })
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  switch (req.method) {
    case "GET":
      await handleGetEnrolledCourses(req, res)
      return
    case "POST":
      await handlePostEnrolledCourses(req, res)
      return
    default:
      res.status(405).json({ error: "Method not allowed" })
  }
}