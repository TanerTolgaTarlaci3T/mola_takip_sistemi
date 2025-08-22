# Mola Tracker - Deployment Guide

## 🚀 Your App is Live!

**Ana URL:** https://same-1jkc50lan4v-latest.netlify.app

## 📋 Nasıl Kullanılır

### 1. İlk Kurulum
- İlk kaydolan kullanıcı otomatik olarak **admin** yetkisine sahip olur
- Diğer kullanıcılar normal çalışan olarak kaydolur

### 2. Ana Özellikler

#### 🏢 Çalışan İşlemleri
- **Giriş Yap:** İşe geldiğinizde tıklayın
- **Çıkış Yap:** İşten ayrıldığınızda tıklayın
- **Mola Başlat:** 1 saatlik mola süresini başlatır
- **Mola Dönüş:** Molayı sonlandırır

#### ⏰ Önemli Kurallar
- **10:00 sonrası giriş:** Geç giriş olarak kaydedilir
- **Mola süresi:** Maksimum 1 saat
- **Digital timer:** Gerçek zamanlı sayac

#### 👨‍💼 Admin Paneli
- Tüm çalışanları görüntüleme
- Günlük durum takibi
- Geç giriş raporları
- Son işlemler listesi

## 🔧 Teknik Detaylar

### Kullanılan Teknolojiler
- **Framework:** Next.js 15.3.2
- **UI:** shadcn/ui + Tailwind CSS
- **Dil:** TypeScript
- **Deployment:** Netlify (Static)
- **Storage:** localStorage (browser tabanlı)

### Özellikler
✅ **Responsive tasarım** - Mobile/desktop uyumlu
✅ **Real-time clock** - Gerçek zamanlı saat
✅ **Multi-user support** - Çoklu kullanıcı desteği
✅ **Admin panel** - Yönetici paneli
✅ **Turkish language** - Tamamen Türkçe arayüz
✅ **Late arrival tracking** - Geç giriş takibi
✅ **Break timer** - Digital mola sayacı

## 🛠️ Maintenance

### Veri Yönetimi
- Tüm veriler tarayıcının localStorage'ında saklanır
- Her kullanıcının kendi tarayıcısında verisi ayrı ayrı saklanır
- Tarayıcı temizlenirse veriler kaybolur

### Backup & Data Export
- İsterseniz gelecekte database entegrasyonu eklenebilir
- Şu anda basit, local storage çözümü kullanıyor

## 🌐 Domain Bağlama

### Custom Domain İçin:
1. Same panel üzerindeki "Deployed" butonuna tıklayın
2. "Claim Deployment" ile Netlify hesabınıza bağlayın
3. Netlify panelinden custom domain ekleyebilirsiniz

## 📱 Kullanım Senaryoları

### Günlük Kullanım
1. Çalışan işe geldiğinde "Giriş Yap" butonuna basar
2. Mola yapmak istediğinde "Mola Başlat" butonuna basar
3. Mola bittiğinde "Mola Dönüş" butonuna basar
4. İşten ayrılırken "Çıkış Yap" butonuna basar

### Admin Kontrolü
1. Admin panelinden tüm çalışanları görebilir
2. Kim geç gelmiş kontrol edebilir
3. Günlük çalışma sürelerini takip edebilir
4. Son işlemleri inceleyebilir

## 🔒 Güvenlik

### Mevcut Güvenlik
- Client-side authentication (temel seviye)
- localStorage tabanlı veri saklama

### Gelecek İyileştirmeler
- Database entegrasyonu
- Server-side authentication
- Role-based permissions
- Data encryption

## 📞 Destek

Herhangi bir sorun yaşarsanız:
- Tarayıcı konsolunu kontrol edin (F12)
- localStorage'ı temizlemeyi deneyin
- Farklı tarayıcıda test edin

**Not:** Bu basit bir localStorage çözümüdür. Profesyonel kullanım için database entegrasyonu önerilir.
