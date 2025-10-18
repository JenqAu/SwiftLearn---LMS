import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import LessonClassroom from "@/models/LessonClassroom"
import Lesson from "@/models/Lesson"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { lessonId, classroomId } = req.query

      let query: any = {}
      if (lessonId) query.lessonId = lessonId
      if (classroomId) query.classroomId = classroomId

      const allocations = await LessonClassroom.find(query).sort({ createdAt: -1 })

      // Populate lesson and classroom details
      const populatedAllocations = await Promise.all(
        allocations.map(async (allocation) => {
          const lesson = await Lesson.findOne({ id: allocation.lessonId })
          const classroom = await Classroom.findOne({ id: allocation.classroomId })

          return {
            ...allocation.toObject(),
            lesson: lesson ? {
              id: lesson.id,
              title: lesson.title,
              description: lesson.description,
              credits: lesson.credits,
              status: lesson.status
            } : null,
            classroom: classroom ? {
              id: classroom.id,
              name: classroom.name,
              type: classroom.type,
              location: classroom.location,
              link: classroom.link,
              capacity: classroom.capacity
            } : null
          }
        })
      )

      res.status(200).json(populatedAllocations)
    } catch (error) {
      console.error("Lesson-Classroom API error:", error)
      res.status(500).json({ error: "Failed to fetch lesson-classroom allocations" })
    }
  }
  else if (req.method === "POST") {
    try {
      const { lessonId, classroomId, startTime, endTime, duration } = req.body

      // Validate required fields
      if (!lessonId || !classroomId || !startTime || !endTime) {
        return res.status(400).json({ error: "lessonId, classroomId, startTime, and endTime are required" })
      }

      // Check if lesson exists
      const lesson = await Lesson.findOne({ id: lessonId })
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" })
      }

      // Check if classroom exists
      const classroom = await Classroom.findOne({ id: classroomId })
      if (!classroom) {
        return res.status(404).json({ error: "Classroom not found" })
      }

      // Validate start time is before end time
      const start = new Date(startTime)
      const end = new Date(endTime)
      if (start >= end) {
        return res.status(400).json({ error: "Start time must be before end time" })
      }

      // Calculate duration if not provided (in minutes)
      const calculatedDuration = duration || Math.round((end.getTime() - start.getTime()) / (1000 * 60))

      const allocation = await LessonClassroom.create({
        lessonId,
        classroomId,
        startTime: start,
        endTime: end,
        duration: calculatedDuration,
      })

      res.status(201).json(allocation)
    } catch (error: any) {
      console.error("Error creating lesson-classroom allocation:", error)
      if (error.code === 11000) {
        res.status(400).json({ error: "This lesson is already allocated to this classroom" })
      } else {
        res.status(500).json({ error: "Failed to create lesson-classroom allocation" })
      }
    }
  }
  else if (req.method === "PUT") {
    try {
      const { lessonId, classroomId, startTime: currentStartTime } = req.query
      const { startTime, endTime, duration } = req.body

      if (!lessonId || !classroomId || !currentStartTime) {
        return res.status(400).json({ error: "lessonId, classroomId, and current startTime are required" })
      }

      const startTimeStr = Array.isArray(currentStartTime) ? currentStartTime[0] : currentStartTime

      // Validate start time is before end time if both are provided
      let updateData: any = {}
      if (startTime && endTime) {
        const start = new Date(startTime)
        const end = new Date(endTime)
        if (start >= end) {
          return res.status(400).json({ error: "Start time must be before end time" })
        }
        updateData.startTime = start
        updateData.endTime = end
        updateData.duration = duration || Math.round((end.getTime() - start.getTime()) / (1000 * 60))
      } else if (startTime) {
        updateData.startTime = new Date(startTime)
      } else if (endTime) {
        updateData.endTime = new Date(endTime)
      }

      if (duration !== undefined) {
        updateData.duration = duration
      }

      const allocation = await LessonClassroom.findOneAndUpdate(
        { lessonId, classroomId, startTime: new Date(startTimeStr) },
        updateData,
        { new: true }
      )

      if (!allocation) {
        return res.status(404).json({ error: "Lesson-classroom allocation not found" })
      }

      res.status(200).json(allocation)
    } catch (error) {
      console.error("Error updating lesson-classroom allocation:", error)
      res.status(500).json({ error: "Failed to update lesson-classroom allocation" })
    }
  }
  else if (req.method === "DELETE") {
    try {
      const { lessonId, classroomId, startTime } = req.query

      if (!lessonId || !classroomId || !startTime) {
        return res.status(400).json({ error: "lessonId, classroomId, and startTime are required" })
      }

      const startTimeStr = Array.isArray(startTime) ? startTime[0] : startTime

      const allocation = await LessonClassroom.findOneAndDelete({ 
        lessonId, 
        classroomId, 
        startTime: new Date(startTimeStr) 
      })

      if (!allocation) {
        return res.status(404).json({ error: "Lesson-classroom allocation not found" })
      }

      res.status(200).json({ message: "Lesson-classroom allocation deleted successfully" })
    } catch (error) {
      console.error("Error deleting lesson-classroom allocation:", error)
      res.status(500).json({ error: "Failed to delete lesson-classroom allocation" })
    }
  }
  else {
    res.setHeader("Allow", ["GET", "POST", "PUT", "DELETE"])
    res.status(405).json({ error: `Method ${req.method} not allowed` })
  }
}