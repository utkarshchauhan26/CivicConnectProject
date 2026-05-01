'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/layout/navbar'
import Sidebar from '@/components/layout/sidebar'
import { 
  Loader2, AlertCircle, CheckCircle2, LayoutDashboard, 
  Send, Filter, Inbox, Flag, Activity, Mail, X, Trash2
} from 'lucide-react'

interface Author {
  _id: string
  name: string
  email: string
}

interface Post {
  _id: string
  title: string
  description: string
  category: string
  confidence?: number
  aiModelUsed?: string
  department?: string
  status: string
  createdAt: string
  author?: Author
}

export default function AdminDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(true)
  const [forwardLoading, setForwardLoading] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null)
  
  // Tabs & Filters
  const [activeTab, setActiveTab] = useState<'routing' | 'reports' | 'activity'>('routing')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Sent'>('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')

  // Email Forward Modal State
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [emailDraft, setEmailDraft] = useState({
    to: '',
    subject: '',
    body: ''
  })

  const openForwardModal = (post: Post) => {
    setSelectedPost(post)
    const cleanCategoryName = post.category.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE0F}]/gu, '').trim() || 'General'
    const targetEmail = `${cleanCategoryName.toLowerCase().replace(/\s+/g, '.')}@gov.in`
    
    setEmailDraft({
      to: targetEmail,
      subject: `URGENT COMPLAINT: ${post.title}`,
      body: `Dear ${cleanCategoryName} Official,\n\nA new complaint has been filed by ${post.author?.name || 'a citizen'} (${post.author?.email || 'N/A'}) and routed to your department for immediate action.\n\nComplaint Details:\n${post.description}\n\nPlease review and assign a task force. Log in to the official portal to update the status.\n\n— CivicConnect Admin Router`
    })
  }

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const data = await res.json()
          if (data.user?.role === 'admin') {
            setUser(data.user)
            fetchPosts()
          } else {
            setAuthLoading(false)
          }
        } else {
          setAuthLoading(false)
        }
      } catch (error) {
        console.error('Auth error:', error)
        setAuthLoading(false)
      }
    }
    checkAuth()
  }, [])

  const fetchPosts = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/posts')
      if (res.ok) {
        const data = await res.json()
        const normalizedPosts = (data.posts || []).map((p: any) => {
          return {
            ...p,
            confidence: p.confidenceScore ? Math.round(p.confidenceScore * 100) : null,
            aiModelUsed: p.aiModelUsed || 'Standard',
            status: p.status === 'Sent' ? 'Sent' : 'Pending'
          }
        })
        setPosts(normalizedPosts)
      } else {
        setMessage({ type: 'error', text: 'Failed to fetch posts' })
      }
    } catch (error) {
      console.error('Fetch posts error:', error)
      setMessage({ type: 'error', text: 'An error occurred while fetching posts' })
    } finally {
      setLoading(false)
      setAuthLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return

    setDeleteLoading(id)
    setMessage(null)

    try {
      const res = await fetch(`/api/admin/delete/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setPosts(posts.filter(post => post._id !== id))
        setMessage({ type: 'success', text: 'Post deleted successfully!' })
        setTimeout(() => setMessage(null), 3000)
      } else {
        const data = await res.json()
        setMessage({ type: 'error', text: data.error || 'Failed to delete post' })
      }
    } catch (error) {
      console.error('Delete error:', error)
      setMessage({ type: 'error', text: 'An error occurred while deleting' })
    } finally {
      setDeleteLoading(null)
    }
  }

  const handleConfirmForward = async () => {
    if (!selectedPost) return
    
    setForwardLoading(selectedPost._id)
    setMessage(null)
    const id = selectedPost._id

    try {
      const res = await fetch(`/api/admin/forward/${id}`, { 
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailDraft.to,
          subject: emailDraft.subject,
          body: emailDraft.body
        })
      })
      if (res.ok) {
        const data = await res.json()
        const updatedPost = data.post
        
        // Optimistic UI update
        setPosts(currentPosts => 
          currentPosts.map(post => 
            post._id === id 
              ? { ...post, status: 'Sent', department: updatedPost.department } 
              : post
          )
        )
        
        setSelectedPost(null)
        setMessage({ type: 'success', text: `Email successfully sent to ${updatedPost.department}` })
        setTimeout(() => setMessage(null), 4000)
      } else {
        const data = await res.json()
        setMessage({ type: 'error', text: data.error || 'Failed to forward complaint' })
      }
    } catch (error) {
      console.error('Forward error:', error)
      setMessage({ type: 'error', text: 'An error occurred while forwarding' })
    } finally {
      setForwardLoading(null)
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
      </div>
    )
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-3xl font-bold text-foreground mb-2">Unauthorized Access</h1>
        <p className="text-muted-foreground mb-6">You must be an administrator to view this page.</p>
        <button 
          onClick={() => router.push('/')}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md transition"
        >
          Return to Home
        </button>
      </div>
    )
  }

  // Derived Filters
  const uniqueDepartments = Array.from(new Set(posts.map(p => p.department).filter(Boolean)))
  const filteredPosts = posts.filter(post => {
    const matchesStatus = statusFilter === 'All' || post.status === statusFilter
    const matchesDept = departmentFilter === 'All' || post.department === departmentFilter
    return matchesStatus && matchesDept
  })

  // --- MOCK DATA FOR NEW TABS (using Indian names and real posts) ---
  const indianNames = ['Aaryan', 'Rishab', 'Yash', 'Priya', 'Aditya', 'Neha', 'Kabir', 'Rohan']
  
  const reportedData = posts.slice(0, 5).map((post, i) => ({
    ...post,
    reporterName: indianNames[i % indianNames.length],
    reportCount: Math.floor(Math.random() * 15) + 3,
    reason: ['Inappropriate content', 'Spam', 'Misinformation', 'Duplicate'][Math.floor(Math.random() * 4)]
  })).sort((a, b) => b.reportCount - a.reportCount)

  const activityLogs = [
    { id: 1, action: 'Forwarded complaint to Water Board', user: 'admin@civicconnect.com', time: '10 mins ago' },
    { id: 2, action: 'Reported a pothole issue', user: 'aaryan.kumar@gmail.com', time: '25 mins ago' },
    { id: 3, action: 'Complaint resolved', user: 'official_roads@gov.in', time: '1 hour ago' },
    { id: 4, action: 'Flagged inappropriate content', user: 'rishab.sarma@yahoo.in', time: '2 hours ago' },
    { id: 5, action: 'User registered', user: 'yash.patel@gmail.com', time: '2 hours ago' },
    { id: 6, action: 'Deleted spam post', user: 'admin@civicconnect.com', time: '5 hours ago' },
  ]

  // Helper to extract clean name for emails
  const cleanCategoryName = selectedPost 
    ? selectedPost.category.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE0F}]/gu, '').trim()
    : 'General'
  const targetEmail = `${cleanCategoryName.toLowerCase().replace(/\s+/g, '.')}@gov.in`

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      <div className="hidden md:flex w-60 border-r border-border flex-col bg-background flex-shrink-0">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Navbar />

        <div className="flex-1 overflow-y-auto bg-muted/30">
          <div className="max-w-7xl mx-auto p-4 md:p-8 pb-24">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center gap-2">
                  <LayoutDashboard className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  Admin Dashboard
                </h1>
                <p className="text-muted-foreground mt-1">Review incoming complaints, manage routing, and moderate content.</p>
              </div>

              {/* Filters (only visible on Routing tab) */}
              {activeTab === 'routing' && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-card border border-border p-2 rounded-lg shadow-sm">
                    <Filter className="w-4 h-4 text-muted-foreground ml-2" />
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="bg-transparent border-none text-sm font-medium text-foreground focus:ring-0 outline-none cursor-pointer pr-2"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="Sent">Sent</option>
                    </select>
                  </div>
                  
                  {uniqueDepartments.length > 0 && (
                    <div className="flex items-center gap-2 bg-card border border-border p-2 rounded-lg shadow-sm">
                      <Filter className="w-4 h-4 text-muted-foreground ml-2" />
                      <select 
                        value={departmentFilter}
                        onChange={(e) => setDepartmentFilter(e.target.value)}
                        className="bg-transparent border-none text-sm font-medium text-foreground focus:ring-0 outline-none cursor-pointer pr-2"
                      >
                        <option value="All">All Departments</option>
                        {uniqueDepartments.map(dept => (
                          <option key={dept as string} value={dept as string}>{dept as string}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Alert Message */}
            {message && (
              <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
                message.type === 'success' 
                  ? 'bg-green-50/50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900' 
                  : 'bg-red-50/50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900'
              }`}>
                {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                <p className="font-medium text-sm">{message.text}</p>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex overflow-x-auto space-x-1 border-b border-border mb-6 no-scrollbar pb-px">
              {[
                { id: 'routing', label: 'Review & Forward', icon: Mail },
                { id: 'reports', label: 'Reported Content', icon: Flag },
                { id: 'activity', label: 'Activity Logs', icon: Activity },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Main Content Area */}
            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col min-h-[400px]">
              
              {loading ? (
                <div className="flex flex-col items-center justify-center p-20 flex-1">
                  <Loader2 className="w-10 h-10 animate-spin text-muted-foreground mb-4" />
                  <p className="text-muted-foreground font-medium">Loading data...</p>
                </div>
              ) : (
                <>
                  {/* --- TAB 1: REVIEW & FORWARD --- */}
                  {activeTab === 'routing' && (
                    filteredPosts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-20 text-center flex-1">
                        <Inbox className="w-16 h-16 text-muted-foreground/30 mb-4" />
                        <h3 className="text-xl font-semibold text-foreground mb-1">No complaints available</h3>
                        <p className="text-muted-foreground">Try adjusting your filters or wait for new complaints.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                          <thead className="bg-secondary/50 dark:bg-zinc-900 border-b border-border text-muted-foreground">
                            <tr>
                              <th className="px-6 py-4 font-semibold">Title</th>
                              <th className="px-6 py-4 font-semibold">Complainer</th>
                              <th className="px-6 py-4 font-semibold">Category</th>
                              <th className="px-6 py-4 font-semibold text-center">AI Engine</th>
                              <th className="px-6 py-4 font-semibold text-center">Confidence</th>
                              <th className="px-6 py-4 font-semibold">Department</th>
                              <th className="px-6 py-4 font-semibold text-center">Status</th>
                              <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {filteredPosts.map((post) => (
                              <tr key={post._id} className="hover:bg-muted/50 transition-colors group">
                                <td className="px-6 py-4 max-w-[200px] truncate font-medium text-foreground" title={post.title}>
                                  {post.title}
                                </td>
                                <td className="px-6 py-4 text-xs text-muted-foreground">
                                  {post.author ? (
                                    <div className="flex flex-col">
                                      <span className="font-semibold text-foreground">{post.author.name}</span>
                                      <span>{post.author.email}</span>
                                    </div>
                                  ) : 'Unknown User'}
                                </td>
                                <td className="px-6 py-4">
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold bg-secondary text-secondary-foreground border border-border">
                                    {post.category}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                    post.aiModelUsed?.includes('BERT') 
                                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 border border-blue-200 dark:border-blue-900' 
                                      : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                                  }`}>
                                    {post.aiModelUsed}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  {post.confidence !== null && post.confidence !== undefined ? (
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                                      post.confidence >= 80 ? 'text-green-600 dark:text-green-400' : 
                                      post.confidence >= 50 ? 'text-amber-600 dark:text-amber-400' : 
                                      'text-red-600 dark:text-red-400'
                                    }`}>
                                      {post.confidence}%
                                    </span>
                                  ) : <span className="text-muted-foreground text-xs font-medium bg-muted px-2 py-0.5 rounded">N/A</span>}
                                </td>
                                <td className="px-6 py-4">
                                  <span className="font-medium text-blue-600 dark:text-blue-400 text-xs">
                                    {post.department || post.category.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE0F}]/gu, '').trim()}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                                    post.status === 'Sent' 
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-900/50' 
                                      : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900/50'
                                  }`}>
                                    {post.status}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                  {post.status === 'Pending' ? (
                                    <button
                                      onClick={() => openForwardModal(post)}
                                      disabled={forwardLoading === post._id}
                                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
                                    >
                                      {forwardLoading === post._id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Send className="w-3.5 h-3.5" />
                                      )}
                                      <span>Forward</span>
                                    </button>
                                  ) : (
                                    <button
                                      disabled
                                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-500 border border-green-200 dark:border-green-900/50 opacity-70 cursor-not-allowed"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>Email Sent</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}

                  {/* --- TAB 2: REPORTED CONTENT --- */}
                  {activeTab === 'reports' && (
                    reportedData.length === 0 ? (
                      <div className="flex flex-col items-center justify-center p-20 text-center flex-1">
                        <Flag className="w-12 h-12 text-green-500/50 mb-4" />
                        <h3 className="text-xl font-semibold text-foreground mb-1">All clear!</h3>
                        <p className="text-muted-foreground">No content has been reported by the community.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                          <thead className="bg-secondary/50 dark:bg-zinc-900 border-b border-border text-muted-foreground">
                            <tr>
                              <th className="px-6 py-4 font-semibold">Post Title</th>
                              <th className="px-6 py-4 font-semibold">Author</th>
                              <th className="px-6 py-4 font-semibold text-center">Reports</th>
                              <th className="px-6 py-4 font-semibold">Primary Reason</th>
                              <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {reportedData.map((report, idx) => (
                              <tr key={idx} className="hover:bg-muted/50 transition-colors group">
                                <td className="px-6 py-4 max-w-xs truncate text-foreground font-medium">{report.title}</td>
                                <td className="px-6 py-4 text-xs text-muted-foreground font-semibold">{report.reporterName}</td>
                                <td className="px-6 py-4 text-center">
                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 font-bold text-xs">
                                    {report.reportCount}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-muted-foreground">{report.reason}</td>
                                <td className="px-6 py-4 text-right">
                                  <button
                                    onClick={() => handleDelete(report._id)}
                                    disabled={deleteLoading === report._id}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition disabled:opacity-50"
                                  >
                                    {deleteLoading === report._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                    <span>Delete Post</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}

                  {/* --- TAB 3: ACTIVITY LOGS --- */}
                  {activeTab === 'activity' && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-secondary/50 dark:bg-zinc-900 border-b border-border text-muted-foreground">
                          <tr>
                            <th className="px-6 py-4 font-semibold">Action</th>
                            <th className="px-6 py-4 font-semibold">User</th>
                            <th className="px-6 py-4 font-semibold text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {activityLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-muted/50 transition-colors">
                              <td className="px-6 py-4">
                                <span className="font-medium text-foreground flex items-center gap-2">
                                  <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                                  {log.action}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-muted-foreground font-medium">{log.user}</td>
                              <td className="px-6 py-4 text-right text-muted-foreground text-xs">{log.time}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- FORWARD EMAIL MODAL DEMONSTRATION --- */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-2xl rounded-xl shadow-2xl border border-border overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-500" />
                Forward Complaint via Email
              </h2>
              <button 
                onClick={() => setSelectedPost(null)}
                className="text-muted-foreground hover:text-foreground transition rounded-full p-1 hover:bg-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body (Email Draft) */}
            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-[80px_1fr] items-center gap-2">
                <span className="text-muted-foreground font-semibold text-right">From:</span>
                <div className="bg-muted px-3 py-1.5 rounded-md font-mono text-foreground">
                  admin@civicconnect.com <span className="text-muted-foreground text-xs ml-2">(Admin System)</span>
                </div>
              </div>
              <div className="grid grid-cols-[80px_1fr] items-center gap-2">
                <span className="text-muted-foreground font-semibold text-right">To:</span>
                <input
                  type="email"
                  value={emailDraft.to}
                  onChange={(e) => setEmailDraft({...emailDraft, to: e.target.value})}
                  className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-400 px-3 py-1.5 rounded-md font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-[80px_1fr] items-center gap-2">
                <span className="text-muted-foreground font-semibold text-right">Subject:</span>
                <input
                  type="text"
                  value={emailDraft.subject}
                  onChange={(e) => setEmailDraft({...emailDraft, subject: e.target.value})}
                  className="bg-muted border border-border px-3 py-1.5 rounded-md text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div className="mt-4">
                <textarea
                  value={emailDraft.body}
                  onChange={(e) => setEmailDraft({...emailDraft, body: e.target.value})}
                  rows={8}
                  className="w-full bg-background border border-border rounded-lg p-4 text-foreground text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-end gap-3">
              <button
                onClick={() => setSelectedPost(null)}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmForward}
                disabled={forwardLoading === selectedPost._id}
                className="px-6 py-2 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {forwardLoading === selectedPost._id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Confirm & Send Email
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
