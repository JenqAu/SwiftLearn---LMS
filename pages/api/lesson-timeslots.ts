import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import LessonClassroom from "@/models/LessonClassroom"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { studentId, lessonId } = req.query
      if (!studentId) {
        return res.status(400).json({ error: "Student ID is required" })
      }

      let lessonIds: string[] = []

      if (lessonId) {
        // If lessonId is provided, get timeslots for that specific lesson
        lessonIds = [lessonId as string]
      } else {
        // Otherwise, get lessons the student is enrolled in but hasn't selected a timeslot yet
        const enrollments = await StudentLessonEnrollment.find({
          studentId,
          classroomId: { $exists: false } // Only lessons without a selected timeslot
        })

        if (enrollments.length === 0) {
          return res.status(200).json([])
        }

        lessonIds = enrollments.map(e => e.lessonId)
      }

      // Get all available timeslots for these lessons
      const timeslots = await LessonClassroom.find({
        lessonId: { $in: lessonIds }
      }).sort({ startTime: 1 })

      if (timeslots.length === 0) {
        return res.status(200).json([])
      }

      // Get classroom details for each timeslot
      const classroomIds = [...new Set(timeslots.map(t => t.classroomId))]
      const classrooms = await Classroom.find({
        id: { $in: classroomIds }
      })

      // Create classroom lookup map
      const classroomMap = classrooms.reduce((acc: any, classroom: any) => {
        acc[classroom.id] = classroom
        return acc
      }, {})

      // Get current enrollments for each timeslot to calculate remaining capacity
      const timeslotIds = timeslots.map(t => ({
        lessonId: t.lessonId,
        classroomId: t.classroomId,
        startTime: t.startTime
      }))

      const currentEnrollments = await StudentLessonEnrollment.find({
        $or: timeslotIds.map(t => ({
          lessonId: t.lessonId,
          classroomId: t.classroomId,
          startTime: t.startTime
        }))
      })

      // Create enrollment count map
      const enrollmentCountMap: Record<string, number> = {}
      currentEnrollments.forEach(enrollment => {
        const key = `${enrollment.lessonId}-${enrollment.classroomId}-${enrollment.startTime.toISOString()}`
        enrollmentCountMap[key] = (enrollmentCountMap[key] || 0) + 1
      })

      // Combine timeslot data with classroom info and enrollment counts
      const enrichedTimeslots = timeslots.map(timeslot => {
        const classroom = classroomMap[timeslot.classroomId]
        const enrollmentKey = `${timeslot.lessonId}-${timeslot.classroomId}-${timeslot.startTime.toISOString()}`
        const currentEnrollments = enrollmentCountMap[enrollmentKey] || 0
        const capacity = classroom?.capacity || (classroom?.type === "Online" ? 100 : 30)
        const remainingCapacity = capacity - currentEnrollments

        return {
          id: `${timeslot.lessonId}-${timeslot.classroomId}-${timeslot.startTime.toISOString()}`,
          lessonId: timeslot.lessonId,
          classroomId: timeslot.classroomId,
          classroomName: classroom?.name || "Unknown Classroom",
          classroomType: classroom?.type || "Unknown",
          location: classroom?.location,
          link: classroom?.link,
          startTime: timeslot.startTime,
          endTime: timeslot.endTime,
          duration: timeslot.duration,
          durationWeeks: timeslot.durationWeeks || 2,
          capacity: capacity,
          currentEnrollments: currentEnrollments,
          remainingCapacity: Math.max(0, remainingCapacity),
          isFull: remainingCapacity <= 0
        }
      })

      res.status(200).json(enrichedTimeslots)
    } catch (error) {
      console.error('Failed to fetch lesson timeslots:', error)
      res.status(500).json({ error: "Failed to fetch lesson timeslots" })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).json({ error: `Method ${req.method} not allowed` })
  }
}