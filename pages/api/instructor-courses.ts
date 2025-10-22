import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { director, id } = req.query
      let query: any = {}
      if (director) query.director = director
      if (id) query.id = id
      const courses = await InstructorCourse.find(query).sort({ createdAt: -1 })
      // If searching by ID, return single course or the array
      if (id && courses.length === 1) {
        res.status(200).json(courses[0])
      } else {
        res.status(200).json(courses)
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch courses" })
    }
  } else if (req.method === "POST") {
    try {
      const {
        id,
        title,
        director,
        status,
        publishStatus,
        studentsEnrolled,
        classrooms,
        lessons,
        totalCredit,
      } = req.body

      const course = await InstructorCourse.create({
        id,
        title,
        director,
        status,
        publishStatus: publishStatus || "draft",
        studentsEnrolled: studentsEnrolled || [],
        classrooms: classrooms || [],
        lessons: lessons || [],
        totalCredit: totalCredit || 0,
      })
      res.status(201).json(course)
    } catch (error) {
      res.status(500).json({ error: "Failed to create course" })
    }
  } else if (req.method === "PUT") {
    try {
      const { id, ...updates } = req.body
      const updated = await InstructorCourse.findOneAndUpdate({ id }, updates, { new: true })
      if (!updated) return res.status(404).json({ error: "Course not found" })
      res.status(200).json(updated)
    } catch (error) {
      res.status(500).json({ error: "Failed to update course" })
    }
  } else if (req.method === "DELETE") {
    try {
      const { id } = req.body
      await InstructorCourse.findOneAndDelete({ id })
      res.status(204).end()
    } catch (error) {
      res.status(500).json({ error: "Failed to delete course" })
    }
  } else {
    res.status(405).end()
  }
}