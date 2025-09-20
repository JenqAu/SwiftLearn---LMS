import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    const raw = String(req.query.instructor || "")
    const instructor = raw.trim().toLowerCase()
    const query = instructor ? { instructor } : {}

    const foundCount = await InstructorCourse.countDocuments(query)
    const instructorCourses = await InstructorCourse.find(query).lean()
    return res.status(200).json(instructorCourses)
  }

  if (req.method === "POST") {
    const body = { ...(req.body || {}) }
    if (body.instructor) body.instructor = String(body.instructor).trim().toLowerCase()

    const created = await InstructorCourse.create(body)
  }

  if (req.method === "PUT") {
    const id = String(req.query.id || "")
    const raw = String(req.query.instructor || "")
    const instructor = raw.trim().toLowerCase()
    if (!id) return res.status(400).json({ error: "Missing course id" })

    const body = { ...(req.body || {}) }
    if (body.instructor) body.instructor = String(body.instructor).trim().toLowerCase()

    const updated = await InstructorCourse.findOneAndUpdate(
      { id, instructor },
      { $set: body },
      { new: true }
    ).lean()

    if (!updated) return res.status(404).json({ error: "Course not found or not owned by instructor" })
    return res.status(200).json(updated)
  }

  if (req.method === "DELETE") {
    const id = String(req.query.id || "")
    const raw = String(req.query.instructor || "")
    const instructor = raw.trim().toLowerCase()

    if (!id) return res.status(400).json({ error: "Missing course id" })

    // only delete when course id and instructor match (prevent deleting others' courses)
    const deleted = await InstructorCourse.findOneAndDelete({ id, instructor }).lean()
    if (!deleted) return res.status(404).json({ error: "Course not found or not owned by instructor" })
    return res.status(200).json({ success: true, deleted })
  }

  res.status(405).end()
}