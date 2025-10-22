import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import LessonClassroom from "@/models/LessonClassroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "POST") {
    try {
      const { studentId, lessonId, courseId, classroomId, startTime } = req.body

      if (!studentId || !lessonId || !courseId || !classroomId || !startTime) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      // Check if student is already enrolled in this lesson
      const existingEnrollment = await StudentLessonEnrollment.findOne({
        studentId,
        lessonId,
        courseId
      })

      if (existingEnrollment) {
        return res.status(400).json({ error: "Student is already enrolled in this lesson" })
      }

      // Find the lesson classroom record
      const lessonClassroom = await LessonClassroom.findOne({
        lessonId,
        classroomId,
        startTime: new Date(startTime)
      })

      if (!lessonClassroom) {
        return res.status(404).json({ error: "Lesson timeslot not found" })
      }

      // Check if the timeslot is full
      const currentEnrollments = await StudentLessonEnrollment.countDocuments({
        lessonId,
        classroomId,
        startTime: new Date(startTime)
      })

      // Get classroom capacity (default to 30 for physical, 100 for online)
      const Classroom = (await import("@/models/Classroom")).default
      const classroom = await Classroom.findOne({ id: classroomId })
      const capacity = classroom?.capacity || (classroom?.type === "Online" ? 100 : 30)

      if (currentEnrollments >= capacity) {
        return res.status(400).json({ error: "Timeslot is full" })
      }

      // Create the enrollment
      const enrollment = await StudentLessonEnrollment.create({
        studentId,
        lessonId,
        courseId,
        classroomId,
        startTime: new Date(startTime),
        endTime: lessonClassroom.endTime,
        enrolledAt: new Date(),
        progress: 0,
        status: "enrolled"
      })

      res.status(201).json({
        success: true,
        enrollment: {
          id: enrollment._id,
          studentId: enrollment.studentId,
          lessonId: enrollment.lessonId,
          courseId: enrollment.courseId,
          classroomId: enrollment.classroomId,
          startTime: enrollment.startTime,
          endTime: enrollment.endTime,
          progress: enrollment.progress,
          status: enrollment.status
        }
      })
    } catch (error) {
      console.error('Failed to enroll in timeslot:', error)
      res.status(500).json({ error: "Failed to enroll in timeslot" })
    }
  } else {
    res.setHeader('Allow', ['POST'])
    res.status(405).json({ error: `Method ${req.method} not allowed` })
  }
}