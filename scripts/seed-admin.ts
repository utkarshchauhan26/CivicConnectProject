import mongoose from 'mongoose'
import User from '../models/User'
import dbConnect from '../lib/mongodb'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'

dotenv.config({ path: '.env.local' })

async function checkAndFixAdmin() {
  await dbConnect()

  const email = 'admin@civicconnect.com'
  const password = 'adminpassword'

  try {
    // Delete the existing admin to ensure a clean slate
    await User.deleteOne({ email })
    
    console.log('Creating fresh admin user...')
    const admin = new User({
      name: 'System Admin',
      email,
      password, // will be hashed by pre-save hook
      role: 'admin',
      verified: true,
    })
    
    await admin.save()
    console.log('Fresh admin user created successfully!')
    console.log(`Email: ${email}`)
    console.log(`Password: ${password}`)

    // Verify it saved correctly
    const saved = await User.findOne({ email }).select('+password')
    console.log('Role is:', saved?.role)
  } catch (error) {
    console.error('Error fixing admin:', error)
  } finally {
    mongoose.disconnect()
  }
}

checkAndFixAdmin()
