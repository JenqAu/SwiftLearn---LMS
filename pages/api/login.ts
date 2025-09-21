import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import User from "@/models/User"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()
  if (req.method === "POST") {
    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user) {
      return res.status(401).json({ error: "User not found" })
    }

    if (user.password !== password) {
      return res.status(401).json({ error: "Incorrect password" })
    }

    // Don't return password
    const userObj = user.toObject()
    delete userObj.password
<<<<<<< HEAD
    userObj.id = userObj._id 
=======
    userObj.id = userObj._id // <-- Add this line
>>>>>>> 25b5c831847bbcfa53f7ba83cffdc61a94966471

    res.status(200).json(userObj)
  } else {
    res.status(405).end()
  }
}