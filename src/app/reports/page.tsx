'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/theme-toggle'
import Link from 'next/link'

interface User {
  id: string
  username: string
  isAdmin: boolean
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

export default function ReportsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [userReports, setUserReports] = useState<DailyReport[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const userData = localStorage.getItem('currentUser')
    if (userData) {
      const user = JSON.parse(userData)
      setCurrentUser(user)
      loadUserReports(user.id)
    }
    setIsLoading(false)
  }, [])

  const loadUserReports = (userId: string) => {
    const reports = JSON.parse(localStorage.getItem('dailyReports') || '[]')
    const userReports = reports
      .filter((r: DailyReport) => r.userId === userId)
      .sort((a: DailyReport, b: DailyReport) => new Date(b.date).getTime() - new Date(a.date).getTime())

    setUserReports(userReports)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('tr-TR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatTime = (timeString: string | null) => {
    if (!timeString) return '-'
    return new Date(timeString).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getReportIcon = (report: DailyReport) => {
    if (report.noPayment) return '🚫'
    if (report.extraWork > 0) return '⏰'
    if (report.breakRuleViolation) return '☕'
    return '✅'
  }

  const getReportColor = (report: DailyReport) => {
    if (report.noPayment) return 'bg-red-100 border-red-300 text-red-800 dark:bg-red-950 dark:border-red-800 dark:text-red-200'
    if (report.extraWork > 0 || report.breakRuleViolation) return 'bg-orange-100 border-orange-300 text-orange-800 dark:bg-orange-950 dark:border-orange-800 dark:text-orange-200'
    return 'bg-green-100 border-green-300 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200'
  }

  const getTotalExtraWork = () => {
    return userReports.reduce((total, report) => total + report.extraWork, 0)
  }

  const getNoPaymentDays = () => {
    return userReports.filter(report => report.noPayment).length
  }

  const getOnTimeDays = () => {
    return userReports.filter(report => !report.isLate && !report.breakRuleViolation).length
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-lg">Yükleniyor...</div>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Erişim Reddedildi</CardTitle>
            <CardDescription className="text-center">
              Bu sayfaya erişim için giriş yapmanız gerekiyor.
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
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Geçmiş Rapor</h1>
            <p className="text-slate-600 dark:text-slate-300">{currentUser.username} - Günlük çalışma raporları</p>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/">
              <Button variant="outline">Ana Sayfa</Button>
            </Link>
            {currentUser.isAdmin && (
              <Link href="/admin">
                <Button variant="outline">Admin Paneli</Button>
              </Link>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold dark:text-slate-100">{userReports.length}</div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Toplam Gün</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{getOnTimeDays()}</div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Sorunsuz Gün</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">{getTotalExtraWork()}</div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Toplam Extra Mesai (saat)</p>
            </CardContent>
          </Card>
          <Card className="dark:bg-slate-900 dark:border-slate-700">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{getNoPaymentDays()}</div>
              <p className="text-xs text-muted-foreground dark:text-slate-400">Ödeme Yok Günleri</p>
            </CardContent>
          </Card>
        </div>

        {/* Reports List */}
        <Card className="dark:bg-slate-900 dark:border-slate-700">
          <CardHeader>
            <CardTitle className="dark:text-slate-100">Günlük Raporlar</CardTitle>
            <CardDescription className="dark:text-slate-300">
              Her günün çalışma durumu ve değerlendirmeleri
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {userReports.length > 0 ? (
                userReports.map((report, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border ${getReportColor(report)}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getReportIcon(report)}</span>
                        <div>
                          <h3 className="font-semibold text-lg">
                            {formatDate(report.date)}
                          </h3>
                          <div className="text-sm opacity-90">
                            Giriş: {formatTime(report.entryTime)} | Çıkış: {formatTime(report.exitTime)}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {report.noPayment && (
                          <Badge variant="destructive">ÖDEME YOK</Badge>
                        )}
                        {report.extraWork > 0 && (
                          <Badge variant="secondary">{report.extraWork} saat extra</Badge>
                        )}
                        {report.breakRuleViolation && (
                          <Badge variant="outline">Mola ihlali</Badge>
                        )}
                      </div>
                    </div>

                    <div className="text-sm mb-3">
                      <strong>Değerlendirme:</strong> {report.message}
                    </div>

                    <Separator className="my-2" />

                    <div className="grid md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="font-medium">Geç Giriş:</span>
                        <span className="ml-2">{report.isLate ? 'Evet' : 'Hayır'}</span>
                      </div>
                      <div>
                        <span className="font-medium">Mola Kullanımı:</span>
                        <span className="ml-2">{report.totalBreakUsed}/60 dk</span>
                      </div>
                      <div>
                        <span className="font-medium">Extra Mesai:</span>
                        <span className="ml-2">{report.extraWork} saat</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  <div className="text-6xl mb-4">📊</div>
                  <h3 className="text-lg font-medium mb-2">Henüz rapor yok</h3>
                  <p className="text-sm">
                    Günlük raporlar her gece otomatik olarak oluşturulur.
                    İlk rapor için bir gün çalıştıktan sonra bekleyin.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Help Info */}
        <Card className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="text-2xl">💡</div>
              <div>
                <h4 className="font-semibold mb-2 dark:text-slate-100">Nasıl Değerlendirilir?</h4>
                <div className="text-sm space-y-1 dark:text-slate-300">
                  <div>• <strong>10:00-10:10 arası giriş:</strong> 1 saat extra mesai</div>
                  <div>• <strong>10:10-10:20 arası giriş:</strong> 2 saat extra mesai</div>
                  <div>• <strong>10:20+ giriş:</strong> O gün ödeme yok</div>
                  <div>• <strong>60 dakika+ mola:</strong> 1 saat extra mesai</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 