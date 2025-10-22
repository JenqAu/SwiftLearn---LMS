import mongoose from "mongoose"

const ClassroomSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true }, // Unique classroom identifier
    name: { type: String, required: true }, // Classroom name
    type: { 
      type: String, 
      enum: ["Physical", "Online"], 
      required: true 
    }, // Type of classroom
    location: { 
      type: String, 
      required: function() { 
        // @ts-ignore - Mongoose validation context
        return this.type === "Physical" 
      } 
    }, // Required for physical classrooms (e.g., "Level 1 Room 4")
    link: {
      type: String,
      required: function() {
        // @ts-ignore - Mongoose validation context
        return this.type === "Online"
      }
    }, // Required for online classrooms (e.g., Google Meet link)
    enrolledStudents: [{ type: String }], // Array of student IDs who enrolled
    allocatedLessons: [{ type: String }], // Array of lesson IDs allocated to this classroom (from multiple courses)
    supervisor: { 
      type: String, 
      required: true 
    }, // Classroom supervisor (editable by instructor)
    capacity: {
      type: Number,
      default: function() {
        // @ts-ignore - Mongoose validation context
        return this.type === "Physical" ? 30 : 100
      }
    }, // Maximum number of students (30 for Physical, 100 for Online)
    description: { 
      type: String 
    }, // Optional description
  },
  { timestamps: true }
)

export default mongoose.models.Classroom || mongoose.model("Classroom", ClassroomSchema)