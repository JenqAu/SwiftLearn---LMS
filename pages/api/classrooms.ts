import { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Classroom from "@/models/Classroom"
import Lesson from "@/models/Lesson"
import StudentLessonEnrollment from "@/models/StudentLessonEnrollment"
import { randomUUID } from "crypto"

// Function to calculate classroom status based on dates
function calculateClassroomStatus(startDate: Date, endDate: Date): "active" | "inactive" | "completed" {
  const now = new Date()
  
  // Set time to start of day for accurate comparison
  const start = new Date(startDate)
  const end = new Date(endDate)
  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)
  now.setHours(0, 0, 0, 0)
  
  if (now < start) {
    return "inactive" // Before start date
  } else if (now > end) {
    return "completed" // After end date
  } else {
    return "active" // Between start and end date
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectToDatabase()

  switch (req.method) {
    case "GET":
      try {
        // Since we removed courseId from classrooms, just return all classrooms
        // In production, you'd want to add instructor filtering here
        const classrooms = await Classroom.find({}).sort({ createdAt: -1 })
        
        // Get all existing lesson IDs for cleanup
        const existingLessons = await Lesson.find({}, { id: 1 })
        const existingLessonIds = new Set(existingLessons.map(lesson => lesson.id))
        
        // Clean up orphaned lesson references in classrooms
        for (const classroom of classrooms) {
          const originalAllocatedLessons = classroom.allocatedLessons || []
          const cleanedAllocatedLessons = originalAllocatedLessons.filter((lessonId: string) => 
            existingLessonIds.has(lessonId)
          )
          
          // If there were orphaned lessons, update the classroom
          if (cleanedAllocatedLessons.length !== originalAllocatedLessons.length) {
            await Classroom.findOneAndUpdate(
              { id: classroom.id },
              { allocatedLessons: cleanedAllocatedLessons }
            )
            classroom.allocatedLessons = cleanedAllocatedLessons
          }
        }
        
        // Update status for each classroom based on current date and calculate enrolled students
        const classroomsWithUpdatedStatus = await Promise.all(classrooms.map(async (classroom) => {
          const calculatedStatus = calculateClassroomStatus(
            new Date(classroom.startDate), 
            new Date(classroom.endDate)
          )
          
          // Update the classroom status in the database if it's different
          if (classroom.status !== calculatedStatus) {
            await Classroom.findOneAndUpdate(
              { id: classroom.id },
              { status: calculatedStatus },
              { new: true }
            )
          }
          
          // Calculate enrolled students count based on lesson enrollments
          let enrolledStudentsCount = 0
          if (classroom.allocatedLessons && classroom.allocatedLessons.length > 0) {
            // Get all student enrollments for lessons allocated to this classroom
            const enrollments = await StudentLessonEnrollment.find({
              lessonId: { $in: classroom.allocatedLessons }
            }).distinct('studentId')
            enrolledStudentsCount = enrollments.length
          }
          
          return {
            ...classroom.toObject(),
            status: calculatedStatus,
            enrolledStudentsCount
          }
        }))
        
        res.status(200).json(classroomsWithUpdatedStatus)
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
          supervisor,
          duration,
          startDate,
          endDate,
          maxCapacity,
          description,
          allocatedLessons
        } = req.body

        // Validation
        if (!name || !type || !supervisor || !duration || !startDate || !endDate || !allocatedLessons?.length) {
          return res.status(400).json({ message: "Missing required fields" })
        }

        if (type === "physical" && !location) {
          return res.status(400).json({ message: "Location is required for physical classrooms" })
        }

        if (![2, 3, 4].includes(duration)) {
          return res.status(400).json({ message: "Duration must be 2, 3, or 4 weeks" })
        }

        // Parse the provided dates
        const parsedStartDate = new Date(startDate)
        const parsedEndDate = new Date(endDate)

        // Calculate initial status based on dates
        const initialStatus = calculateClassroomStatus(parsedStartDate, parsedEndDate)

        const classroom = new Classroom({
          id: randomUUID(),
          name,
          type,
          location: type === "physical" ? location : undefined,
          supervisor,
          duration,
          startDate: parsedStartDate,
          endDate: parsedEndDate,
          maxCapacity: maxCapacity || 30,
          description,
          enrolledStudents: [],
          allocatedLessons: allocatedLessons || [],
          status: initialStatus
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

        // Validate duration if provided
        if (updates.duration && ![2, 3, 4].includes(updates.duration)) {
          return res.status(400).json({ message: "Duration must be 2, 3, or 4 weeks" })
        }

        // Validate location for physical classrooms
        if (updates.type === "physical" && !updates.location) {
          return res.status(400).json({ message: "Location is required for physical classrooms" })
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