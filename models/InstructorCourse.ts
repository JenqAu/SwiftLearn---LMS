import mongoose, { Schema, Model } from "mongoose"

const InstructorCourseSchema = new Schema(
  {
    id: { type: String, required: true },
    title: String,
    description: String,
    instructor: String,
    credits: Number,
    duration: String,
    students: Number,
    rating: Number,
    difficulty: String,
    category: String,
    status: String,
    createdAt: String,
  },
  { collection: "courses", timestamps: true } // <- ensure this uses the actual collection
)

const InstructorCourse: Model<any> = mongoose.models.InstructorCourse || mongoose.model("InstructorCourse", InstructorCourseSchema)
export default InstructorCourse