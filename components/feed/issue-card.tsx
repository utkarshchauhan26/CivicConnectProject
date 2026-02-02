// Individual issue/problem card in the feed
// Shows user info, issue details, upvote count, comments, and actions

'use client'

import { useState, useEffect, memo, useCallback } from 'react'
import { MessageCircle, Share2, MoreHorizontal, ArrowUp, ArrowDown, Eye, Repeat2, X, Send, MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Issue {
  id: number | string
  author: string
  authorRank?: string
  authorId?: string
  avatar: string
  timestamp: string
  category: string
  categoryColor: string
  categoryIcon: string
  title: string
  description: string
  upvotes: number
  comments: number
  views?: number
  reposts?: number
  image?: string | null
  location?: string
  userUpvoted: boolean
  userDownvoted?: boolean
  downvotes?: number
  isFollowing?: boolean
  status?: 'pending' | 'under-review' | 'in-progress' | 'resolved' | 'closed'
}

interface IssueCardProps {
  issue: Issue
}

function IssueCard({ issue }: IssueCardProps) {
  const router = useRouter()

  // Track vote status
  const [isUpvoted, setIsUpvoted] = useState(issue.userUpvoted)
  const [isDownvoted, setIsDownvoted] = useState(issue.userDownvoted || false)
  const [upvoteCount, setUpvoteCount] = useState(issue.upvotes)
  const [downvoteCount, setDownvoteCount] = useState(issue.downvotes || 0)

  const [loading, setLoading] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [comments, setComments] = useState<any[]>([])
  const [commentCount, setCommentCount] = useState(issue.comments)
  const [loadingComments, setLoadingComments] = useState(false)
  const [views, setViews] = useState(issue.views || 0)
  const [repostCount, setRepostCount] = useState(issue.reposts || 0)
  const [isFollowing, setIsFollowing] = useState(issue.isFollowing || false)
  const [followLoading, setFollowLoading] = useState(false)

  // Auto-increment view count when component mounts (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      setViews(prev => prev + 1)
      // TODO: Send view tracking to API in batch
    }, 1000)
    return () => clearTimeout(timer)
  }, [])

  // Handle follow/unfollow
  const handleFollow = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!issue.authorId) return

    try {
      setFollowLoading(true)
      const response = await fetch(`/api/users/${issue.authorId}/follow`, {
        method: 'POST',
      })

      if (response.ok) {
        const data = await response.json()
        setIsFollowing(data.isFollowing)
      }
    } catch (err) {
      console.error('Follow error:', err)
    } finally {
      setFollowLoading(false)
    }
  }, [issue.authorId])

  // Handle vote (upvote/downvote)
  const handleVote = useCallback(async (type: 'upvote' | 'downvote') => {
    try {
      setLoading(true)

      // Optimistic UI updates
      if (type === 'upvote') {
        if (isUpvoted) {
          // Remove upvote
          setIsUpvoted(false);
          setUpvoteCount(prev => prev - 1);
        } else {
          // Add upvote
          setIsUpvoted(true);
          setUpvoteCount(prev => prev + 1);
          if (isDownvoted) {
            setIsDownvoted(false);
            setDownvoteCount(prev => prev - 1);
          }
        }
      } else {
        if (isDownvoted) {
          // Remove downvote
          setIsDownvoted(false);
          setDownvoteCount(prev => prev - 1);
        } else {
          // Add downvote
          setIsDownvoted(true);
          setDownvoteCount(prev => prev + 1);
          if (isUpvoted) {
            setIsUpvoted(false);
            setUpvoteCount(prev => prev - 1);
          }
        }
      }

      const response = await fetch(`/api/posts/${issue.id}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type })
      })

      if (!response.ok) {
        throw new Error('Failed to vote')
      }

      const data = await response.json()
      // Sync with server source of truth
      setUpvoteCount(data.upvotes)
      setDownvoteCount(data.downvotes)
      setIsUpvoted(data.hasUpvoted)
      setIsDownvoted(data.hasDownvoted)

    } catch (err) {
      console.error('Error voting:', err)
      // Revert/Fetch Latest could go here
    } finally {
      setLoading(false)
    }
  }, [isUpvoted, isDownvoted, issue.id])

  // Fetch comments when dialog opens
  const handleOpenComments = useCallback(async () => {
    setShowComments(true)
    if (comments.length === 0) {
      try {
        setLoadingComments(true)
        const response = await fetch(`/api/posts/${issue.id}/comments`)
        if (response.ok) {
          const data = await response.json()
          setComments(data.comments)
        }
      } catch (err) {
        console.error('Error fetching comments:', err)
      } finally {
        setLoadingComments(false)
      }
    }
  }, [comments.length, issue.id])

  // Post a comment
  const handlePostComment = useCallback(async () => {
    if (!commentText.trim()) return

    try {
      const response = await fetch(`/api/posts/${issue.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText }),
      })

      if (response.ok) {
        const data = await response.json()
        setComments([data.comment, ...comments])
        setCommentCount(commentCount + 1)
        setCommentText('')
      }
    } catch (err) {
      console.error('Error posting comment:', err)
    }
  }, [commentText, issue.id, comments, commentCount])

  const handleRepost = useCallback(async () => {
    try {
      const response = await fetch(`/api/posts/${issue.id}/repost`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (response.ok) {
        const data = await response.json()
        setRepostCount(data.repostCount)
      }
    } catch (err) {
      console.error('Error reposting:', err)
    }
  }, [issue.id])

  // Handle delete
  const handleDelete = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to delete this post?')) return

    try {
      const response = await fetch(`/api/posts/${issue.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        // Refresh page or call parent to remove
        window.location.reload()
      } else {
        alert('Failed to delete post. You may not be authorized.')
      }
    } catch (err) {
      console.error('Error deleting post:', err)
    }
  }, [issue.id])

  const getStatusBadge = (status?: string) => {
    const statusConfig = {
      'pending': { badge: '🟡 Pending', color: 'bg-yellow-100 text-yellow-800' },
      'under-review': { badge: '🔵 Under Review', color: 'bg-blue-100 text-blue-800' },
      'in-progress': { badge: '🟠 In Progress', color: 'bg-orange-100 text-orange-800' },
      'resolved': { badge: '🟢 Resolved', color: 'bg-green-100 text-green-800' },
      'closed': { badge: '⚫ Closed', color: 'bg-gray-100 text-gray-800' },
    }
    return statusConfig[status as keyof typeof statusConfig]
  }

  const statusBadge = issue.status ? getStatusBadge(issue.status) : null

  return (
    <div className="p-4 hover:bg-gray-50 transition cursor-pointer border-b border-gray-200 last:border-b-0">
      {/* Header: User info and time */}
      <div className="flex gap-3">
        {/* User avatar */}
        <div
          className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 cursor-pointer hover:opacity-80 transition"
          onClick={(e) => {
            e.stopPropagation();
            if (issue.authorId) router.push(`/profile/${issue.authorId}`);
          }}
        >
          {issue.avatar}
        </div>

        {/* User info and content */}
        <div className="flex-1">
          {/* Author name, handle, and timestamp */}
          <div className="flex items-center gap-2">
            <span
              className="font-semibold text-gray-900 cursor-pointer hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                if (issue.authorId) router.push(`/profile/${issue.authorId}`);
              }}
            >
              {issue.author}
            </span>
            <span className="text-gray-600 text-sm">@{issue.author.replace(/\s/g, '').toLowerCase()}</span>

            {/* Author Rank Badge */}
            {issue.authorRank && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${issue.authorRank === 'Civic Champion' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                issue.authorRank === 'Community Leader' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                  issue.authorRank === 'Activist' ? 'bg-green-50 text-green-700 border-green-200' :
                    'bg-gray-50 text-gray-600 border-gray-200'
                }`}>
                {issue.authorRank}
              </span>
            )}

            {issue.authorId && (
              <button
                onClick={handleFollow}
                disabled={followLoading}
                className={`px-3 py-1 text-xs font-semibold rounded-full transition ${isFollowing
                  ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
                  }`}
              >
                {followLoading ? '...' : isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
            <span className="text-gray-500">·</span>
            <span className="text-gray-500 text-sm">{issue.timestamp}</span>

            {/* More options dropdown */}
            <div className="ml-auto relative group">
              <button className="text-gray-500 hover:text-blue-500 p-1 rounded-full hover:bg-blue-50">
                <MoreHorizontal size={16} />
              </button>

              {/* Simple Dropdown Content */}
              <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-lg shadow-lg border border-gray-100 py-1 hidden group-hover:block z-10">
                <button
                  onClick={handleDelete}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category and status badges */}
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 ${issue.categoryColor}`}>
              <span>{issue.categoryIcon}</span>
              {issue.category.replace(/^[^ ]+ /, '')}
            </span>
            {statusBadge && (
              <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${statusBadge.color}`}>
                {statusBadge.badge}
              </span>
            )}
          </div>

          {/* Issue title */}
          <h3 className="font-medium text-base mt-2 text-gray-900">{issue.title}</h3>

          {/* Location if available */}
          {issue.location && (
            <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
              <MapPin size={12} />
              <span>{issue.location}</span>
            </div>
          )}

          {/* Issue description */}
          <p className="text-gray-700 text-base mt-2 leading-normal">
            {issue.description}
          </p>

          {/* Image if available */}
          {issue.image && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-gray-200">
              <img
                src={issue.image || "/placeholder.svg"}
                alt={issue.title}
                className="w-full h-auto"
              />
            </div>
          )}

          <div className="mt-3 flex justify-between text-gray-500 max-w-md text-xs font-medium">
            {/* Views counter */}
            <button
              className="flex items-center gap-2 group text-gray-500 transition p-2 -ml-2 cursor-default"
            >
              <Eye size={16} />
              <span>{views}</span>
            </button>

            {/* Comment button */}
            <button
              onClick={handleOpenComments}
              className="flex items-center gap-2 group hover:text-blue-500 transition p-2"
            >
              <MessageCircle size={16} />
              <span>{commentCount || 0}</span>
            </button>

            {/* Vote Buttons (Reddit Style) */}
            <div className="flex items-center bg-gray-100 rounded-full px-2">
              <button
                onClick={() => handleVote('upvote')}
                disabled={loading}
                className={`p-1.5 rounded-full transition disabled:opacity-50 ${isUpvoted ? 'text-orange-600 bg-orange-100' : 'hover:text-orange-600 hover:bg-black/5'
                  }`}
              >
                <ArrowUp size={16} strokeWidth={2.5} />
              </button>

              <span className={`px-2 font-bold ${isUpvoted ? 'text-orange-600' : isDownvoted ? 'text-blue-600' : 'text-gray-700'
                }`}>
                {upvoteCount - downvoteCount}
              </span>

              <button
                onClick={() => handleVote('downvote')}
                disabled={loading}
                className={`p-1.5 rounded-full transition disabled:opacity-50 ${isDownvoted ? 'text-blue-600 bg-blue-100' : 'hover:text-blue-600 hover:bg-black/5'
                  }`}
              >
                <ArrowDown size={16} strokeWidth={2.5} />
              </button>
            </div>

            {/* Repost button */}
            <button
              onClick={handleRepost}
              className="flex items-center gap-2 group hover:text-blue-500 transition p-2"
            >
              <Repeat2 size={16} />
              <span>{repostCount}</span>
            </button>

            {/* Share button */}
            <button className="flex items-center gap-2 group hover:text-blue-500 transition p-2">
              <Share2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Comment Dialog */}
      {showComments && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-xl font-bold">Comments</h2>
              <button
                onClick={() => setShowComments(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X size={20} />
              </button>
            </div>

            {/* Post Preview */}
            <div className="p-4 border-b bg-gray-50">
              <div className="flex gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {issue.avatar}
                </div>
                <div className="flex-1">
                  <div className="font-bold">{issue.author}</div>
                  <p className="text-sm text-gray-600 mt-1">{issue.title}</p>
                </div>
              </div>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-4">
              {loadingComments ? (
                <div className="text-center py-8 text-gray-500">Loading comments...</div>
              ) : comments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No comments yet. Be the first!</div>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment._id} className="flex gap-3">
                      <div className="w-8 h-8 bg-gray-300 rounded-full flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{comment.author?.name}</span>
                          <span className="text-gray-500 text-xs">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm mt-1">{comment.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comment Input */}
            <div className="p-4 border-t">
              <div className="flex gap-3">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 border rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
                <button
                  onClick={handlePostComment}
                  disabled={!commentText.trim()}
                  className="px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(IssueCard)
