import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import Lesson from "@/models/Lesson"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()


  if (req.method === "GET") {
    try {
      const { studentId } = req.query
      if (!studentId) {
        return res.status(400).json({ error: "Missing studentId" })
      }

      // Get courses where student is enrolled
      const enrolledCourses = await InstructorCourse.find({
        studentsEnrolled: studentId
      }).sort({ createdAt: -1 })
      
      res.status(200).json(enrolledCourses)
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch enrolled courses" })
    }
  } else if (req.method === "POST") {
    try {
      const { courseIds, studentId, action = "set" } = req.body
      if (!Array.isArray(courseIds) || !studentId) {
        return res.status(400).json({ error: "Missing courseIds or studentId" })
      }

      // Validate enrollment limits
      const selectedCount = courseIds.length
      if (selectedCount > 4) {
        return res.status(400).json({ 
          error: "Maximum enrollment limit exceeded. Students can enroll in a maximum of 4 courses." 
        })
      }
      if (selectedCount < 1) {
        return res.status(400).json({ 
          error: "Minimum enrollment requirement not met. Students must enroll in at least 1 course." 
        })
      }

      // Get all courses
      const allCourses = await InstructorCourse.find({})

      // For each course, add or remove studentId as needed
      for (const course of allCourses) {
        const isSelected = courseIds.includes(course.id)
        const isEnrolled = course.studentsEnrolled.includes(studentId);

        if (isSelected && !isEnrolled) {
          // Student is enrolling in this course
          course.studentsEnrolled.push(studentId);
          await course.save();
          // Do NOT auto-enroll in lessons
        } else if (action === "set" && !isSelected && isEnrolled) {
          // Student is unenrolling from this course
          course.studentsEnrolled = course.studentsEnrolled.filter((id: string) => id !== studentId);
          await course.save();
          // Remove all lesson enrollments for this course and student
          await StudentLessonEnrollment.deleteMany({
            studentId: studentId,
            courseId: course.id
          });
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