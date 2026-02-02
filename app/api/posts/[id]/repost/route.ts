// API route to repost a post

import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import User from '@/models/User'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.cookies.get('token')?.value

    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    // Verify token
    const decoded: any = jwt.verify(token, JWT_SECRET)

    await dbConnect()

    const { id: postId } = await params

    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return NextResponse.json(
        { error: 'Invalid post ID' },
        { status: 400 }
      )
    }

    const post = await Post.findById(postId)

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      )
    }

    const userId = new mongoose.Types.ObjectId(decoded.userId)

    // Check if user already reposted
    const hasReposted = post.reposts.some((id: any) => id.equals(userId))

    if (hasReposted) {
      // Remove repost
      post.reposts = post.reposts.filter((id: any) => !id.equals(userId))
    } else {
      // Add repost
      post.reposts.push(userId)
    }

    await post.save()

    // Gamification: Points for repost (Viral bonus)
    // Only if adding repost and not self-repost
    if (!hasReposted && post.author.toString() !== decoded.userId) {
      await User.findByIdAndUpdate(post.author, {
        $inc: { points: 5 } // +5 for being reposted
      })

      // Rank check
      const authorUser = await User.findById(post.author)
      if (authorUser) {
        let newRank = authorUser.rank
        if (authorUser.points >= 1000) newRank = 'Civic Champion'
        else if (authorUser.points >= 500) newRank = 'Community Leader'
        else if (authorUser.points >= 100) newRank = 'Activist'

        if (newRank !== authorUser.rank) {
          await User.findByIdAndUpdate(post.author, { rank: newRank })
        }
      }
    }

    return NextResponse.json(
      {
        message: hasReposted ? 'Repost removed' : 'Reposted successfully',
        reposted: !hasReposted,
        repostCount: post.reposts.length,
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('Repost error:', error)

    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
