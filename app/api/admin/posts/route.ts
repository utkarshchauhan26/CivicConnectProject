import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'

export async function GET() {
  try {
    await dbConnect()
    
    // Fetch all posts, sort by newest first, populate author
    const posts = await Post.find({})
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .lean()

    return NextResponse.json({ posts })
  } catch (error: any) {
    console.error('Error fetching admin posts:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
