import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Course from "@/models/Course"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "GET") {
    const courses = await Course.find({})
    res.status(200).json(courses)
  } else if (req.method === "POST") {
    const course = await Course.create(req.body)
    res.status(201).json(course)
  } else {
    res.status(405).end()
  }
}