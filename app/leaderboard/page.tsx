'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/layout/navbar'
import Sidebar from '@/components/layout/sidebar'
import MobileBottomNav from '@/components/layout/mobile-bottom-nav'
import { Trophy, Medal, TrendingUp, Users, Star, Flame, Shield, RefreshCw } from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────
interface LeaderboardUser {
  _id: string
  name: string
  avatar?: string
  location?: string
  points: number
  rank: string
  badges: string[]
  postsCount: number
  upvotesReceived: number
}

interface LeaderboardStats {
  totalUsers: number
  championCount: number
  totalPoints: number
  totalPosts: number
  totalUpvotes: number
}

// ─── Constants ───────────────────────────────────────────────────────────────
const TIER_CONFIG: Record<string, {
  icon: React.ReactNode
  label: string
  textColor: string
  bg: string
  border: string
  glow: string
  min: number
}> = {
  'Civic Champion': {
    icon: <Trophy size={14} />,
    label: 'Civic Champion',
    textColor: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-300 dark:border-amber-900',
    glow: 'shadow-amber-200 dark:shadow-none',
    min: 1000,
  },
  'Community Leader': {
    icon: <Star size={14} />,
    label: 'Community Leader',
    textColor: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    border: 'border-purple-300 dark:border-purple-900',
    glow: 'shadow-purple-100 dark:shadow-none',
    min: 500,
  },
  Activist: {
    icon: <Flame size={14} />,
    label: 'Activist',
    textColor: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    border: 'border-blue-300 dark:border-blue-900',
    glow: 'shadow-blue-100 dark:shadow-none',
    min: 100,
  },
  Citizen: {
    icon: <Shield size={14} />,
    label: 'Citizen',
    textColor: 'text-muted-foreground',
    bg: 'bg-secondary dark:bg-zinc-900',
    border: 'border-border',
    glow: 'shadow-none',
    min: 0,
  },
}

const AVATAR_COLORS = [
  'from-blue-500 to-indigo-600',
  'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-teal-500 to-emerald-600',
  'from-orange-500 to-amber-600',
  'from-cyan-500 to-sky-600',
  'from-lime-500 to-green-600',
  'from-fuchsia-500 to-pink-700',
]

function getAvatarColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

function getTier(points: number) {
  if (points >= 1000) return 'Civic Champion'
  if (points >= 500) return 'Community Leader'
  if (points >= 100) return 'Activist'
  return 'Citizen'
}

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4 border-b border-border animate-pulse">
      <div className="w-8 h-5 bg-muted rounded" />
      <div className="w-10 h-10 bg-muted rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-muted rounded w-32" />
        <div className="h-3 bg-muted/60 rounded w-24" />
      </div>
      <div className="w-20 h-6 bg-muted rounded-full" />
      <div className="w-14 h-5 bg-muted/60 rounded" />
    </div>
  )
}

