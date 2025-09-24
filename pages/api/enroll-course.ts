
import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "POST") {
    try {
      const { courseId, studentId, action } = req.body
      if (!courseId || !studentId || !action) {
        return res.status(400).json({ error: "Missing courseId, studentId, or action" })
      }

      if (!['enroll', 'unenroll'].includes(action)) {
        return res.status(400).json({ error: "Invalid action. Must be 'enroll' or 'unenroll'" })
      }

      const course = await InstructorCourse.findOne({ id: courseId })
      if (!course) {
        return res.status(404).json({ error: "Course not found" })
      }

      const isEnrolled = course.studentsEnrolled.includes(studentId)

      if (action === 'enroll' && !isEnrolled) {
        course.studentsEnrolled.push(studentId)
        await course.save()
        res.status(200).json({ success: true, message: "Enrolled successfully" })
      } else if (action === 'unenroll' && isEnrolled) {
        course.studentsEnrolled = course.studentsEnrolled.filter((id: string) => id !== studentId)
        await course.save()
        // Remove all lesson enrollments for this course and student
        await StudentLessonEnrollment.deleteMany({
          studentId: studentId,
          courseId: courseId
        })
        res.status(200).json({ success: true, message: "Unenrolled successfully and lesson enrollments removed" })
      } else {
        res.status(400).json({ error: "No change needed" })
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to update enrollment" })
    }
  } else {
    res.status(405).json({ error: "Method not allowed" })
  }
}