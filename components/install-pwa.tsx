'use client'

import { useState, useEffect } from 'react'
import { Download } from 'lucide-react'

export default function InstallPWA() {
  const [installPrompt, setInstallPrompt] = useState<any>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e)
      setIsInstallable(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!installPrompt) {
      alert("The automatic install prompt isn't ready yet, or your browser blocked it. You can still install the app manually by clicking the 'Install' icon on the right side of your browser's URL address bar!")
      return
    }
    
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    
    if (outcome === 'accepted') {
      setIsInstallable(false)
    }
    
    setInstallPrompt(null)
  }

  if (isInstalled) {
    return null
  }

  return (
    <button
      onClick={handleInstallClick}
      className="flex items-center justify-center gap-2 w-full mt-2 bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 dark:text-blue-400 font-bold py-3 rounded-full text-sm transition-colors border border-blue-200 dark:border-blue-800"
    >
      <Download size={18} />
      <span>Install App</span>
    </button>
  )
}
