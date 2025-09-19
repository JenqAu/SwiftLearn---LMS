import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import InstructorCourse from "@/models/InstructorCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "GET") {
    const { instructor } = req.query
    let query = {}
    if (instructor) {
      query = { instructor }
    }
    const instructorCourses = await InstructorCourse.find(query)
    res.status(200).json(instructorCourses)
  } else if (req.method === "POST") {
    const instructorCourse = await InstructorCourse.create(req.body)
    res.status(201).json(instructorCourse)
  } else {
    res.status(405).end()
  }
}