import mongoose from "mongoose"

const InstructorCourseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // Unique course id
    title: { type: String, required: true }, // Course title
    director: { type: String, required: true }, // Course director
    status: { type: String, enum: ["active", "inactive"], default: "inactive" },
    publishStatus: { type: String, enum: ["draft", "published"], default: "draft" },
    studentsEnrolled: [{ type: String }], // Array of student IDs
    classrooms: [{ type: String }], // Array of classroom IDs
    lessons: [{ type: String }], // Array of lesson IDs
    totalCredit: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export default mongoose.models.InstructorCourse || mongoose.model("InstructorCourse", InstructorCourseSchema)