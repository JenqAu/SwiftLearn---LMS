import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import EnrolledCourse from "@/models/EnrolledCourse"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "GET") {
    const enrolledCourses = await EnrolledCourse.find({})
    res.status(200).json(enrolledCourses)
  } else if (req.method === "POST") {
    const enrolledCourse = await EnrolledCourse.create(req.body)
    res.status(201).json(enrolledCourse)
  } else {
    res.status(405).end()
  }
}