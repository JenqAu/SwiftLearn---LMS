import mongoose from "mongoose"

const CourseSchema = new mongoose.Schema({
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
})

export default mongoose.models.Course || mongoose.model("Course", CourseSchema)