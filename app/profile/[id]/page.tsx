'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { User, MapPin, Calendar, Users, UserPlus, Loader2 } from 'lucide-react'
import IssueCard from '@/components/feed/issue-card'
import Navbar from '@/components/layout/navbar'
import Sidebar from '@/components/layout/sidebar'
import MobileBottomNav from '@/components/layout/mobile-bottom-nav'

export default function ProfilePage() {
  const params = useParams()
  const userId = params?.id as string

  const [user, setUser] = useState<any>(null)
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'posts' | 'followers' | 'following'>('posts')

  useEffect(() => {
    if (userId) {
      fetchProfile()
    }
  }, [userId])

  const fetchProfile = async () => {
    try {
      setLoading(true)

      // Fetch user profile
      const userRes = await fetch(`/api/users/${userId}`)
      if (userRes.ok) {
        const userData = await userRes.json()
        setUser(userData.user)
        setIsFollowing(userData.isFollowing || false)
      }

      // Fetch user posts
      const postsRes = await fetch(`/api/posts?author=${userId}`)
      if (postsRes.ok) {
        const postsData = await postsRes.json()
        setPosts(postsData.posts || [])
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFollow = async () => {
    try {
      setFollowLoading(true)
      const response = await fetch(`/api/users/${userId}/follow`, {
        method: 'POST',
      })

      if (response.ok) {
        const data = await response.json()
        setIsFollowing(data.isFollowing)
        // Update follower count
        if (user) {
          setUser({
            ...user,
            followersCount: data.followersCount,
          })
        }
      }
    } catch (err) {
      console.error('Follow error:', err)
    } finally {
      setFollowLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">User not found</h2>
          <p className="text-gray-600">This user does not exist or has been removed.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Left Sidebar */}
      <div className="hidden md:flex w-60 border-r border-border flex-col bg-background flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar />

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto border-x border-border min-h-full pb-20 md:pb-0">
            {/* Profile Header */}
            <div className="bg-gradient-to-br from-blue-500 to-purple-600 h-48" />

            <div className="bg-card border-b border-border">
        <div className="px-6 pb-4">
          {/* Avatar */}
          <div className="flex items-end justify-between -mt-16 mb-4">
            <div className="w-32 h-32 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full border-4 border-background flex items-center justify-center text-white font-bold text-4xl">
              {user.avatar || user.name?.charAt(0).toUpperCase()}
            </div>

            {/* Follow button */}
            <button
              onClick={handleFollow}
              disabled={followLoading}
              className={`px-6 py-2 font-semibold rounded-full transition flex items-center gap-2 ${isFollowing
                ? 'bg-secondary text-secondary-foreground hover:bg-muted'
                : 'bg-blue-500 text-white hover:bg-blue-600'
                }`}
            >
              {followLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <UserPlus size={18} />
                  {isFollowing ? 'Following' : 'Follow'}
                </>
              )}
            </button>
          </div>

          {/* User Info */}
          <div className="mb-4">
            <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
            <p className="text-muted-foreground">@{user.name?.replace(/\s/g, '').toLowerCase()}</p>

            {user.email && (
              <p className="text-muted-foreground mt-2">{user.email}</p>
            )}
          </div>

          {/* Stats */}
          <div className="flex gap-6 text-sm mb-4">
            {user.location && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin size={16} />
                {user.location}
              </div>
            )}
            <div className="flex items-center gap-1 text-muted-foreground">
              <Calendar size={16} />
              Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
            </div>
          </div>

          {/* Gamification Stats */}
          <div className="flex gap-4 mb-2 bg-secondary dark:bg-zinc-900/50 p-3 rounded-xl border border-border">
            <div className="text-center px-4 border-r border-border">
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{user.points || 0}</div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Points</div>
            </div>
            <div className="text-center px-4 border-r border-border">
              <div className="text-xl font-bold text-purple-600 dark:text-purple-400">{user.rank || 'Citizen'}</div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Rank</div>
            </div>
            <div className="text-center px-4">
              <div className="text-xl font-bold text-green-600 dark:text-green-400">{user.badges?.length || 0}</div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Badges</div>
            </div>
          </div>

          {/* Follower/Following counts */}
          <div className="flex gap-6 mt-4">
            <button
              onClick={() => setActiveTab('following')}
              className="hover:underline"
            >
              <span className="font-bold text-foreground">{user.followingCount || 0}</span>
              <span className="text-muted-foreground ml-1">Following</span>
            </button>
            <button
              onClick={() => setActiveTab('followers')}
              className="hover:underline"
            >
              <span className="font-bold text-foreground">{user.followersCount || 0}</span>
              <span className="text-muted-foreground ml-1">Followers</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-t border-border">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 py-4 font-semibold transition ${activeTab === 'posts'
              ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
              : 'text-muted-foreground hover:bg-muted'
              }`}
          >
            Reported Issues
          </button>
          <button
            onClick={() => setActiveTab('followers')}
            className={`flex-1 py-4 font-semibold transition ${activeTab === 'followers'
              ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
              : 'text-muted-foreground hover:bg-muted'
              }`}
          >
            Followers
          </button>
          <button
            onClick={() => setActiveTab('following')}
            className={`flex-1 py-4 font-semibold transition ${activeTab === 'following'
              ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
              : 'text-muted-foreground hover:bg-muted'
              }`}
          >
            Following
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-background">
        {activeTab === 'posts' && (
          <div>
            {posts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No posts yet
              </div>
            ) : (
              posts.map((post: any) => (
                <IssueCard
                  key={post._id}
                  issue={{
                    id: post._id,
                    author: post.author.name,
                    authorId: post.author._id,
                    avatar: post.author.avatar || post.author.name.charAt(0).toUpperCase(),
                    timestamp: new Date(post.createdAt).toLocaleDateString(),
                    category: post.category,
                    categoryColor: 'bg-blue-100 text-blue-800',
                    categoryIcon: '📍',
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
                    isFollowing: post.isFollowing,
                    status: post.status,
                  }}
                />
              ))
            )}
          </div>
        )}

        {activeTab === 'followers' && (
          <div className="p-6 text-center text-muted-foreground">
            Followers list coming soon
          </div>
        )}
        {activeTab === 'following' && (
          <div className="p-6 text-center text-muted-foreground">
            Following list coming soon
          </div>
        )}
      </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden bg-background border-t border-border z-50">
        <MobileBottomNav />
      </div>
    </div>
  )
}
