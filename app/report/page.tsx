
'use client'

import { useState, useEffect } from 'react'
import PostComposer from '@/components/feed/post-composer'
import IssueCard from '@/components/feed/issue-card'
import { AlertCircle, History } from 'lucide-react'

export default function ReportIssuePage() {
    const [userPosts, setUserPosts] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [user, setUser] = useState<any>(null)

    useEffect(() => {
        fetchUserAndPosts()
    }, [])

    const fetchUserAndPosts = async () => {
        try {
            setLoading(true)
            // Get current user
            const userRes = await fetch('/api/auth/me')
            if (userRes.ok) {
                const userData = await userRes.json()
                setUser(userData.user)

                if (userData.user?._id) {
                    // Fetch user's posts
                    const postsRes = await fetch(`/api/posts?author=${userData.user._id}`)
                    if (postsRes.ok) {
                        const postsData = await postsRes.json()
                        setUserPosts(postsData.posts || [])
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handlePostCreated = (newPost: any) => {
        // Add new post to start of list
        const formattedPost = {
            ...newPost,
            author: user, // Attach full author object
            upvoteCount: 0,
            downvoteCount: 0,
            commentCount: 0,
            repostCount: 0,
            views: 0
        }
        setUserPosts([formattedPost, ...userPosts])
    }

    return (
        <div className="max-w-3xl mx-auto p-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <AlertCircle className="text-red-500" />
                    Report an Issue
                </h1>
                <p className="text-gray-600">Highlight problems in your community and track their status.</p>
            </div>

            {/* Post Composer */}
            <div className="mb-10">
                <PostComposer onPostCreated={handlePostCreated} />
            </div>

            {/* Recent Reports */}
            <div>
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <History size={24} className="text-blue-500" />
                    Your Recent Reports
                </h2>

                {loading ? (
                    <div className="py-12 text-center text-gray-500">Loading your reports...</div>
                ) : userPosts.length === 0 ? (
                    <div className="bg-gray-50 rounded-xl p-8 text-center border border-gray-200">
                        <p className="text-gray-600 mb-2">You haven't reported any issues yet.</p>
                        <p className="text-sm text-gray-500">Use the form above to submit your first report.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {userPosts.map(post => (
                            <IssueCard
                                key={post._id}
                                issue={{
                                    id: post._id,
                                    author: post.author.name,
                                    authorId: post.author._id,
                                    avatar: post.author.avatar || post.author.name.charAt(0).toUpperCase(),
                                    timestamp: new Date(post.createdAt).toLocaleDateString(),
                                    category: post.category,
                                    categoryIcon: post.categoryIcon || '📌',
                                    categoryColor: 'bg-gray-100 text-gray-800', // Default color fallback
                                    title: post.title,
                                    description: post.description,
                                    upvotes: post.upvoteCount || 0,
                                    downvotes: post.downvoteCount || 0,
                                    comments: post.commentCount || 0,
                                    views: post.views || 0,
                                    reposts: post.repostCount || 0,
                                    image: post.image,
                                    location: post.location,
                                    userUpvoted: false,
                                    userDownvoted: false,
                                    isFollowing: false,
                                    status: post.status,
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
