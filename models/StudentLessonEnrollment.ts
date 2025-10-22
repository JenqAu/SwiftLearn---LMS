import mongoose from "mongoose"

const StudentLessonEnrollmentSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  lessonId: { type: String, required: true }, // Use string for lesson id
  courseId: { type: String, required: true },
  classroomId: { type: String }, // Classroom where the lesson timeslot is scheduled
  startTime: { type: Date }, // Start time of the enrolled timeslot
  endTime: { type: Date }, // End time of the enrolled timeslot
  enrolledAt: { type: Date, default: Date.now },
  progress: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ["enrolled", "completed", "dropped"],
    default: "enrolled"
  },
}, { timestamps: true })

// Ensure a student can only enroll in one timeslot per lesson
StudentLessonEnrollmentSchema.index({ studentId: 1, lessonId: 1 }, { unique: true })

export default mongoose.models.StudentLessonEnrollment || mongoose.model("StudentLessonEnrollment", StudentLessonEnrollmentSchema)