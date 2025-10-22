import type { NextApiRequest, NextApiResponse } from "next"
import { connectToDatabase } from "@/lib/mongodb"
import Lesson from "@/models/Lesson"
import LessonClassroom from "@/models/LessonClassroom"

// Function to check for circular prerequisites
async function hasCircularPrerequisites(lessonId: string, prerequisites: string[]): Promise<boolean> {
  if (!prerequisites.includes(lessonId)) {
    // Check if any prerequisite has this lesson as a prerequisite (would create a cycle)
    for (const prereqId of prerequisites) {
      const prereqLesson = await Lesson.findOne({ id: prereqId })
      if (prereqLesson && prereqLesson.prerequisites && prereqLesson.prerequisites.includes(lessonId)) {
        return true
      }
    }
  }
  return false
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log("Lessons API called with method:", req.method)
  try {
    await connectToDatabase()

    if (req.method === "GET") {
    try {
      const { courseId, designer, ids, status } = req.query
      console.log("Lessons API called with query:", { courseId, designer, ids, status })
      let query: any = {}
      if (courseId === 'null') {
        // Special case: fetch unassigned lessons (courseId is null or undefined)
        query.courseId = { $in: [null, undefined] }
      } else if (courseId) {
        query.courseId = courseId
      }
      if (designer) query.designer = designer
      if (status) query.status = status
      if (ids) {
        const idsString = Array.isArray(ids) ? ids[0] : ids
        const idArray = idsString.split(',').map((id: string) => id.trim())
        query.id = { $in: idArray }
      }

      console.log("Final MongoDB query:", query)
      const lessons = await Lesson.find(query).sort({ createdAt: -1 })
      console.log(`Found ${lessons.length} lessons for query:`, query)
      if (lessons.length > 0) {
        console.log("Sample lessons:", lessons.slice(0, 3).map(l => ({ id: l.id, title: l.title, courseId: l.courseId, designer: l.designer })))
      }
      res.status(200).json(lessons)
    } catch (error) {
      console.error("Lessons API error:", error)
      res.status(500).json({ error: "Failed to fetch lessons" })
    }
  } 
  else if (req.method === "POST") {
    try {
      const {
        id,
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits,
        classroomAllocations
      } = req.body

      // Check if lesson ID already exists
      const existingLesson = await Lesson.findOne({ id })
      if (existingLesson) {
        return res.status(400).json({ error: `Lesson with ID "${id}" already exists. Please choose a different unit identifier.` })
      }

      // Check for circular prerequisites
      if (prerequisites && prerequisites.length > 0) {
        const hasCircular = await hasCircularPrerequisites(id, prerequisites)
        if (hasCircular) {
          return res.status(400).json({ error: "Circular prerequisite detected. A lesson cannot have prerequisites that depend on it." })
        }
      }

      const lesson = await Lesson.create({
        id,
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits,
      })

      // Create classroom allocations if provided
      if (classroomAllocations && Array.isArray(classroomAllocations)) {
        for (const allocation of classroomAllocations) {
          const { classroomId, startDate, durationWeeks, startTime, endTime, duration } = allocation
          
          if (classroomId && startDate && startTime && endTime) {
            // Parse the start date
            const lessonStartDate = new Date(startDate)
            
            // Set the time
            const [startHour, startMinute] = startTime.split(':').map(Number)
            const [endHour, endMinute] = endTime.split(':').map(Number)
            
            const startDateTime = new Date(lessonStartDate)
            startDateTime.setHours(startHour, startMinute, 0, 0)
            
            const endDateTime = new Date(lessonStartDate)
            endDateTime.setHours(endHour, endMinute, 0, 0)

            // Check for overlapping allocations in the same classroom at the same time
            const overlappingAllocation = await LessonClassroom.findOne({
              classroomId,
              $or: [
                {
                  $and: [
                    { startTime: { $lt: endDateTime } },
                    { endTime: { $gt: startDateTime } }
                  ]
                }
              ]
            })

            if (overlappingAllocation) {
              return res.status(400).json({ 
                error: `Time slot conflict: Classroom is already allocated from ${overlappingAllocation.startTime.toLocaleTimeString()} to ${overlappingAllocation.endTime.toLocaleTimeString()} on ${new Date(startDate).toLocaleDateString()}.` 
              })
            }
            
            await LessonClassroom.create({
              lessonId: id,
              classroomId,
              startTime: startDateTime,
              endTime: endDateTime,
              duration: duration || Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60)),
              durationWeeks: durationWeeks || 2
            })
          }
        }
      }

      res.status(201).json(lesson)
    } catch (error) {
      res.status(500).json({ error: "Failed to create lesson" })
    }
  }
  else if (req.method === "DELETE") {
    try {
      const { id } = req.query
      if (!id) {
        return res.status(400).json({ error: "Lesson ID is required" })
      }

      // First, remove all lesson-classroom allocations for this lesson
      await LessonClassroom.deleteMany({ lessonId: id })

      // Then delete the lesson
      const lesson = await Lesson.findOneAndDelete({ id })
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" })
      }

      res.status(200).json({ message: "Lesson deleted successfully" })
    } catch (error) {
      console.error("Error deleting lesson:", error)
      res.status(500).json({ error: "Failed to delete lesson" })
    }
  }
  else if (req.method === "PUT") {
    const { id } = req.query
    console.log("PUT request for lesson ID:", id)
    console.log("Request body keys:", Object.keys(req.body))
    console.log("ID type:", typeof id)
    console.log("ID value:", JSON.stringify(id))
    
    if (!id) {
      return res.status(400).json({ error: "Lesson ID is required" })
    }

    const lessonId = String(id)
    console.log("Converted lesson ID:", lessonId)

    const {
      courseId,
      title,
      description,
      objective,
      readingList,
      estimatedEffortPerWeek,
      prerequisites,
      designer,
      status,
      assignmentList,
      credits,
      classroomAllocations
    } = req.body

    // Check for circular prerequisites
    if (prerequisites && prerequisites.length > 0) {
      const hasCircular = await hasCircularPrerequisites(lessonId, prerequisites)
      if (hasCircular) {
        return res.status(400).json({ error: "Circular prerequisite detected. A lesson cannot have prerequisites that depend on it." })
      }
    }

    console.log("About to update lesson with ID:", lessonId)
    console.log("Update data:", {
      courseId,
      title,
      description,
      objective,
      readingList,
      estimatedEffortPerWeek,
      prerequisites,
      designer,
      status,
      assignmentList,
      credits,
    })

    // First check if lesson exists
    const existingLesson = await Lesson.findOne({ id: lessonId })
    console.log("Lesson exists before update:", existingLesson ? "YES" : "NO")
    if (!existingLesson) {
      console.log("Lesson not found with ID:", lessonId)
      // Log all existing lesson IDs for debugging
      const allLessons = await Lesson.find({}, { id: 1, title: 1 }).limit(10)
      console.log("First 10 lessons in DB:", allLessons.map(l => ({ id: l.id, title: l.title })))
      return res.status(404).json({ error: `Lesson with ID "${lessonId}" not found` })
    }

    const lesson = await Lesson.findOneAndUpdate(
      { id: lessonId },
      {
        courseId,
        title,
        description,
        objective,
        readingList,
        estimatedEffortPerWeek,
        prerequisites,
        designer,
        status,
        assignmentList,
        credits,
      },
      { new: true, runValidators: true }
    )

    console.log("findOneAndUpdate result:", lesson ? "Found and updated" : "Not found")
    if (lesson) {
      console.log("Updated lesson:", { id: lesson.id, title: lesson.title, courseId: lesson.courseId })
      console.log("Lesson object type:", typeof lesson)
      console.log("Lesson is Mongoose doc:", lesson.constructor.name)
    }

    if (!lesson) {
      return res.status(404).json({ error: "Lesson not found" })
    }

    // Update classroom allocations if provided
    if (classroomAllocations !== undefined) {
      // Remove existing allocations for this lesson
      await LessonClassroom.deleteMany({ lessonId: lessonId })
      
      // Create new allocations if provided
      if (Array.isArray(classroomAllocations)) {
        for (const allocation of classroomAllocations) {
          const { classroomId, startDate, durationWeeks, startTime, endTime, duration } = allocation
          
          if (classroomId && startDate && startTime && endTime) {
            // Parse the start date
            const lessonStartDate = new Date(startDate)
            
            // Set the time
            const [startHour, startMinute] = startTime.split(':').map(Number)
            const [endHour, endMinute] = endTime.split(':').map(Number)
            
            const startDateTime = new Date(lessonStartDate)
            startDateTime.setHours(startHour, startMinute, 0, 0)
            
            const endDateTime = new Date(lessonStartDate)
            endDateTime.setHours(endHour, endMinute, 0, 0)

            // Check for overlapping allocations in the same classroom at the same time (excluding this lesson)
            const overlappingAllocation = await LessonClassroom.findOne({
              classroomId,
              lessonId: { $ne: lessonId }, // Exclude current lesson
              startTime: { $lt: endDateTime },
              endTime: { $gt: startDateTime }
            })

            if (overlappingAllocation) {
              return res.status(400).json({ 
                error: `Time slot conflict: Classroom is already allocated from ${overlappingAllocation.startTime.toLocaleTimeString()} to ${overlappingAllocation.endTime.toLocaleTimeString()} on ${new Date(startDate).toLocaleDateString()}.` 
              })
            }
            
            await LessonClassroom.create({
              lessonId: lessonId,
              classroomId,
              startTime: startDateTime,
              endTime: endDateTime,
              duration: duration || Math.round((endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60)),
              durationWeeks: durationWeeks || 2
            })
          }
        }
      }
    }

    // Convert to plain object to ensure proper serialization
    const lessonObject = lesson.toObject ? lesson.toObject() : lesson
    console.log("Lesson object has id:", !!lessonObject.id)
    console.log("Lesson object has title:", !!lessonObject.title)
    
    if (!lessonObject.id || !lessonObject.title) {
      console.error("Lesson object is missing required fields!")
      return res.status(500).json({ error: "Updated lesson is missing required fields" })
    }

    res.status(200).json(lessonObject)
  } else {
    res.status(405).json({ error: `Method ${req.method} not allowed` })
  }
} catch (error) {
  console.error("Lessons API error:", error)
  res.status(500).json({ error: "Internal server error" })
}
}