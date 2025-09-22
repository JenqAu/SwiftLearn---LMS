import mongoose from 'mongoose'
import Lesson from './models/Lesson.js'

async function checkLessons() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/swiftlearn')
    console.log('Connected to MongoDB')

    const allLessons = await Lesson.find({})
    console.log('Total lessons in database:', allLessons.length)

    if (allLessons.length > 0) {
      console.log('All lessons:')
      allLessons.forEach((lesson, index) => {
        console.log(`${index + 1}. ID: ${lesson.id}, Title: ${lesson.title}, Designer: ${lesson.designer}, CourseId: ${lesson.courseId}`)
      })
    } else {
      console.log('No lessons found in database')
    }

    await mongoose.disconnect()
  } catch (error) {
    console.error('Error:', error)
  }
}

checkLessons()