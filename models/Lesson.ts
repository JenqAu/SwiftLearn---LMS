import mongoose from "mongoose"

const LessonSchema = new mongoose.Schema({
  id: { type: String, required: true }, // Unit identifier
  courseId: { type: String, required: false }, // Optional - can be unassigned
  title: { type: String, required: true },
  description: { type: String, required: true },
  objective: { type: String, required: true },
  readingList: [{ type: String }], // checklist
  estimatedEffortPerWeek: { type: Number, required: true },
  prerequisites: [{ type: String }],
  designer: { type: String, required: true }, // lesson designer
  status: { 
    type: String, 
    enum: ["draft", "published"], 
    default: "draft" 
  },
  assignmentList: [{ type: String }], // assignment IDs or objects
  credits: { 
    type: Number, 
    required: true, 
    min: 1, 
    max: 30 
  }, // Credits for the lesson (1-30)
  allocatedClassrooms: [{ type: String }], // Array of classroom IDs where this lesson is allocated
}, { timestamps: true })

export default mongoose.models.Lesson || mongoose.model("Lesson", LessonSchema)