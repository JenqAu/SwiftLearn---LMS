import { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import LessonClassroom from "@/models/LessonClassroom"
import Lesson from "@/models/Lesson"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    const { lessonIds, classroomId, action, allocations } = req.body

    if (!classroomId || !action) {
      return res.status(400).json({ message: "Missing required fields: classroomId and action" })
    }

    if (!["allocate", "deallocate"].includes(action)) {
      return res.status(400).json({ message: "Action must be 'allocate' or 'deallocate'" })
    }

    // Check if classroom exists
    const classroom = await Classroom.findOne({ id: classroomId })
    if (!classroom) {
      return res.status(404).json({ message: "Classroom not found" })
    }

    if (action === "allocate") {
      // For allocation, we need allocations array with scheduling info
      if (!allocations || !Array.isArray(allocations)) {
        return res.status(400).json({ message: "allocations array is required for allocate action" })
      }

      const createdAllocations = []

      for (const allocation of allocations) {
        const { lessonId, startTime, endTime, duration } = allocation

        if (!lessonId || !startTime || !endTime) {
          return res.status(400).json({ message: "Each allocation must have lessonId, startTime, and endTime" })
        }

        // Check if lesson exists
        const lesson = await Lesson.findOne({ id: lessonId })
        if (!lesson) {
          return res.status(404).json({ message: `Lesson ${lessonId} not found` })
        }

        // Validate start time is before end time
        const start = new Date(startTime)
        const end = new Date(endTime)
        if (start >= end) {
          return res.status(400).json({ message: "Start time must be before end time" })
        }

        // Calculate duration if not provided
        const calculatedDuration = duration || Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60))

        try {
          const newAllocation = await LessonClassroom.create({
            lessonId,
            classroomId,
            startTime: start,
            endTime: end,
            duration: calculatedDuration,
          })
          createdAllocations.push(newAllocation)
        } catch (error: any) {
          if (error.code === 11000) {
            // Duplicate allocation, skip
            console.log(`Lesson ${lessonId} already allocated to classroom ${classroomId}`)
          } else {
            throw error
          }
        }
      }

      res.status(200).json({
        message: `Created ${createdAllocations.length} lesson-classroom allocations`,
        classroomId,
        allocations: createdAllocations
      })
    } else if (action === "deallocate") {
      // For deallocation, we need lessonIds array
      if (!lessonIds || !Array.isArray(lessonIds)) {
        return res.status(400).json({ message: "lessonIds array is required for deallocate action" })
      }

      // Remove allocations
      const deleteResult = await LessonClassroom.deleteMany({
        lessonId: { $in: lessonIds },
        classroomId: classroomId
      })

      res.status(200).json({
        message: `Removed ${deleteResult.deletedCount} lesson-classroom allocations`,
        classroomId,
        lessonIds,
        deletedCount: deleteResult.deletedCount
      })
    }
  } catch (error) {
    console.error("Error updating lesson allocation:", error)
    res.status(500).json({ message: "Error updating lesson allocation" })
  }
}