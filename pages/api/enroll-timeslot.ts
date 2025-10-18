import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import LessonClassroom from "@/models/LessonClassroom"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "POST") {
    try {
      const { studentId, lessonId, courseId, classroomId, startTime } = req.body

      if (!studentId || !lessonId || !courseId || !classroomId || !startTime) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      // Check if student is already enrolled in this lesson with a timeslot
      const existingEnrollment = await StudentLessonEnrollment.findOne({
        studentId,
        lessonId
      })

      if (existingEnrollment && existingEnrollment.classroomId) {
        return res.status(400).json({
          error: "Already enrolled in a timeslot for this lesson. Please unenroll first."
        })
      }

      // If no enrollment exists, create one first
      let enrollment = existingEnrollment
      if (!enrollment) {
        enrollment = await StudentLessonEnrollment.create({
          studentId,
          lessonId,
          courseId,
          progress: 0,
          enrolledAt: new Date()
        })
      }

      // Verify the timeslot exists
      const timeslot = await LessonClassroom.findOne({
        lessonId,
        classroomId,
        startTime: new Date(startTime)
      })

      if (!timeslot) {
        return res.status(404).json({ error: "Timeslot not found" })
      }

      // Get classroom details for capacity check
      const classroom = await Classroom.findOne({ id: classroomId })
      if (!classroom) {
        return res.status(404).json({ error: "Classroom not found" })
      }

      // Check current enrollment count for this timeslot
      const currentEnrollments = await StudentLessonEnrollment.countDocuments({
        lessonId,
        classroomId,
        startTime: new Date(startTime)
      })

      const capacity = classroom.capacity || (classroom.type === "Online" ? 100 : 30)

      if (currentEnrollments >= capacity) {
        return res.status(400).json({
          error: "This timeslot is full. Please select another timeslot."
        })
      }

      // Update the enrollment with timeslot details
      const updatedEnrollment = await StudentLessonEnrollment.findOneAndUpdate(
        { studentId, lessonId }, // Find by student and lesson
        {
          classroomId,
          startTime: timeslot.startTime,
          endTime: timeslot.endTime
        },
        { new: true }
      )

      if (!updatedEnrollment) {
        return res.status(404).json({ error: "Lesson enrollment not found" })
      }

      res.status(200).json({
        success: true,
        enrollment: updatedEnrollment,
        timeslot: {
          classroomName: classroom.name,
          classroomType: classroom.type,
          location: classroom.location,
          link: classroom.link,
          startTime: timeslot.startTime,
          endTime: timeslot.endTime,
          remainingCapacity: capacity - currentEnrollments - 1
        }
      })
    } catch (error) {
      console.error('Failed to enroll in timeslot:', error)
      res.status(500).json({ error: "Failed to enroll in timeslot" })
    }
  } else if (req.method === "DELETE") {
    try {
      const { studentId, lessonId } = req.body

      if (!studentId || !lessonId) {
        return res.status(400).json({ error: "Missing required fields" })
      }

      // Remove timeslot details from enrollment (keep enrolled in lesson, just remove timeslot)
      const updatedEnrollment = await StudentLessonEnrollment.findOneAndUpdate(
        { studentId, lessonId },
        {
          $unset: {
            classroomId: 1,
            startTime: 1,
            endTime: 1
          }
        },
        { new: true }
      )

      if (!updatedEnrollment) {
        return res.status(404).json({ error: "Enrollment not found" })
      }

      res.status(200).json({
        success: true,
        enrollment: updatedEnrollment
      })
    } catch (error) {
      console.error('Failed to unenroll from timeslot:', error)
      res.status(500).json({ error: "Failed to unenroll from timeslot" })
    }
  } else {
    res.setHeader('Allow', ['POST', 'DELETE'])
    res.status(405).json({ error: `Method ${req.method} not allowed` })
  }
}