import mongoose from "mongoose"

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  firstName: String,
  lastName: String,
  title: String,
  role: { type: String, enum: ["student", "instructor", "admin"], required: true },
  password: String,
})

export default mongoose.models.User || mongoose.model("User", UserSchema)