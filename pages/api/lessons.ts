import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Lesson from "@/models/Lesson"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { courseId, designer } = req.query
      let query: any = {}
      if (courseId) query.courseId = courseId
      if (designer) query.designer = designer

      const lessons = await Lesson.find(query).sort({ createdAt: -1 })
      res.status(200).json(lessons)
    } catch (error) {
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
  else {
    res.status(405).json({ error: "Method not allowed" })
  }
}