import mongoose from "mongoose"

const StudentLessonEnrollmentSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  lessonId: { type: String, required: true }, // Use string for lesson id
  courseId: { type: String, required: true },
  enrolledAt: { type: Date, default: Date.now },
  progress: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ["enrolled", "completed", "dropped"], 
    default: "enrolled" 
  },
}, { timestamps: true })

export default mongoose.models.StudentLessonEnrollment || mongoose.model("StudentLessonEnrollment", StudentLessonEnrollmentSchema)