// ─── Podium Card ─────────────────────────────────────────────────────────────
function PodiumCard({ user, position }: { user: LeaderboardUser; position: 1 | 2 | 3 }) {
  const router = useRouter()
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' }
  const heights = { 1: 'h-20', 2: 'h-14', 3: 'h-10' }
  const podiumBg = {
    1: 'from-amber-400/20 to-amber-600/5 border-amber-300/60',
    2: 'from-slate-400/20 to-slate-500/5 border-slate-300/60',
    3: 'from-orange-400/20 to-orange-600/5 border-orange-300/60',
  }
  const ringColor = {
    1: 'ring-amber-400',
    2: 'ring-slate-400',
    3: 'ring-orange-400',
  }
  const avatarColor = getAvatarColor(user.name)
  const initials = user.avatar || getInitials(user.name)
  const tier = getTier(user.points)
  const tierCfg = TIER_CONFIG[tier]

  return (
    <div
      className={`flex flex-col items-center cursor-pointer group ${position === 1 ? '-mt-4' : 'mt-2'}`}
      onClick={() => router.push(`/profile/${user._id}`)}
    >
      {/* Medal */}
      <div className="text-2xl mb-1">{medals[position]}</div>

      {/* Avatar */}
      <div className={`relative w-14 h-14 rounded-full bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold text-base ring-2 ${ringColor[position]} shadow-lg group-hover:scale-105 transition-transform`}>
        {initials}
        {position === 1 && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-sm">👑</div>
        )}
      </div>

      {/* Name */}
      <div className="mt-2 text-sm font-bold text-foreground text-center leading-tight max-w-[90px] truncate">
        {user.name.split(' ')[0]}
      </div>

      {/* Points */}
      <div className={`text-xs font-semibold mt-0.5 ${
        position === 1 ? 'text-amber-600' : position === 2 ? 'text-slate-500' : 'text-orange-600'
      }`}>
        {(user.points || 0).toLocaleString()} pts
      </div>

      {/* Tier */}
      <span className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${tierCfg.bg} ${tierCfg.border} ${tierCfg.textColor}`}>
        {tierCfg.icon}
        {tier.split(' ')[0]}
      </span>

      {/* Podium base */}
      <div className={`w-full ${heights[position]} mt-3 bg-gradient-to-b ${podiumBg[position]} border rounded-t-lg`} />
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function LeaderboardPage() {
  const router = useRouter()
  const [users, setUsers] = useState<LeaderboardUser[]>([])
  const [stats, setStats] = useState<LeaderboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchLeaderboard = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/leaderboard?limit=50')
      if (!res.ok) throw new Error('Failed to fetch leaderboard')
      const data = await res.json()
      setUsers(data.users || [])
      if (data.stats) setStats(data.stats)
    } catch (e: any) {
      setError(e.message || 'Something went wrong')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchLeaderboard()
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => { if (d.user) setCurrentUser(d.user) })
      .catch(() => {})
  }, [])

  const tiers = ['All', 'Civic Champion', 'Community Leader', 'Activist', 'Citizen']
  const filtered = filter === 'All' ? users : users.filter(u => getTier(u.points) === filter)

  // Use API-provided stats (already computed server-side) or fall back to client calculation
  const championCount = stats?.championCount ?? users.filter(u => getTier(u.points) === 'Civic Champion').length
  const totalPoints   = stats?.totalPoints   ?? users.reduce((sum, u) => sum + u.points, 0)
  const totalPosts    = stats?.totalPosts    ?? 0
  const totalUpvotes  = stats?.totalUpvotes  ?? 0
  const currentUserRank = currentUser
    ? users.findIndex(u => u._id === currentUser._id) + 1
    : null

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
          <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-6">

            {/* ── Page Header ────────────────────────────── */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Trophy size={22} className="text-amber-500" />
                  <h1 className="text-2xl font-extrabold text-foreground">Community Leaderboard</h1>
                </div>
                <button
                  onClick={() => fetchLeaderboard(true)}
                  disabled={refreshing}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-blue-600 transition font-medium bg-secondary hover:bg-muted px-3 py-1.5 rounded-full"
                >
                  <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>
              <p className="text-muted-foreground text-sm">
                Top citizens making a real difference. Earn points by reporting, engaging, and building a better community.
              </p>
            </div>

            {/* ── Stats Cards ────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { icon: <Users size={16} className="text-blue-500" />, label: 'Total Citizens', value: stats?.totalUsers ?? users.length },
                { icon: <Trophy size={16} className="text-amber-500" />, label: 'Civic Champions', value: championCount },
                { icon: <TrendingUp size={16} className="text-green-500" />, label: 'Issues Reported', value: totalPosts.toLocaleString() },
                { icon: <Medal size={16} className="text-purple-500" />, label: 'Your Rank', value: currentUserRank ? `#${currentUserRank}` : '—' },
              ].map(s => (
                <div key={s.label} className="bg-card border border-border rounded-xl p-3 shadow-sm">
                  <div className="flex items-center gap-1.5 mb-1">{s.icon}<span className="text-xs text-muted-foreground">{s.label}</span></div>
                  <div className="text-xl font-bold text-foreground">{s.value}</div>
                </div>
              ))}
            </div>

            {/* ── Rank Tier Info ─────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
              {Object.entries(TIER_CONFIG).map(([key, cfg]) => (
                <div key={key} className={`rounded-xl border p-3 text-center dark:bg-zinc-900/50 dark:border-zinc-800 ${cfg.bg} ${cfg.border}`}>
                  <div className={`flex items-center justify-center mb-1 ${cfg.textColor}`}>{cfg.icon}</div>
                  <div className={`font-bold text-xs ${cfg.textColor}`}>{key}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{cfg.min}+ pts</div>
                </div>
              ))}
            </div>

            {/* ── Your Position Banner ───────────────────── */}
            {currentUser && currentUserRank && (
              <div className="mb-5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getAvatarColor(currentUser.name)} flex items-center justify-center text-white font-bold text-sm`}>
                    {getInitials(currentUser.name)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">Your position</div>
                    <div className="text-xs text-muted-foreground">{currentUser.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-blue-600 dark:text-blue-400">#{currentUserRank}</div>
                  <div className="text-xs text-muted-foreground">{currentUser.points || 0} pts</div>
                </div>
              </div>
            )}

            {/* ── Podium (top 3) ─────────────────────────── */}
            {!loading && !error && users.length >= 3 && filter === 'All' && (
              <div className="bg-gradient-to-b from-secondary to-background dark:from-zinc-900 dark:to-background border border-border rounded-2xl px-4 pt-6 pb-0 mb-6 shadow-sm overflow-hidden">
                <p className="text-center text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">Top 3 Citizens</p>
                <div className="grid grid-cols-3 gap-3 items-end">
                  <PodiumCard user={users[1]} position={2} />
                  <PodiumCard user={users[0]} position={1} />
                  <PodiumCard user={users[2]} position={3} />
                </div>
              </div>
            )}

            {/* ── Filter Tabs ────────────────────────────── */}
            <div className="flex flex-wrap gap-2 mb-4">
              {tiers.map(t => {
                const cfg = TIER_CONFIG[t]
                return (
                  <button
                    key={t}
                    onClick={() => setFilter(t)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                      filter === t
                        ? 'bg-foreground text-background border-foreground shadow'
                        : 'bg-card text-muted-foreground border-border hover:border-muted-foreground'
                    }`}
                  >
                    {cfg ? cfg.icon : '🌐'} {t}
                  </button>
                )
              })}
            </div>

            {/* ── Leaderboard Table ──────────────────────── */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">

              {/* Table Header */}
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-border bg-secondary dark:bg-zinc-900/60">
                <div className="col-span-1 text-xs font-semibold text-muted-foreground uppercase text-center">#</div>
                <div className="col-span-4 text-xs font-semibold text-muted-foreground uppercase">Citizen</div>
                <div className="col-span-2 text-xs font-semibold text-muted-foreground uppercase text-center hidden sm:block">Tier</div>
                <div className="col-span-2 text-xs font-semibold text-muted-foreground uppercase text-center hidden sm:block">Posts</div>
                <div className="col-span-1 text-xs font-semibold text-muted-foreground uppercase text-center hidden md:block">👍</div>
                <div className="col-span-2 text-xs font-semibold text-muted-foreground uppercase text-right">Points</div>
              </div>

              {/* Loading State */}
              {loading && (
                <div>
                  {[...Array(8)].map((_, i) => <SkeletonRow key={i} />)}
                </div>
              )}

              {/* Error State */}
              {!loading && error && (
                <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                  <div className="text-4xl mb-3">😕</div>
                  <p className="text-foreground font-medium">Could not load leaderboard</p>
                  <p className="text-muted-foreground text-sm mt-1">{error}</p>
                  <button
                    onClick={() => fetchLeaderboard()}
                    className="mt-4 text-sm text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/60 px-4 py-2 rounded-full transition"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Empty State */}
              {!loading && !error && filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="text-4xl mb-3">🏁</div>
                  <p className="text-foreground font-medium">No users in this tier yet</p>
                  <p className="text-muted-foreground text-sm mt-1">Start reporting civic issues to earn points!</p>
                </div>
              )}

              {/* User Rows */}
              {!loading && !error && filtered.map((user, idx) => {
                const globalRank = users.indexOf(user) + 1
                const tier = getTier(user.points)
                const cfg = TIER_CONFIG[tier]
                const isCurrentUser = currentUser?._id === user._id
                const initials = user.avatar || getInitials(user.name)
                const avatarColor = getAvatarColor(user.name)

                return (
                  <div
                    key={user._id}
                    onClick={() => router.push(`/profile/${user._id}`)}
                    className={`grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-border items-center cursor-pointer transition-colors
                      ${isCurrentUser ? 'bg-blue-50/60 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/30' : 'hover:bg-secondary dark:hover:bg-zinc-900'}
                      ${globalRank <= 3 && filter === 'All' ? 'bg-amber-50/20 dark:bg-amber-950/10' : ''}
                    `}
                  >
                    {/* Rank Number */}
                    <div className="col-span-1 text-center">
                      {globalRank <= 3 && filter === 'All' ? (
                        <span className="text-xl leading-none">
                          {['🥇', '🥈', '🥉'][globalRank - 1]}
                        </span>
                      ) : (
                        <span className="text-sm font-bold text-muted-foreground">#{globalRank}</span>
                      )}
                    </div>

                    {/* User Info */}
                    <div className="col-span-4 flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm`}>
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold truncate ${isCurrentUser ? 'text-blue-600 dark:text-blue-400' : 'text-foreground'}`}>
                          {user.name}
                          {isCurrentUser && <span className="ml-1.5 text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full font-semibold">You</span>}
                        </div>
                        {user.location && (
                          <div className="text-xs text-muted-foreground truncate">📍 {user.location}</div>
                        )}
                        {user.badges && user.badges.length > 0 && (
                          <div className="flex gap-1 mt-0.5 flex-wrap">
                            {user.badges.slice(0, 2).map(b => (
                              <span key={b} className="text-[9px] bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded-full font-medium">
                                {b}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tier Badge */}
                    <div className="col-span-2 hidden sm:flex justify-center">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full border shadow-sm ${cfg.bg} ${cfg.border} ${cfg.textColor}`}>
                        {cfg.icon}
                        <span className="hidden sm:inline">{tier.split(' ')[0]}</span>
                      </span>
                    </div>

                    {/* Posts Count */}
                    <div className="col-span-2 hidden sm:flex justify-center items-center">
                      <span className="text-sm font-semibold text-foreground">
                        {user.postsCount ?? '—'}
                      </span>
                    </div>

                    {/* Upvotes Received */}
                    <div className="col-span-1 hidden md:flex justify-center items-center">
                      <span className="text-sm font-semibold text-foreground">
                        {user.upvotesReceived ?? '—'}
                      </span>
                    </div>

                    {/* Points */}
                    <div className="col-span-2 text-right">
                      <span className="font-bold text-foreground text-sm">{(user.points || 0).toLocaleString()}</span>
                      <span className="text-muted-foreground text-xs ml-0.5">pts</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Footer note */}
            <p className="text-center text-muted-foreground text-xs mt-5">
              🚀 Rankings update in real-time. Keep reporting civic issues to climb!
            </p>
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
