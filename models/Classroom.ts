import mongoose from "mongoose"

const ClassroomSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // Unique classroom identifier
    name: { type: String, required: true }, // Classroom name
    type: { 
      type: String, 
      enum: ["online", "physical"], 
      required: true 
    }, // Type of classroom
    location: { 
      type: String, 
      required: function() { 
        // @ts-ignore - Mongoose validation context
        return this.type === "physical" 
      } 
    }, // Required for physical classrooms (e.g., "Level 1 Room 4")
    enrolledStudents: [{ type: String }], // Array of student IDs who enrolled
    allocatedLessons: [{ type: String }], // Array of lesson IDs allocated to this classroom (from multiple courses)
    supervisor: { 
      type: String, 
      required: true 
    }, // Classroom supervisor (editable by instructor)
    duration: { 
      type: Number, 
      enum: [2, 3, 4], 
      required: true 
    }, // Duration in weeks (2, 3, or 4 weeks only)
    startDate: { 
      type: Date, 
      required: true 
    }, // When the classroom session starts
    endDate: { 
      type: Date, 
      required: true 
    }, // When the classroom session ends
    status: { 
      type: String, 
      enum: ["active", "inactive", "completed"], 
      default: "inactive" 
    },
    maxCapacity: { 
      type: Number, 
      default: 30 
    }, // Maximum number of students
    description: { 
      type: String 
    }, // Optional description
  },
  { timestamps: true }
)

// Pre-save hook to calculate end date based on duration
ClassroomSchema.pre('save', function(next) {
  if (this.startDate && this.duration) {
    const startDate = new Date(this.startDate)
    const endDate = new Date(startDate)
    endDate.setDate(startDate.getDate() + (this.duration * 7)) // Add weeks in days
    this.endDate = endDate
  }
  next()
})

export default mongoose.models.Classroom || mongoose.model("Classroom", ClassroomSchema)