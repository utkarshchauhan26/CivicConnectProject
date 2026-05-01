import { NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Post from '@/models/Post'

export async function GET() {
  try {
    await dbConnect()

    // Fetch top 4 most upvoted posts
    const trendingPosts = await Post.aggregate([
      {
        $project: {
          title: 1,
          category: 1,
          upvoteCount: { $size: { $ifNull: ["$upvotes", []] } }
        }
      },
      { $sort: { upvoteCount: -1, _id: -1 } },
      { $limit: 4 }
    ])

    // Format for the UI
    const formattedTrending = trendingPosts.map((post, index) => ({
      id: post._id.toString(),
      title: post.title,
      category: post.category,
      upvotes: post.upvoteCount,
      // Create a visual progress bar percentage (e.g. max 100 based on the top post)
      progress: Math.min(100, Math.max(10, Math.floor((post.upvoteCount / (trendingPosts[0]?.upvoteCount || 1)) * 100)))
    }))

    return NextResponse.json({ trending: formattedTrending }, { status: 200 })
  } catch (error: any) {
    console.error('Fetch trending posts error:', error)
    return NextResponse.json({ error: 'Failed to fetch trending posts' }, { status: 500 })
  }
}
