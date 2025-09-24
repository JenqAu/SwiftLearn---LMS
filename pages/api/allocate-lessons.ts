import { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Lesson from "@/models/Lesson"
import Classroom from "@/models/Classroom"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    const { lessonIds, classroomId, action } = req.body

    if (!lessonIds || !classroomId || !action) {
      return res.status(400).json({ message: "Missing required fields" })
    }

    if (!Array.isArray(lessonIds)) {
      return res.status(400).json({ message: "lessonIds must be an array" })
    }

    if (!["allocate", "deallocate"].includes(action)) {
      return res.status(400).json({ message: "Action must be 'allocate' or 'deallocate'" })
    }

    // Check if classroom exists
    const classroom = await Classroom.findOne({ id: classroomId })
    if (!classroom) {
      return res.status(404).json({ message: "Classroom not found" })
    }

    // Update lessons
    if (action === "allocate") {
      // Add classroom to lessons' allocatedClassrooms array
      await Lesson.updateMany(
        { id: { $in: lessonIds } },
        { $addToSet: { allocatedClassrooms: classroomId } }
      )

      // Add lessons to classroom's allocatedLessons array
      await Classroom.updateOne(
        { id: classroomId },
        { $addToSet: { allocatedLessons: { $each: lessonIds } } }
      )
    } else {
      // Remove classroom from lessons' allocatedClassrooms array
      await Lesson.updateMany(
        { id: { $in: lessonIds } },
        { $pull: { allocatedClassrooms: classroomId } }
      )

      // Remove lessons from classroom's allocatedLessons array
      await Classroom.updateOne(
        { id: classroomId },
        { $pull: { allocatedLessons: { $in: lessonIds } } }
      )
    }

    res.status(200).json({ 
      message: `Lessons ${action}d successfully`,
      classroomId,
      lessonIds,
      action
    })
  } catch (error) {
    console.error("Error updating lesson allocation:", error)
    res.status(500).json({ message: "Error updating lesson allocation" })
  }
}