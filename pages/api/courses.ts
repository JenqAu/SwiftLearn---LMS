import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method === "GET") {
    const courses = await InstructorCourse.find({}).lean()
    return res.status(200).json(courses)
  }

  if (req.method === "POST") {
    const body = { ...(req.body || {}) }
    if (body.instructor) body.instructor = String(body.instructor).trim().toLowerCase()
    const created = await InstructorCourse.create(body)
    return res.status(201).json(created)
  }

  res.status(405).end()
}