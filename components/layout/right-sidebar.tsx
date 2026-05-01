'use client'

import { useEffect, useState } from 'react'

export default function RightSidebar() {
  const [trendingIssues, setTrendingIssues] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const res = await fetch('/api/posts/trending')
        if (res.ok) {
          const data = await res.json()
          setTrendingIssues(data.trending || [])
        }
      } catch (err) {
        console.error("Failed to fetch trending:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchTrending()
  }, [])

  const suggestedSchemes = [
    { id: 1, name: 'Urban Development Grant', description: 'For local infrastructure projects' },
    { id: 2, name: 'Community Fund',          description: 'Support community initiatives' },
    { id: 3, name: 'Green Initiative',        description: 'Environmental conservation program' },
  ]

  const sectionClass = 'bg-secondary dark:bg-zinc-900/80 border border-border rounded-2xl p-4'
  const itemHover    = 'p-2 hover:bg-muted dark:hover:bg-zinc-800 cursor-pointer rounded-xl transition-colors'

  return (
    <div className="px-3 py-3 space-y-3 overflow-y-auto">
      {/* Trending */}
      <div className={sectionClass}>
        <h2 className="text-base font-bold mb-3 text-foreground">Trending</h2>
        <div className="space-y-1">
          {trendingIssues.map((trend) => (
            <div key={trend.id} className={itemHover}>
              <div className="text-xs text-muted-foreground mb-0.5">{trend.category}</div>
              <div className="font-bold text-sm text-foreground leading-tight">{trend.title}</div>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-xs text-muted-foreground">👆 {trend.upvotes}</span>
                <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${trend.progress}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Schemes */}
      <div className={sectionClass}>
        <h2 className="text-base font-bold mb-3 text-foreground">Schemes</h2>
        <div className="space-y-1">
          {suggestedSchemes.map((scheme) => (
            <div key={scheme.id} className={itemHover}>
              <div className="font-bold text-sm text-foreground">{scheme.name}</div>
              <div className="text-xs text-muted-foreground mb-1">{scheme.description}</div>
              <button className="text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-semibold transition-colors">
                Learn more →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Local news */}
      <div className={sectionClass}>
        <h2 className="text-base font-bold mb-3 text-foreground">Local News</h2>
        <div className="space-y-1">
          <div className={`${itemHover} border-l-4 border-blue-500 pl-3`}>
            <div className="font-bold text-sm text-foreground">Municipal Budget</div>
            <div className="text-xs text-muted-foreground">2 hours ago</div>
          </div>
          <div className={`${itemHover} border-l-4 border-green-500 pl-3`}>
            <div className="font-bold text-sm text-foreground">Parks Development</div>
            <div className="text-xs text-muted-foreground">4 hours ago</div>
          </div>
        </div>
      </div>
    </div>
  )
}
