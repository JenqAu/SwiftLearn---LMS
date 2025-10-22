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
    
    // Transform users to include id field
    const transformedUsers = users.map(user => {
      const userObj = user.toObject()
      userObj.id = userObj._id.toString()
      delete userObj._id
      delete userObj.__v
      return userObj
    })
    
    res.status(200).json(transformedUsers)
  } else if (req.method === "POST") {
    const user = await User.create(req.body)
    res.status(201).json(user)
  } else {
    res.status(405).end()
  }
}