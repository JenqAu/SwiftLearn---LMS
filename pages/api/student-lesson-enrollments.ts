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

<<<<<<< HEAD
      // Create new enrollments only for lessons not already enrolled
      const enrollments = []
      for (const lessonId of lessonIds) {
        const existing = await StudentLessonEnrollment.findOne({ studentId, lessonId, courseId })
        if (!existing) {
          const enrollment = await StudentLessonEnrollment.create({
=======
      // Remove existing enrollments for this course (optional)
      await StudentLessonEnrollment.deleteMany({ studentId, courseId })

      // Create new enrollments
      const enrollments = await Promise.all(
        lessonIds.map((lessonId: string) =>
          StudentLessonEnrollment.create({
>>>>>>> af66f05 (Sprint 2 - Created student-lesson-enrollments API for managing lesson enrollments)
            studentId,
            lessonId,
            courseId,
          })
<<<<<<< HEAD
          enrollments.push(enrollment)
        }
      }
=======
        )
      )
>>>>>>> af66f05 (Sprint 2 - Created student-lesson-enrollments API for managing lesson enrollments)

      res.status(201).json(enrollments)
    } catch (error) {
      res.status(500).json({ error: "Failed to enroll in lessons" })
    }
  }
<<<<<<< HEAD
  else if (req.method === "DELETE") {
    try {
      const { studentId, lessonId, courseId } = req.body
      if (!studentId || !lessonId || !courseId) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      const result = await StudentLessonEnrollment.findOneAndDelete({ studentId, lessonId, courseId })
      if (!result) {
        return res.status(404).json({ error: "Enrollment not found" })
      }

      res.status(200).json({ success: true })
    } catch (error) {
      res.status(500).json({ error: "Failed to unenroll from lesson" })
    }
=======
  else {
    res.status(405).json({ error: "Method not allowed" })
>>>>>>> af66f05 (Sprint 2 - Created student-lesson-enrollments API for managing lesson enrollments)
  }
}