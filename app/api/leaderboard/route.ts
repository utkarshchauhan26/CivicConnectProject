
import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import User from '@/models/User'
import Post from '@/models/Post'

// Dynamically compute rank from points (source of truth)
function computeRank(points: number): string {
  if (points >= 1000) return 'Civic Champion'
  if (points >= 500)  return 'Community Leader'
  if (points >= 100)  return 'Activist'
  return 'Citizen'
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect()

    const url   = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit') || '50')

    // 1. Fetch all users sorted by points
    const users = await User.find({})
      .select('name avatar points rank badges location')
      .sort({ points: -1 })
      .limit(limit)
      .lean()

    // 2. For each user, count their posts and total upvotes received
    //    Run all DB queries in parallel for performance
    const enriched = await Promise.all(
      users.map(async (user) => {
        const [postsCount, upvoteAgg] = await Promise.all([
          // Count number of posts this user has authored
          Post.countDocuments({ author: user._id }),

          // Sum up upvotes across all their posts
          Post.aggregate([
            { $match: { author: user._id } },
            { $project: { upvoteCount: { $size: { $ifNull: ['$upvotes', []] } } } },
            { $group: { _id: null, total: { $sum: '$upvoteCount' } } },
          ]),
        ])

        const upvotesReceived = upvoteAgg[0]?.total ?? 0
        const safePoints = Number(user.points) || 0
        const dynamicRank = computeRank(safePoints)

        // 4. If rank in DB is stale, update it silently in background
        if (dynamicRank !== user.rank) {
          User.findByIdAndUpdate(user._id, { rank: dynamicRank }).exec()
        }

        return {
          _id:             user._id,
          name:            user.name,
          avatar:          user.avatar || '',
          location:        user.location || '',
          points:          safePoints,
          rank:            dynamicRank,
          badges:          user.badges || [],
          postsCount:      postsCount || 0,
          upvotesReceived: upvotesReceived || 0,
        }
      })
    )

    // 5. Summary stats for the stats cards on the frontend
    const stats = {
      totalUsers:      enriched.length,
      championCount:   enriched.filter(u => u.rank === 'Civic Champion').length,
      totalPoints:     enriched.reduce((sum, u) => sum + u.points, 0),
      totalPosts:      enriched.reduce((sum, u) => sum + u.postsCount, 0),
      totalUpvotes:    enriched.reduce((sum, u) => sum + u.upvotesReceived, 0),
    }

    return NextResponse.json({ users: enriched, stats })

  } catch (error: any) {
    console.error('Leaderboard error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
