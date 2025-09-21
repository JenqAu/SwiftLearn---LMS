import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { studentId, courseId } = req.query
      if (!studentId) {
        return res.status(400).json({ error: "Student ID is required" })
      }
      let query: any = { studentId }
      if (courseId) query.courseId = courseId

      const enrollments = await StudentLessonEnrollment.find(query).sort({ enrolledAt: -1 })
      res.status(200).json(enrollments)
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch lesson enrollments" })
    }
  }
  else if (req.method === "POST") {
    try {
      const { studentId, lessonIds, courseId } = req.body
      if (!studentId || !Array.isArray(lessonIds) || !courseId) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      // Remove existing enrollments for this course (optional)
      await StudentLessonEnrollment.deleteMany({ studentId, courseId })

      // Create new enrollments
      const enrollments = await Promise.all(
        lessonIds.map((lessonId: string) =>
          StudentLessonEnrollment.create({
            studentId,
            lessonId,
            courseId,
          })
        )
      )

      res.status(201).json(enrollments)
    } catch (error) {
      res.status(500).json({ error: "Failed to enroll in lessons" })
    }
  }
  else {
    res.status(405).json({ error: "Method not allowed" })
  }
}