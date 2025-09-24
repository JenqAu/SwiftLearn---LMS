import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Lesson from "@/models/Lesson"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { courseId, designer, ids, status } = req.query
      console.log("Lessons API called with query:", { courseId, designer, ids, status })
      let query: any = {}
      if (courseId === 'null') {
        // Special case: fetch unassigned lessons (courseId is null or undefined)
        query.courseId = { $in: [null, undefined] }
      } else if (courseId) {
        query.courseId = courseId
      }
      if (designer) query.designer = designer
      if (status) query.status = status
      if (ids) {
        const idsString = Array.isArray(ids) ? ids[0] : ids
        const idArray = idsString.split(',').map((id: string) => id.trim())
        query.id = { $in: idArray }
      }

      console.log("Final MongoDB query:", query)
      const lessons = await Lesson.find(query).sort({ createdAt: -1 })
      console.log(`Found ${lessons.length} lessons for query:`, query)
      if (lessons.length > 0) {
        console.log("Sample lessons:", lessons.slice(0, 3).map(l => ({ id: l.id, title: l.title, courseId: l.courseId, designer: l.designer })))
      }
      res.status(200).json(lessons)
    } catch (error) {
      console.error("Lessons API error:", error)
      res.status(500).json({ error: "Failed to fetch lessons" })
    }
  } 
  else if (req.method === "POST") {
    try {
      const {
        id,
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits, 
      } = req.body

      const lesson = await Lesson.create({
        id,
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits,
      })
      res.status(201).json(lesson)
    } catch (error) {
      res.status(500).json({ error: "Failed to create lesson" })
    }
  }
  else if (req.method === "DELETE") {
    try {
      const { id } = req.query
      if (!id) {
        return res.status(400).json({ error: "Lesson ID is required" })
      }

      // First, remove this lesson from all classrooms that have it allocated
      await Classroom.updateMany(
        { allocatedLessons: id },
        { $pull: { allocatedLessons: id } }
      )

      // Then delete the lesson
      const lesson = await Lesson.findOneAndDelete({ id })
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" })
      }

      res.status(200).json({ message: "Lesson deleted successfully" })
    } catch (error) {
      console.error("Error deleting lesson:", error)
      res.status(500).json({ error: "Failed to delete lesson" })
    }
  }
  else if (req.method === "PUT") {
    try {
      const { id } = req.query
      if (!id) {
        return res.status(400).json({ error: "Lesson ID is required" })
      }

      const {
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits,
      } = req.body

      const lesson = await Lesson.findOneAndUpdate(
        { id },
        {
          courseId,
          title,
          description,
          objective,
          readingList,
          estimatedEffortPerWeek,
          prerequisites,
          designer,
          status,
          assignmentList,
          credits,
        },
        { new: true }
      )

      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" })
      }

      res.status(200).json(lesson)
    } catch (error) {
      res.status(500).json({ error: "Failed to update lesson" })
    }
  }
}