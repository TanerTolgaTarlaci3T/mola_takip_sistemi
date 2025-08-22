'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/theme-toggle'

interface User {
  id: string
  username: string
  isAdmin: boolean
}

interface WorkSession {
  userId: string
  entryTime: string | null
  exitTime: string | null
  date: string
  isLate: boolean
  extraWork: number // hours
  noPayment: boolean
}

interface DailyBreakData {
  userId: string
  date: string
  totalBreakUsed: number // minutes used
  breakSessions: Array<{
    startTime: string
    endTime: string | null
    duration: number
  }>
}

interface DailyReport {
  userId: string
  date: string
  entryTime: string | null
  exitTime: string | null
  isLate: boolean
  extraWork: number
  noPayment: boolean
  breakRuleViolation: boolean
  totalBreakUsed: number
  message: string
}

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [mounted, setMounted] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  // Work tracking
  const [todaySession, setTodaySession] = useState<WorkSession | null>(null)
  const [isOnBreak, setIsOnBreak] = useState(false)
  const [breakStartTime, setBreakStartTime] = useState<Date | null>(null)
  const [dailyBreakData, setDailyBreakData] = useState<DailyBreakData | null>(null)
  const [, forceUpdate] = useState(0)

  // Initialize default admins
  const initializeDefaultAdmins = () => {
    // No longer needed - admins are created in Supabase automatically
    console.log('Default admins handled by Supabase')
  }

  // Hydration fix
  useEffect(() => {
    setMounted(true)
    initializeDefaultAdmins()
  }, [])

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleBreakEnd = useCallback(() => {
    if (!breakStartTime || !dailyBreakData) return

    const now = new Date()
    // CRITICAL FIX: Use precise time calculation with seconds
    const breakDuration = (now.getTime() - breakStartTime.getTime()) / (1000 * 60) // minutes with decimals

    console.log('Mola sonlandırıldı. Süre:', breakDuration.toFixed(2), 'dakika')

    setIsOnBreak(false)
    setBreakStartTime(null)

    // Update break data
    const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
    const userDataIndex = breakData.findIndex((d: DailyBreakData) =>
      d.userId === currentUser!.id && d.date === now.toDateString()
    )

    if (userDataIndex !== -1) {
      const userData = breakData[userDataIndex]
      const activeSessionIndex = userData.breakSessions.findIndex((s: { startTime: string; endTime: string | null; duration: number }) => !s.endTime)

      if (activeSessionIndex !== -1) {
        userData.breakSessions[activeSessionIndex].endTime = now.toISOString()
        userData.breakSessions[activeSessionIndex].duration = breakDuration
        userData.totalBreakUsed += breakDuration

        console.log('Toplam mola kullanımı:', userData.totalBreakUsed.toFixed(2), 'dakika')

        // CRITICAL FIX: Update state immediately with correct data
        setDailyBreakData({ ...userData })
        localStorage.setItem('dailyBreakData', JSON.stringify(breakData))
      }
    }
  }, [breakStartTime, dailyBreakData, currentUser])

  // Break timer real-time countdown - FIXED to prevent reset
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isOnBreak && breakStartTime && dailyBreakData) {
      interval = setInterval(() => {
        const now = new Date()
        const elapsedMinutes = (now.getTime() - breakStartTime.getTime()) / (1000 * 60)
        const remainingTotal = Math.max(60 - dailyBreakData.totalBreakUsed - elapsedMinutes, 0)

        // Force re-render to update countdown display
        forceUpdate(prev => prev + 1)

        if (remainingTotal <= 0) {
          // Auto-end break when time is up
          handleBreakEnd()
          alert('Mola süreniz doldu! Otomatik olarak sonlandırıldı.')
        }
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isOnBreak, breakStartTime, dailyBreakData, handleBreakEnd])

  // Load user data on mount
  useEffect(() => {
    try {
      const userData = localStorage.getItem('currentUser')
      if (userData) {
        const parsedUser = JSON.parse(userData)
        setCurrentUser(parsedUser)
        loadTodayData(parsedUser.id)
      }
    } catch (error) {
      console.error('Error loading user data:', error)
      // Clear corrupted data
      localStorage.removeItem('currentUser')
    }
  }, [])

  // Check for daily reset at midnight
  useEffect(() => {
    const checkMidnightReset = () => {
      const now = new Date()
      const lastReset = localStorage.getItem('lastDailyReset')
      const today = now.toDateString()

      if (!lastReset || lastReset !== today) {
        if (lastReset) {
          // Generate daily reports before reset
          generateDailyReports()
        }
        resetDailyData()
        localStorage.setItem('lastDailyReset', today)
      }
    }

    checkMidnightReset()
    // Check every minute for midnight reset
    const midnightTimer = setInterval(checkMidnightReset, 60000)
    return () => clearInterval(midnightTimer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadTodayData = (userId: string) => {
    try {
      const today = new Date().toDateString()

      // Load work session
      const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
      const session = sessions.find((s: WorkSession) => s.userId === userId && s.date === today)
      setTodaySession(session || null)

      // Load break data
      const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
      const userBreakData = breakData.find((d: DailyBreakData) => d.userId === userId && d.date === today)

      if (userBreakData) {
        setDailyBreakData(userBreakData)
        // Check if currently on break
        const activeBreak = userBreakData.breakSessions.find((s: { startTime: string; endTime: string | null; duration: number }) => !s.endTime)
        if (activeBreak) {
          setIsOnBreak(true)
          setBreakStartTime(new Date(activeBreak.startTime))
        }
      } else {
        // Initialize break data for today
        const newBreakData: DailyBreakData = {
          userId,
          date: today,
          totalBreakUsed: 0,
          breakSessions: []
        }
        setDailyBreakData(newBreakData)
      }
    } catch (error) {
      console.error('Error loading today data:', error)
      // Initialize with default values
      const today = new Date().toDateString()
      const newBreakData: DailyBreakData = {
        userId,
        date: today,
        totalBreakUsed: 0,
        breakSessions: []
      }
      setDailyBreakData(newBreakData)
    }
  }

  const resetDailyData = () => {
    // Keep historical data but reset daily counters
    const today = new Date().toDateString()

    // Reset work sessions for new day
    const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
    const nonTodaySessions = sessions.filter((s: WorkSession) => s.date !== today)
    localStorage.setItem('workSessions', JSON.stringify(nonTodaySessions))

    // Reset break data for new day
    const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
    const nonTodayBreakData = breakData.filter((d: DailyBreakData) => d.date !== today)
    localStorage.setItem('dailyBreakData', JSON.stringify(nonTodayBreakData))
  }

  const generateDailyReports = () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toDateString()

    const users = JSON.parse(localStorage.getItem('users') || '[]')
    const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
    const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')

    const reports: DailyReport[] = []

    users.forEach((user: User & { password: string }) => {
      if (!user.isAdmin) { // Only generate reports for non-admin users
        const userSession = sessions.find((s: WorkSession) =>
          s.userId === user.id && s.date === yesterdayStr
        )
        const userBreakData = breakData.find((d: DailyBreakData) =>
          d.userId === user.id && d.date === yesterdayStr
        )

        if (userSession || userBreakData) {
          const report = generateUserDailyReport(user, userSession, userBreakData, yesterdayStr)
          reports.push(report)
        }
      }
    })

    // Save reports
    const existingReports = JSON.parse(localStorage.getItem('dailyReports') || '[]')
    existingReports.push(...reports)
    localStorage.setItem('dailyReports', JSON.stringify(existingReports))
  }

  const generateUserDailyReport = (user: User & { password: string }, session: WorkSession | null, breakData: DailyBreakData | null, date: string): DailyReport => {
    let extraWork = 0
    let noPayment = false
    let breakRuleViolation = false
    let message = ''

    // Check entry time penalties
    if (session?.isLate && session.entryTime) {
      const entryTime = new Date(session.entryTime)
      const minutes = entryTime.getMinutes()
      const hour = entryTime.getHours()

      if (hour === 10) {
        if (minutes <= 10) {
          extraWork += 1
          message += `1 saat extra mesai, ${entryTime.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}'de geldiğin için. `
        } else if (minutes <= 20) {
          extraWork += 2
          message += `2 saat extra mesai, ${entryTime.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}'de geldiğin için. `
        } else {
          noPayment = true
          message += `ÖDEME YOK, ${entryTime.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}'de geldiğin için. `
        }
      } else if (hour > 10) {
        noPayment = true
        message += `ÖDEME YOK, ${entryTime.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}'de geldiğin için. `
      }
    }

    // Check break rule violation
    if (breakData && breakData.totalBreakUsed > 60) {
      breakRuleViolation = true
      extraWork += 1
      message += `1 saat extra mesai, mola kuralına uymadığın için. `
    }

    // Generate positive message if no violations
    if (!session?.isLate && (!breakData || breakData.totalBreakUsed <= 60)) {
      message = 'Geç gelmedin. Mola kuralına uydun. Teşekkür ediyoruz :)'
    }

    return {
      userId: user.id,
      date,
      entryTime: session?.entryTime || null,
      exitTime: session?.exitTime || null,
      isLate: session?.isLate || false,
      extraWork,
      noPayment,
      breakRuleViolation,
      totalBreakUsed: breakData?.totalBreakUsed || 0,
      message
    }
  }

  const ensureDefaultAdmins = async () => {
    try {
      console.log('🔧 Ensuring default admins exist in Supabase...')
      
      const { SupabaseAPI } = await import('@/lib/supabase')
      const existingUsers = await SupabaseAPI.getUsers()
      const adminUsernames = ['demir', 'backup']
      
      for (const username of adminUsernames) {
        const adminExists = existingUsers.find(u => u.username === username)
        
        if (!adminExists) {
          console.log(`🔨 Creating default admin: ${username}`)
          const password = username === 'demir' ? 'SimSek' : 'kage'
          
          await SupabaseAPI.createUser(username, password, true)
          console.log(`✅ Default admin created: ${username}`)
        } else {
          console.log(`✅ Default admin exists: ${username}`)
        }
      }
    } catch (error) {
      console.error('❌ Error ensuring default admins:', error)
      // Don't throw error - let login continue
    }
  }

  const handleLogin = async () => {
    try {
      // Check if Supabase is ACTUALLY configured (not just placeholder values)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      
      const isSupabaseActuallyConfigured = 
        supabaseUrl && 
        supabaseKey && 
        supabaseUrl !== 'https://your-project-id.supabase.co' &&
        supabaseKey !== 'your-anon-key-here' &&
        supabaseUrl.includes('supabase.co') &&
        supabaseKey.startsWith('eyJ')
      
      if (!isSupabaseActuallyConfigured) {
        setError('🚨 Veritabanı kurulumu eksik! Lütfen .env.local dosyasını kontrol edin.')
        return
      }

      // Use Supabase authentication only
      console.log('🔄 Attempting Supabase authentication...')
      const { SupabaseAPI } = await import('@/lib/supabase')
      
      // First, ensure default admins exist
      await ensureDefaultAdmins()
      
      const user = await SupabaseAPI.authenticateUser(username, password)
      
      if (user) {
        console.log('✅ Supabase login successful for user:', user.username, 'ID:', user.id)
        const userForState = {
          id: user.id,
          username: user.username,
          isAdmin: user.is_admin
        }
        setCurrentUser(userForState)
        localStorage.setItem('currentUser', JSON.stringify(userForState))
        loadTodayData(user.id)
        setError('')
        
        alert('✅ Giriş başarılı!')
      } else {
        console.log('❌ Supabase login failed for username:', username)
        setError('Kullanıcı adı veya şifre hatalı! Admin hesapları: demir/SimSek, backup/kage')
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('Veritabanı bağlantı hatası! Lütfen Supabase kurulumunu kontrol edin.')
    }
  }

  const handleEntry = () => {
    const now = new Date()
    const today = now.toDateString()
    const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')

    // Calculate penalties
    const isLate = now.getHours() >= 10
    let extraWork = 0
    let noPayment = false

    if (isLate) {
      const minutes = now.getMinutes()
      const hour = now.getHours()

      if (hour === 10) {
        if (minutes <= 10) {
          extraWork = 1
          alert(`Geç geldiniz! 1 saat extra mesai. (${now.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})})`)
        } else if (minutes <= 20) {
          extraWork = 2
          alert(`Geç geldiniz! 2 saat extra mesai. (${now.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})})`)
        } else {
          noPayment = true
          alert(`Çok geç geldiniz! Bugün ödeme yok. (${now.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})})`)
        }
      } else if (hour > 10) {
        noPayment = true
        alert(`Çok geç geldiniz! Bugün ödeme yok. (${now.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})})`)
      }
    } else {
      alert('Bravo! Zamanında geldiniz.')
    }

    const newSession: WorkSession = {
      userId: currentUser!.id,
      entryTime: now.toISOString(),
      exitTime: null,
      date: today,
      isLate,
      extraWork,
      noPayment
    }

    sessions.push(newSession)
    localStorage.setItem('workSessions', JSON.stringify(sessions))
    setTodaySession(newSession)
  }

  const handleExit = () => {
    if (todaySession) {
      const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
      const sessionIndex = sessions.findIndex((s: WorkSession) =>
        s.userId === currentUser!.id && s.date === todaySession.date
      )

      if (sessionIndex !== -1) {
        sessions[sessionIndex].exitTime = new Date().toISOString()
        localStorage.setItem('workSessions', JSON.stringify(sessions))
        setTodaySession(sessions[sessionIndex])
      }
    }
  }

  const handleBreakStart = () => {
    // Initialize break data if not exists
    if (!dailyBreakData) {
      const today = new Date().toDateString()
      const newBreakData: DailyBreakData = {
        userId: currentUser!.id,
        date: today,
        totalBreakUsed: 0,
        breakSessions: []
      }
      setDailyBreakData(newBreakData)
    }

    const currentBreakData = dailyBreakData || { totalBreakUsed: 0 }

    if (currentBreakData.totalBreakUsed >= 60) {
      alert('Günlük mola süreniz dolmuş!')
      return
    }

    const now = new Date()
    setIsOnBreak(true)
    setBreakStartTime(now)

    console.log('Mola başlatıldı:', now.toLocaleTimeString())

    // Update break data
    const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
    const userDataIndex = breakData.findIndex((d: DailyBreakData) =>
      d.userId === currentUser!.id && d.date === now.toDateString()
    )

    const newBreakSession = {
      startTime: now.toISOString(),
      endTime: null,
      duration: 0
    }

    if (userDataIndex !== -1) {
      breakData[userDataIndex].breakSessions.push(newBreakSession)
      setDailyBreakData(breakData[userDataIndex])
    } else {
      const newUserBreakData: DailyBreakData = {
        userId: currentUser!.id,
        date: now.toDateString(),
        totalBreakUsed: currentBreakData.totalBreakUsed || 0,
        breakSessions: [newBreakSession]
      }
      breakData.push(newUserBreakData)
      setDailyBreakData(newUserBreakData)
    }

    localStorage.setItem('dailyBreakData', JSON.stringify(breakData))
  }

  const getCurrentBreakTime = () => {
    if (!dailyBreakData) return 60

    // CRITICAL FIX: Always calculate remaining time based on total used, not break state
    // This prevents the timer from resetting when break is stopped
    if (isOnBreak && breakStartTime) {
      // Currently on break - calculate real-time remaining
      const now = new Date()
      const currentBreakMinutes = (now.getTime() - breakStartTime.getTime()) / (1000 * 60)
      const remaining = Math.max(60 - dailyBreakData.totalBreakUsed - currentBreakMinutes, 0)
      return remaining
    } else {
      // Not on break - show remaining time based on total used
      return Math.max(60 - dailyBreakData.totalBreakUsed, 0)
    }
  }

  const formatBreakTime = (totalMinutes: number) => {
    const mins = Math.floor(totalMinutes)
    const secs = Math.floor((totalMinutes - mins) * 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const formatTime = (time: Date) => {
    return time.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const logout = () => {
    setCurrentUser(null)
    localStorage.removeItem('currentUser')
    setTodaySession(null)
    setIsOnBreak(false)
    setBreakStartTime(null)
    setDailyBreakData(null)
  }

  // FIXED: Add data integrity check function
  const checkDataIntegrity = () => {
    try {
      console.log('=== DATA INTEGRITY CHECK ===')
      
      // Check users
      const users = JSON.parse(localStorage.getItem('users') || '[]')
      console.log('Users in localStorage:', users.length)
      users.forEach((user: User & { password: string }, index: number) => {
        console.log(`User ${index + 1}:`, { id: user.id, username: user.username, isAdmin: user.isAdmin })
      })

      // Check current user
      const currentUserData = localStorage.getItem('currentUser')
      if (currentUserData) {
        const currentUser = JSON.parse(currentUserData)
        console.log('Current user:', currentUser)
        
        // Verify current user exists in users list
        const userExists = users.find((u: User & { password: string }) => u.id === currentUser.id)
        if (!userExists) {
          console.error('CURRENT USER NOT FOUND IN USERS LIST!')
          console.error('This will cause login issues!')
        }
      }

      // Check work sessions
      const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
      console.log('Work sessions:', sessions.length)

      // Check break data
      const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
      console.log('Break data entries:', breakData.length)

      // Check reports
      const reports = JSON.parse(localStorage.getItem('dailyReports') || '[]')
      console.log('Daily reports:', reports.length)

      console.log('=== END DATA INTEGRITY CHECK ===')
    } catch (error) {
      console.error('Data integrity check failed:', error)
    }
  }

  // FIXED: Add repair function for corrupted data
  const repairCorruptedData = () => {
    try {
      console.log('=== REPAIRING CORRUPTED DATA ===')
      
      // Clear all corrupted data
      localStorage.removeItem('currentUser')
      localStorage.removeItem('workSessions')
      localStorage.removeItem('dailyBreakData')
      localStorage.removeItem('dailyReports')
      
      // Keep only users (most important)
      const users = JSON.parse(localStorage.getItem('users') || '[]')
      if (users.length > 0) {
        console.log('Keeping users data:', users.length, 'users')
      }
      
      // Reset state
      setCurrentUser(null)
      setTodaySession(null)
      setIsOnBreak(false)
      setBreakStartTime(null)
      setDailyBreakData(null)
      
      console.log('Data repair completed. Please log in again.')
      alert('Veri onarımı tamamlandı. Lütfen tekrar giriş yapın.')
    } catch (error) {
      console.error('Data repair failed:', error)
    }
  }

  // FIXED: Add this to window for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as typeof window & { checkDataIntegrity: () => void; repairCorruptedData: () => void }).checkDataIntegrity = checkDataIntegrity
      ;(window as typeof window & { checkDataIntegrity: () => void; repairCorruptedData: () => void }).repairCorruptedData = repairCorruptedData
      console.log('Debug functions added to window:')
      console.log('- checkDataIntegrity() - Check data integrity')
      console.log('- repairCorruptedData() - Repair corrupted data')
    }
  }, [])

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        {/* Theme Toggle - Top Right */}
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <Card className="w-full max-w-md dark:bg-slate-900 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="text-center dark:text-slate-100">Mola Takip Sistemi</CardTitle>
            <CardDescription className="text-center dark:text-slate-300">
              Hesabınıza giriş yapın
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="username">Kullanıcı Adı</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>
              <div>
                <Label htmlFor="password">Şifre</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                />
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <Button
                onClick={handleLogin}
                className="w-full"
              >
                Giriş Yap
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Mola Takip Sistemi</h1>
            <p className="text-slate-600 dark:text-slate-300">Hoş geldiniz, {currentUser.username}</p>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            {currentUser.isAdmin && (
              <Badge variant="secondary">Admin</Badge>
            )}
            <Button variant="outline" onClick={logout}>
              Çıkış Yap
            </Button>
          </div>
        </div>

        {/* Real-time Clock */}
        <Card className="dark:bg-slate-900 dark:border-slate-700">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-6xl font-mono font-bold text-slate-900 dark:text-slate-100 mb-2">
                {mounted ? formatTime(currentTime) : '--:--:--'}
              </div>
              <div className="text-lg text-slate-600 dark:text-slate-300">
                {mounted ? currentTime.toLocaleDateString('tr-TR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : 'Yükleniyor...'}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Entry/Exit Section */}
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardHeader>
              <CardTitle className="dark:text-slate-100">Giriş / Çıkış</CardTitle>
              <CardDescription className="dark:text-slate-300">İş saatlerinizi takip edin</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {todaySession ? (
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Giriş Saati:</span>
                      <span className="font-mono">
                        {todaySession.entryTime
                          ? formatTime(new Date(todaySession.entryTime))
                          : '-'
                        }
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Çıkış Saati:</span>
                      <span className="font-mono">
                        {todaySession.exitTime
                          ? formatTime(new Date(todaySession.exitTime))
                          : '-'
                        }
                      </span>
                    </div>
                    <Separator />
                    {!todaySession.exitTime && (
                      <Button onClick={handleExit} className="w-full" variant="destructive">
                        Çıkış Yap
                      </Button>
                    )}
                    {todaySession.isLate && (
                      <div className="bg-orange-100 border border-orange-300 rounded-lg p-3 text-orange-800 text-sm">
                        ⚠️ Geç giriş: {todaySession.extraWork > 0 ? `${todaySession.extraWork} saat extra mesai` : ''}
                        {todaySession.noPayment ? 'ÖDEME YOK' : ''}
                      </div>
                    )}
                  </div>
                ) : (
                  <Button onClick={handleEntry} className="w-full">
                    Giriş Yap
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Break Section */}
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardHeader>
              <CardTitle className="dark:text-slate-100">Mola Takip</CardTitle>
              <CardDescription className="dark:text-slate-300">
                {isOnBreak
                  ? `Molada - ${Math.floor(getCurrentBreakTime())} dakika kaldı`
                  : `Günlük ${Math.floor(getCurrentBreakTime())} dakika mola hakkınız var`
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-4xl font-mono font-bold text-slate-900 dark:text-slate-100 mb-2">
                    {formatBreakTime(getCurrentBreakTime())}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {isOnBreak ? 'Mola süresi azalıyor' : 'Kalan mola süresi'}
                  </div>
                </div>
                <Separator />
                {isOnBreak ? (
                  <Button onClick={handleBreakEnd} className="w-full" variant="outline">
                    Mola Dönüş
                  </Button>
                ) : (
                  <Button
                    onClick={handleBreakStart}
                    className="w-full"
                    disabled={getCurrentBreakTime() === 0}
                  >
                    Mola Başlat
                  </Button>
                )}
                {getCurrentBreakTime() === 0 && (
                  <div className="bg-red-100 border border-red-300 rounded-lg p-3 text-red-800 text-sm text-center">
                    Günlük mola süreniz dolmuş!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Links */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-center">
                <a href="/reports">
                  <Button variant="outline" className="w-full">
                    Geçmiş Raporlarım
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>

          {currentUser.isAdmin && (
            <Card className="dark:bg-slate-900 dark:border-slate-700">
              <CardContent className="pt-6">
                <div className="text-center">
                  <a href="/admin">
                    <Button variant="outline" className="w-full">
                      Admin Paneli
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}