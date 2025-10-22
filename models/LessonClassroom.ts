import mongoose from "mongoose"

const LessonClassroomSchema = new mongoose.Schema({
  lessonId: { type: String, required: true },
  classroomId: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  duration: { type: Number, required: true }, // Duration in minutes, auto-calculated
  durationWeeks: { type: Number, default: 2 }, // Duration in weeks (2, 3, or 4)
}, { timestamps: true })

// Compound index to ensure uniqueness of lesson-classroom-time pairs
LessonClassroomSchema.index({ lessonId: 1, classroomId: 1, startTime: 1 }, { unique: true })

// Pre-save hook to auto-calculate duration
LessonClassroomSchema.pre('save', function(next) {
  if (this.startTime && this.endTime) {
    const durationMs = this.endTime.getTime() - this.startTime.getTime()
    this.duration = Math.round(durationMs / (1000 * 60)) // Convert to minutes
  }
  next()
})

export default mongoose.models.LessonClassroom || mongoose.model("LessonClassroom", LessonClassroomSchema)