import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import User from "@/models/User"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "POST") {
    const { email, firstName, lastName, title, password, role } = req.body

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(409).json({ error: "User already exists" })
    }

    const user = await User.create({
      email,
      firstName,
      lastName,
      title,
      password,
      role: role || "student",
    })

    // Don't return password
    const userObj = user.toObject()
    delete userObj.password
    userObj.id = userObj._id // <-- Add this line

    res.status(201).json(userObj)
  } else {
    res.status(405).end()
  }
}