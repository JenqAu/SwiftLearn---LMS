import mongoose from "mongoose"

const EnrolledCourseSchema = new mongoose.Schema({
  studentId: { type: String, required: true }, // Add studentId field
  id: String,
  title: String,
  description: String,
  instructor: String,
  credits: Number,
  duration: String,
  students: Number,
  rating: Number,
  difficulty: String,
  category: String,
  progress: Number,
  nextDeadline: String,
  totalLessons: Number,
  completedLessons: Number,
})

export default mongoose.models.EnrolledCourse || mongoose.model("EnrolledCourse", EnrolledCourseSchema)