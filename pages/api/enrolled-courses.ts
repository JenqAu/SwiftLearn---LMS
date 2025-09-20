import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import EnrolledCourse from "@/models/EnrolledCourse"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  
  if (req.method === "GET") {
    try {
      const { studentId } = req.query
      const query = studentId ? { studentId } : {}
      const enrolledCourses = await EnrolledCourse.find(query)
      res.status(200).json(enrolledCourses)
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch enrolled courses" })
    }
  } 
  else if (req.method === "POST") {
    try {
      const { studentId, courseIds } = req.body

      if (!studentId || !Array.isArray(courseIds)) {
        return res.status(400).json({ error: "Missing studentId or courseIds" })
      }

      // Remove previous enrollments for this student (optional)
      await EnrolledCourse.deleteMany({ studentId })

      // Fetch course details from InstructorCourse collection
      const courses = await InstructorCourse.find({ id: { $in: courseIds } })

      // Create enrolled course documents
      const enrolledCourses = await Promise.all(
        courses.map(course => 
          EnrolledCourse.create({
            studentId,
            id: course.id,
            title: course.title,
            description: course.description,
            instructor: course.instructor,
            credits: course.credits,
            duration: course.duration,
            students: course.students,
            rating: course.rating || 4.5,
            difficulty: course.difficulty || "Beginner",
            category: course.category || "General",
            progress: Math.floor(Math.random() * 30) + 10, // Random progress 10-40%
            nextDeadline: getRandomDeadline(),
            totalLessons: Math.floor(Math.random() * 20) + 15, // Random 15-35 lessons
            completedLessons: 0,
          })
        )
      )

      // Calculate completed lessons based on progress
      enrolledCourses.forEach(async (course) => {
        const completedLessons = Math.floor((course.progress / 100) * course.totalLessons)
        await EnrolledCourse.findByIdAndUpdate(course._id, { completedLessons })
      })

      res.status(201).json(enrolledCourses)
    } catch (error) {
      console.error("Enrollment error:", error)
      res.status(500).json({ error: "Failed to enroll in courses" })
    }
  } 
  else {
    res.status(405).json({ error: "Method not allowed" })
  }
}

// Helper function to generate random deadlines
function getRandomDeadline(): string {
  const deadlines = [
    "Assignment 1 - Due in 2 days",
    "Quiz 1 - Due in 5 days", 
    "Project - Due in 1 week",
    "Assignment 2 - Due in 3 days",
    "Final Exam - Due in 2 weeks",
    "Lab Report - Due in 4 days",
  ]
  return deadlines[Math.floor(Math.random() * deadlines.length)]
}