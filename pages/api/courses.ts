import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    try {
      const { studentId, ids } = req.query
      let query: any = {}
      
      if (studentId) {
        query.studentsEnrolled = studentId
      }
      if (ids) {
        const idsString = Array.isArray(ids) ? ids[0] : ids
        const idArray = idsString.split(',').map((id: string) => id.trim())
        query.id = { $in: idArray }
      }
      const courses = await InstructorCourse.find(query).sort({ createdAt: -1 })
      res.status(200).json(courses)
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch courses" })
    }
  } else {
    res.status(405).json({ error: "Method not allowed" })
  }
}