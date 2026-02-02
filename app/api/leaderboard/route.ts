
import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import User from '@/models/User'

export async function GET(request: NextRequest) {
    try {
        await dbConnect()

        const url = new URL(request.url)
        const limit = parseInt(url.searchParams.get('limit') || '50')

        const users = await User.find({})
            .select('name avatar points rank badges location')
            .sort({ points: -1 })
            .limit(limit)

        return NextResponse.json({ users })
    } catch (error: any) {
        console.error('Leaderboard error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
