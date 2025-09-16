import mongoose from "mongoose"

const InstructorCourseSchema = new mongoose.Schema({
  id: String,
  title: String,
  description: String,
  credits: Number,
  students: Number,
  status: String,
  duration: String,
  createdAt: String,
})

export default mongoose.models.InstructorCourse || mongoose.model("InstructorCourse", InstructorCourseSchema)