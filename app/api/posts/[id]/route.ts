
import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'
import User from '@/models/User'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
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

        const post = await Post.findById(id)

        if (!post) {
            return NextResponse.json(
                { error: 'Post not found' },
                { status: 404 }
            )
        }

        // Check if user is author or admin (optional)
        if (post.author.toString() !== decoded.userId) {
            // Check if user is admin
            const user = await User.findById(decoded.userId)
            if (user?.role !== 'admin') {
                return NextResponse.json(
                    { error: 'Not authorized to delete this post' },
                    { status: 403 }
                )
            }
        }

        await Post.findByIdAndDelete(id)

        // Optional: Deduct points? Maybe not for deletion, or maybe yes to prevent gaming.
        // For now, let's keep it simple.

        return NextResponse.json(
            { message: 'Post deleted successfully' },
            { status: 200 }
        )
    } catch (error: any) {
        console.error('Delete post error:', error)
        return NextResponse.json(
            { error: error.message || 'Internal server error' },
            { status: 500 }
        )
    }
}
