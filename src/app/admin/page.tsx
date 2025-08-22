'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/theme-toggle'
import Link from 'next/link'
import { SupabaseAPI, type DatabaseUser } from '@/lib/supabase'

interface User {
  id: string
  username: string
  isAdmin: boolean
  password: string
}

interface WorkSession {
  userId: string
  entryTime: string | null
  exitTime: string | null
  date: string
  isLate: boolean
  extraWork: number
  noPayment: boolean
}

interface DailyBreakData {
  userId: string
  date: string
  totalBreakUsed: number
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

interface UserStatus {
  user: User
  todaySession: WorkSession | null
  breakData: DailyBreakData | null
  hasProblems: boolean
  isWorking: boolean
  isOnBreak: boolean
  problems: string[]
}

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [userStatuses, setUserStatuses] = useState<UserStatus[]>([])
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [addUserError, setAddUserError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false)

  const initializeAdmin = useCallback(async () => {
    try {
      // Check if user is logged in and is admin
      const userData = localStorage.getItem('currentUser')
      if (userData) {
        const user = JSON.parse(userData)
        if (user.isAdmin) {
          setCurrentUser(user)
        }
      }

      // Only use Supabase - no localStorage fallback
      console.log('🚀 Initializing with Supabase (production mode)...')
      
      try {
        // Test connection and ensure default admins exist
        await ensureDefaultAdminsInSupabase()
        
        setIsSupabaseConnected(true)
        console.log('✅ Supabase connected successfully!')
        
        await loadAllDataFromSupabase()
      } catch (error) {
        console.error('❌ Supabase connection failed:', error)
        setIsSupabaseConnected(false)
        // Show error instead of localStorage fallback
        alert('Veritabanı bağlantısı başarısız! Lütfen .env.local dosyasını kontrol edin.')
      }
    } catch (error) {
      console.error('Error initializing admin:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    initializeAdmin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initializeAdmin])

  const ensureDefaultAdminsInSupabase = async () => {
    try {
      console.log('🔧 Ensuring default admins exist in Supabase...')
      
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
      throw error
    }
  }

  const loadAllDataFromSupabase = async () => {
    try {
      console.log('Loading data from Supabase...')
      
      const users = await SupabaseAPI.getUsers()
      const nonAdminUsers = users.filter((u: DatabaseUser) => !u.is_admin)
      
      console.log(`📊 Loaded ${users.length} total users, ${nonAdminUsers.length} non-admin users`)
      
      // For now, create basic status objects (we'll implement work session tracking later)
      const statuses: UserStatus[] = nonAdminUsers.map((user: DatabaseUser) => ({
        user: {
          id: user.id,
          username: user.username,
          isAdmin: user.is_admin,
          password: '' // Don't expose password hash
        },
        todaySession: null,
        breakData: null,
        hasProblems: false,
        isWorking: false,
        isOnBreak: false,
        problems: []
      }))

      // Sort by username
      statuses.sort((a, b) => a.user.username.localeCompare(b.user.username))

      setUserStatuses(statuses)
      console.log('✅ Supabase data loaded successfully')
    } catch (error) {
      console.error('Error loading from Supabase:', error)
      // Fallback to localStorage
      loadAllDataFromLocalStorage()
    }
  }

  const loadAllDataFromLocalStorage = () => {
    console.log('Loading data from localStorage (fallback)...')
    
    const users = JSON.parse(localStorage.getItem('users') || '[]')
    const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
    const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
    const today = new Date().toDateString()

    const statuses: UserStatus[] = users
      .filter((user: User) => !user.isAdmin) // Only show non-admin users
      .map((user: User) => {
        const todaySession = sessions.find((s: WorkSession) =>
          s.userId === user.id && s.date === today
        )
        const userBreakData = breakData.find((d: DailyBreakData) =>
          d.userId === user.id && d.date === today
        )

        const problems: string[] = []
        let hasProblems = false

        // Check for problems
        if (todaySession?.isLate) {
          hasProblems = true
          if (todaySession.noPayment) {
            problems.push('Çok geç geldi - ÖDEME YOK')
          } else if (todaySession.extraWork > 0) {
            problems.push(`${todaySession.extraWork} saat extra mesai`)
          }
        }

        if (userBreakData && userBreakData.totalBreakUsed > 60) {
          hasProblems = true
          problems.push('Mola kuralını ihlal etti')
        }

        if (!todaySession?.entryTime) {
          hasProblems = true
          problems.push('Henüz gelmedi')
        }

        // Check if currently on break
        const isOnBreak = userBreakData?.breakSessions.some((s: { startTime: string; endTime: string | null; duration: number }) => !s.endTime) || false
        const isWorking = todaySession?.entryTime && !todaySession?.exitTime && !isOnBreak

        return {
          user,
          todaySession,
          breakData: userBreakData,
          hasProblems,
          isWorking: !!isWorking,
          isOnBreak,
          problems
        }
      })

    // Sort: problems first, then by username
    statuses.sort((a, b) => {
      if (a.hasProblems && !b.hasProblems) return -1
      if (!a.hasProblems && b.hasProblems) return 1
      return a.user.username.localeCompare(b.user.username)
    })

    setUserStatuses(statuses)
  }

  const handleAddUser = async () => {
    if (!newUsername || !newPassword) {
      setAddUserError('Kullanıcı adı ve şifre gerekli!')
      return
    }

    if (!isSupabaseConnected) {
      setAddUserError('Veritabanı bağlantısı yok! Lütfen Supabase kurulumunu tamamlayın.')
      return
    }

    try {
      console.log('Creating user with Supabase...')
      const newUser = await SupabaseAPI.createUser(newUsername, newPassword, false)
      
      if (newUser) {
        console.log('✅ User created successfully in Supabase!')
        setNewUsername('')
        setNewPassword('')
        setAddUserError('')
        setShowAddUser(false)
        await loadAllDataFromSupabase()
        
        // Show success message
        alert(`Kullanıcı "${newUsername}" başarıyla oluşturuldu! Tüm tarayıcılarda giriş yapabilir.`)
      } else {
        setAddUserError('Bu kullanıcı adı zaten alınmış!')
      }
    } catch (error) {
      console.error('Error creating user:', error)
      setAddUserError('Kullanıcı oluştururken hata oluştu!')
    }
  }

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!confirm(`"${username}" kullanıcısını silmek istediğinizden emin misiniz?`)) {
      return
    }

    if (!isSupabaseConnected) {
      alert('Veritabanı bağlantısı yok! Kullanıcı silinemiyor.')
      return
    }

    try {
      console.log('🗑️ Deleting user from Supabase:', username)
      const success = await SupabaseAPI.deleteUser(userId)
      
      if (success) {
        console.log('✅ User deleted successfully from Supabase')
        await loadAllDataFromSupabase()
        alert(`Kullanıcı "${username}" başarıyla silindi.`)
      } else {
        alert('Kullanıcı silinirken hata oluştu!')
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      alert('Kullanıcı silinirken hata oluştu!')
    }
  }

  const getUserReports = (userId: string) => {
    const reports = JSON.parse(localStorage.getItem('dailyReports') || '[]')
    return reports
      .filter((r: DailyReport) => r.userId === userId)
      .sort((a: DailyReport, b: DailyReport) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10) // Last 10 days
  }

  const formatTime = (timeString: string | null | undefined) => {
    if (!timeString) return '-'
    return new Date(timeString).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR')
  }

  const getStatusColor = (status: UserStatus) => {
    if (status.hasProblems) return 'border-red-500 bg-red-50 dark:bg-red-950'
    if (status.isOnBreak) return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950'
    if (status.isWorking) return 'border-green-500 bg-green-50 dark:bg-green-950'
    return 'border-gray-300 bg-gray-50 dark:bg-gray-900'
  }

  const getStatusText = (status: UserStatus) => {
    if (status.hasProblems) return status.problems[0]
    if (status.isOnBreak) return 'Molada'
    if (status.isWorking) return 'Çalışıyor'
    if (status.todaySession?.exitTime) return 'Çıkış yaptı'
    return 'Gelmedi'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-lg">Yükleniyor...</div>
      </div>
    )
  }

  if (!currentUser || !currentUser.isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Erişim Reddedildi</CardTitle>
            <CardDescription className="text-center">
              Bu sayfaya erişim için admin yetkisine sahip olmanız gerekiyor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">Ana Sayfaya Dön</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Admin Paneli</h1>
            <p className="text-slate-600 dark:text-slate-300">Çalışan yönetimi ve durum takibi</p>
            {/* Database Status Indicator */}
            <div className="flex items-center gap-2 mt-1">
              <div className={`w-2 h-2 rounded-full ${isSupabaseConnected ? 'bg-green-500' : 'bg-orange-500'}`}></div>
              <span className="text-xs text-slate-500">
                {isSupabaseConnected ? 'Supabase Veritabanı' : 'localStorage (Geçici)'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button
              variant="outline"
              onClick={() => {
                console.log('Force refreshing admin data...')
                if (isSupabaseConnected) {
                  loadAllDataFromSupabase()
                } else {
                  loadAllDataFromLocalStorage()
                }
                alert('Admin verileri yeniden yüklendi!')
              }}
            >
              🔄 Yenile
            </Button>
            <Button onClick={() => setShowAddUser(true)}>
              Kullanıcı Ekle
            </Button>
            <Link href="/">
              <Button variant="outline">Ana Sayfa</Button>
            </Link>
            <Badge variant="secondary">Admin: {currentUser.username}</Badge>
          </div>
        </div>

        {/* Supabase Setup Notice */}
        {!isSupabaseConnected && (
          <Card className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800">
            <CardHeader>
              <CardTitle className="dark:text-slate-100">🚨 Veritabanı Bağlantısı Gerekli</CardTitle>
              <CardDescription className="dark:text-slate-300">
                Sistem çalışabilmesi için Supabase kurulumu gereklidir
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm mb-4">
                <strong>Acil:</strong> Uygulama çalışmıyor! Supabase kurulumu yapın:
              </p>
              <ol className="text-sm space-y-1 list-decimal list-inside">
                <li>SUPABASE_SETUP.md dosyasındaki adımları takip edin</li>
                <li>.env.local dosyasını Supabase API anahtarlarıyla güncelleyin</li>
                <li>Uygulamayı yeniden başlatın</li>
              </ol>
            </CardContent>
          </Card>
        )}

        {/* Add User Modal */}
        {showAddUser && (
          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardHeader>
              <CardTitle className="dark:text-slate-100">Yeni Kullanıcı Ekle</CardTitle>
              <CardDescription className="dark:text-slate-300">
                Sisteme yeni çalışan ekleyin
                {isSupabaseConnected && " (Tüm tarayıcılarda görünür olacak)"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="newUsername">Kullanıcı Adı</Label>
                  <Input
                    id="newUsername"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="kullanici_adi"
                  />
                </div>
                <div>
                  <Label htmlFor="newPassword">Şifre</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button onClick={handleAddUser} className="flex-1">
                    Ekle
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowAddUser(false)
                      setAddUserError('')
                      setNewUsername('')
                      setNewPassword('')
                    }}
                  >
                    İptal
                  </Button>
                </div>
              </div>
              {addUserError && (
                <p className="text-red-500 text-sm mt-2">{addUserError}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold dark:text-slate-100">{userStatuses.length}</div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Toplam Çalışan</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">
                {userStatuses.filter(s => s.isWorking).length}
              </div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Çalışıyor</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">
                {userStatuses.filter(s => s.hasProblems).length}
              </div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Sorunlu</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-600">
                {userStatuses.filter(s => s.isOnBreak).length}
              </div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Molada</p>
            </CardContent>
          </Card>
        </div>

        {/* User Status Boxes */}
        <Card className="dark:bg-slate-900 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="dark:text-slate-100">Çalışan Durumu</CardTitle>
            <CardDescription className="dark:text-slate-300">
              Tıklayarak detaylı bilgi görüntüleyin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
              {userStatuses.map((status) => (
                <div
                  key={status.user.id}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${getStatusColor(status)}`}
                  onClick={() => setSelectedUser(selectedUser?.id === status.user.id ? null : status.user)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-lg dark:text-slate-100">{status.user.username}</h3>
                    <div className="flex items-center gap-2">
                      {status.hasProblems && (
                        <Badge variant="destructive" className="text-xs">!</Badge>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 w-6 p-0 text-red-600 hover:bg-red-50"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteUser(status.user.id, status.user.username)
                        }}
                        title={`${status.user.username} kullanıcısını sil`}
                      >
                        🗑️
                      </Button>
                    </div>
                  </div>

                  <div className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                    <strong>{getStatusText(status)}</strong>
                  </div>

                  {status.todaySession?.entryTime && (
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Giriş: {formatTime(status.todaySession.entryTime)}
                    </div>
                  )}

                  {status.breakData && status.breakData.totalBreakUsed > 0 && (
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Mola: {status.breakData.totalBreakUsed}/60 dk
                    </div>
                  )}

                  {status.problems.length > 1 && (
                    <div className="text-xs text-red-600 mt-1">
                      +{status.problems.length - 1} sorun daha
                    </div>
                  )}
                </div>
              ))}

              {userStatuses.length === 0 && (
                <div className="col-span-full text-center py-8 text-gray-500 dark:text-gray-400">
                  {isSupabaseConnected 
                    ? "Henüz hiç çalışan eklenmemiş. Yukarıdan 'Kullanıcı Ekle' butonunu kullanın." 
                    : "Veritabanı bağlantısı kurulamadı. Supabase kurulumunu tamamlayın."
                  }
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Selected User Details */}
        {selectedUser && (
          <Card className="border-blue-200 dark:border-blue-800 dark:bg-slate-900">
            <CardHeader>
              <CardTitle className="dark:text-slate-100">Detaylı Bilgi: {selectedUser.username}</CardTitle>
              <CardDescription className="dark:text-slate-300">Kullanıcının günlük durumu ve geçmişi</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                {/* Today's Status */}
                <div>
                  <h4 className="font-semibold mb-3 dark:text-slate-100">Bugünkü Durum</h4>
                  {(() => {
                    const status = userStatuses.find(s => s.user.id === selectedUser.id)
                    if (!status) return <p className="dark:text-slate-300">Veri bulunamadı</p>

                    return (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="dark:text-slate-300">Giriş Saati:</span>
                          <span className="font-mono dark:text-slate-200">
                            {formatTime(status.todaySession?.entryTime)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="dark:text-slate-300">Çıkış Saati:</span>
                          <span className="font-mono dark:text-slate-200">
                            {formatTime(status.todaySession?.exitTime)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="dark:text-slate-300">Mola Kullanımı:</span>
                          <span className="font-mono dark:text-slate-200">
                            {status.breakData?.totalBreakUsed || 0}/60 dk
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="dark:text-slate-300">Durum:</span>
                          <span className={status.hasProblems ? 'text-red-600' : 'text-green-600'}>
                            {getStatusText(status)}
                          </span>
                        </div>
                        {status.problems.length > 0 && (
                          <div className="mt-3 p-2 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded">
                            <div className="font-medium text-red-800 dark:text-red-200 mb-1">Sorunlar:</div>
                            {status.problems.map((problem, index) => (
                              <div key={index} className="text-red-700 dark:text-red-300 text-xs">• {problem}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })()}
                </div>

                {/* Historical Reports */}
                <div>
                  <h4 className="font-semibold mb-3 dark:text-slate-100">Geçmiş Rapor (Son 10 Gün)</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {getUserReports(selectedUser.id).map((report: DailyReport, index: number) => (
                      <div key={index} className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">
                        <div className="font-medium text-gray-800 dark:text-gray-200">
                          {formatDate(report.date)}
                        </div>
                        <div className="text-gray-700 dark:text-gray-300 text-xs">
                          {report.message}
                        </div>
                        {(report.extraWork > 0 || report.noPayment) && (
                          <div className="text-red-600 dark:text-red-400 text-xs font-medium">
                            {report.noPayment ? 'ÖDEME YOK' : `${report.extraWork} saat extra mesai`}
                          </div>
                        )}
                      </div>
                    ))}
                    {getUserReports(selectedUser.id).length === 0 && (
                      <p className="text-gray-500 dark:text-gray-400 text-sm">Henüz rapor bulunamadı.</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation Links & Debug */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-center">
                <Link href="/">
                  <Button variant="outline" className="w-full">
                    Ana Sayfa
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-center">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    console.log('=== ADMIN DEBUG INFO ===')
                    console.log('Supabase connected:', isSupabaseConnected)
                    
                    if (isSupabaseConnected) {
                      console.log('Using Supabase database')
                    } else {
                      const users = JSON.parse(localStorage.getItem('users') || '[]')
                      const sessions = JSON.parse(localStorage.getItem('workSessions') || '[]')
                      const breakData = JSON.parse(localStorage.getItem('dailyBreakData') || '[]')
                      const reports = JSON.parse(localStorage.getItem('dailyReports') || '[]')
                      
                      console.log('All users (localStorage):', users)
                      console.log('All sessions:', sessions)
                      console.log('All break data:', breakData)
                      console.log('All reports:', reports)
                    }
                    
                    alert(`Debug info logged to console.\nDatabase: ${isSupabaseConnected ? 'Supabase' : 'localStorage'}`)
                  }}
                >
                  Debug Bilgisi
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
} 