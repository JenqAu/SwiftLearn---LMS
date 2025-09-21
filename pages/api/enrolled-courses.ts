import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "POST") {
    try {
      const { courseIds, studentId, action = "set" } = req.body
      if (!Array.isArray(courseIds) || !studentId) {
        return res.status(400).json({ error: "Missing courseIds or studentId" })
      }

      // Get all courses
      const allCourses = await InstructorCourse.find({})

      // For each course, add or remove studentId as needed
      for (const course of allCourses) {
        const isSelected = courseIds.includes(course.id)
        const isEnrolled = course.studentsEnrolled.includes(studentId)

        if (isSelected && !isEnrolled) {
          course.studentsEnrolled.push(studentId)
          await course.save()
        } else if (action === "set" && !isSelected && isEnrolled) {
          course.studentsEnrolled = course.studentsEnrolled.filter((id: string) => id !== studentId)
          await course.save()
        }
      }

      res.status(200).json({ success: true })
    } catch (error) {
      res.status(500).json({ error: "Failed to update enrollments" })
    }
  } else {
    res.status(405).json({ error: "Method not allowed" })
  }
}