import { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Classroom from "@/models/Classroom"
import LessonClassroom from "@/models/LessonClassroom"
import { randomUUID } from "crypto"

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  switch (req.method) {
    case "GET":
      try {
        // Since we removed courseId from classrooms, just return all classrooms
        // In production, you'd want to add instructor filtering here
        const classrooms = await Classroom.find({}).sort({ createdAt: -1 })
        
        // Populate allocatedLessons from the join table
        const populatedClassrooms = await Promise.all(
          classrooms.map(async (classroom) => {
            const allocations = await LessonClassroom.find({ classroomId: classroom.id })
            const allocatedLessonIds = allocations.map(allocation => allocation.lessonId)
            
            return {
              ...classroom.toObject(),
              allocatedLessons: allocatedLessonIds
            }
          })
        )
        
        res.status(200).json(populatedClassrooms)
      } catch (error) {
        console.error("Error fetching classrooms:", error)
        res.status(500).json({ message: "Error fetching classrooms" })
      }
      break

    case "POST":
      try {
        const {
          name,
          type,
          location,
          link,
          supervisor,
          capacity,
          description,
          allocatedLessons
        } = req.body

        // Validation
        if (!name || !type || !supervisor) {
          return res.status(400).json({ message: "Missing required fields" })
        }

        if (type === "Physical" && !location) {
          return res.status(400).json({ message: "Location is required for physical classrooms" })
        }

        if (type === "Online" && !link) {
          return res.status(400).json({ message: "Link is required for online classrooms" })
        }

        if (!["Physical", "Online"].includes(type)) {
          return res.status(400).json({ message: "Type must be 'Physical' or 'Online'" })
        }

        const classroom = new Classroom({
          id: randomUUID(),
          name,
          type,
          location: type === "Physical" ? location : undefined,
          link: type === "Online" ? link : undefined,
          supervisor,
          capacity: capacity || (type === "Physical" ? 30 : 100),
          description,
          enrolledStudents: [],
          allocatedLessons: allocatedLessons || [],
        })

        await classroom.save()
        res.status(201).json(classroom)
      } catch (error) {
        console.error("Error creating classroom:", error)
        res.status(500).json({ message: "Error creating classroom" })
      }
      break

    case "PUT":
      try {
        const { id } = req.query
        const updates = req.body

        if (!id) {
          return res.status(400).json({ message: "Classroom ID is required" })
        }

        // Validate location for physical classrooms
        if (updates.type === "Physical" && !updates.location) {
          return res.status(400).json({ message: "Location is required for physical classrooms" })
        }

        // Validate link for online classrooms
        if (updates.type === "Online" && !updates.link) {
          return res.status(400).json({ message: "Link is required for online classrooms" })
        }

        // Validate type
        if (updates.type && !["Physical", "Online"].includes(updates.type)) {
          return res.status(400).json({ message: "Type must be 'Physical' or 'Online'" })
        }

        const classroom = await Classroom.findOneAndUpdate(
          { id },
          updates,
          { new: true, runValidators: true }
        )

        if (!classroom) {
          return res.status(404).json({ message: "Classroom not found" })
        }

        res.status(200).json(classroom)
      } catch (error) {
        console.error("Error updating classroom:", error)
        res.status(500).json({ message: "Error updating classroom" })
      }
      break

    case "DELETE":
      try {
        const { id } = req.query

        if (!id) {
          return res.status(400).json({ message: "Classroom ID is required" })
        }

        // First, remove all lesson-classroom allocations for this classroom
        await LessonClassroom.deleteMany({ classroomId: id })

        // Then delete the classroom
        const classroom = await Classroom.findOneAndDelete({ id })

        if (!classroom) {
          return res.status(404).json({ message: "Classroom not found" })
        }

        res.status(200).json({ message: "Classroom deleted successfully" })
      } catch (error) {
        console.error("Error deleting classroom:", error)
        res.status(500).json({ message: "Error deleting classroom" })
      }
      break

    default:
      res.setHeader("Allow", ["GET", "POST", "PUT", "DELETE"])
      res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}