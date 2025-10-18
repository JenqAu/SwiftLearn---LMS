import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "POST") {
    try {
      const { studentId, lessonId, courseId } = req.body
      if (!studentId || !lessonId || !courseId) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      // Find the enrollment and update status to completed
      const enrollment = await StudentLessonEnrollment.findOneAndUpdate(
        { studentId, lessonId, courseId },
        { status: "completed", progress: 100 },
        { new: true }
      )

      if (!enrollment) {
        return res.status(404).json({ error: "Enrollment not found" })
      }

      res.status(200).json({ success: true, enrollment })
    } catch (error) {
      res.status(500).json({ error: "Failed to mark lesson as completed" })
    }
  } else {
    res.status(405).json({ error: "Method not allowed" })
  }
}