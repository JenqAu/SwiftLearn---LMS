import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import Lesson from "@/models/Lesson"
import Classroom from "@/models/Classroom"
import LessonClassroom from "@/models/LessonClassroom"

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

      // Get classroom details for enrollments with classroom assignments
      const enrollmentsWithClassroom = await Promise.all(
        enrollments.map(async (enrollment) => {
          if (enrollment.classroomId) {
            const classroom = await Classroom.findOne({ id: enrollment.classroomId })
            
            // Get lesson classroom details for duration and enrollment count
            const lessonClassroom = await LessonClassroom.findOne({
              lessonId: enrollment.lessonId,
              classroomId: enrollment.classroomId,
              startTime: enrollment.startTime
            })
            
            // Count total enrollments for this timeslot
            const totalEnrollments = await StudentLessonEnrollment.countDocuments({
              lessonId: enrollment.lessonId,
              classroomId: enrollment.classroomId,
              startTime: enrollment.startTime
            })
            
            const capacity = classroom?.capacity || (classroom?.type === "Online" ? 100 : 30)
            
            return {
              ...enrollment.toObject(),
              classroomDetails: classroom ? {
                name: classroom.name,
                type: classroom.type,
                location: classroom.location,
                link: classroom.link
              } : null,
              scheduleDetails: lessonClassroom ? {
                startDate: lessonClassroom.startTime,
                durationWeeks: lessonClassroom.durationWeeks || 2,
                enrolledCount: totalEnrollments,
                maxCapacity: capacity
              } : null
            }
          }
          return enrollment.toObject()
        })
      )

      res.status(200).json(enrollmentsWithClassroom)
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

      // Check prerequisites for each lesson
      const failedPrerequisites: string[] = []
      for (const lessonId of lessonIds) {
        const lesson = await Lesson.findOne({ id: lessonId })
        if (!lesson) {
          return res.status(404).json({ error: `Lesson ${lessonId} not found` })
        }

        // Check if all prerequisites are completed
        if (lesson.prerequisites && lesson.prerequisites.length > 0) {
          for (const prereqId of lesson.prerequisites) {
            const prereqEnrollment = await StudentLessonEnrollment.findOne({
              studentId,
              lessonId: prereqId,
              status: "completed"
            })
            if (!prereqEnrollment) {
              // Get the prerequisite lesson title for the error message
              const prereqLesson = await Lesson.findOne({ id: prereqId })
              failedPrerequisites.push(prereqLesson?.title || prereqId)
            }
          }
        }
      }

      // If there are failed prerequisites, return error
      if (failedPrerequisites.length > 0) {
        return res.status(400).json({
          error: `Prerequisites not completed: ${failedPrerequisites.join(", ")}`,
          failedPrerequisites
        })
      }

      // Create new enrollments only for lessons not already enrolled
      const enrollments = []
      for (const lessonId of lessonIds) {
        const existing = await StudentLessonEnrollment.findOne({ studentId, lessonId, courseId })
        if (!existing) {
          const enrollment = await StudentLessonEnrollment.create({
            studentId,
            lessonId,
            courseId,
          })
          enrollments.push(enrollment)
        }
      }

      res.status(201).json(enrollments)
    } catch (error) {
      res.status(500).json({ error: "Failed to enroll in lessons" })
    }
  }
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
  }
}