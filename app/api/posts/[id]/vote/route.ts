
import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import User from '@/models/User'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const token = request.cookies.get('token')?.value
        if (!token) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
        }

        const decoded: any = jwt.verify(token, JWT_SECRET)
        const userId = decoded.userId
        const { type } = await request.json() // 'upvote' or 'downvote'
        const { id } = await params

        if (!['upvote', 'downvote'].includes(type)) {
            return NextResponse.json({ error: 'Invalid vote type' }, { status: 400 })
        }

        await dbConnect()

        const post = await Post.findById(id)
        if (!post) {
            return NextResponse.json({ error: 'Post not found' }, { status: 404 })
        }

        const hasUpvoted = post.upvotes.includes(userId)
        const hasDownvoted = post.downvotes.includes(userId)

        let pointsDelta = 0

        if (type === 'upvote') {
            if (hasUpvoted) {
                // Remove upvote
                post.upvotes = post.upvotes.filter((uid: any) => uid.toString() !== userId)
                pointsDelta = -5
            } else {
                // Add upvote
                post.upvotes.push(userId)
                pointsDelta = 5
                // Remove downvote if exists
                if (hasDownvoted) {
                    post.downvotes = post.downvotes.filter((uid: any) => uid.toString() !== userId)
                    pointsDelta += 2 // Recover lost points from downvote
                }
            }
        } else if (type === 'downvote') {
            if (hasDownvoted) {
                // Remove downvote
                post.downvotes = post.downvotes.filter((uid: any) => uid.toString() !== userId)
                pointsDelta = 2
            } else {
                // Add downvote
                post.downvotes.push(userId)
                pointsDelta = -2
                // Remove upvote if exists
                if (hasUpvoted) {
                    post.upvotes = post.upvotes.filter((uid: any) => uid.toString() !== userId)
                    pointsDelta -= 5 // Lose gained points from upvote
                }
            }
        }

        await post.save()

        // Update author's points
        // Don't update self-voting points
        if (post.author.toString() !== userId) {
            const updatedUser = await User.findByIdAndUpdate(
                post.author,
                { $inc: { points: pointsDelta } },
                { new: true } // Return updated document
            )

            // Check for rank upgrade
            if (updatedUser) {
                let newRank = updatedUser.rank
                if (updatedUser.points >= 1000) newRank = 'Civic Champion'
                else if (updatedUser.points >= 500) newRank = 'Community Leader'
                else if (updatedUser.points >= 100) newRank = 'Activist'

                if (newRank !== updatedUser.rank) {
                    await User.findByIdAndUpdate(post.author, { rank: newRank })
                }
            }
        }

        return NextResponse.json({
            success: true,
            upvotes: post.upvotes.length,
            downvotes: post.downvotes.length,
            hasUpvoted: post.upvotes.includes(userId),
            hasDownvoted: post.downvotes.includes(userId)
        })

    } catch (error: any) {
        console.error('Vote error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
