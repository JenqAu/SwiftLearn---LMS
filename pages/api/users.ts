import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import User from "@/models/User"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "GET") {
    const { role } = req.query
    let query = {}
    if (role) query = { role }
    const users = await User.find(query)
    res.status(200).json(users)
  } else if (req.method === "POST") {
    const user = await User.create(req.body)
    res.status(201).json(user)
  } else {
    res.status(405).end()
  }
}