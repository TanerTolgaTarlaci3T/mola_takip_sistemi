# 🚀 Supabase Setup Guide - Cross-Browser Fix

This guide will help you migrate from localStorage to Supabase, solving the cross-browser synchronization problem.

## ✅ Step 1: Create Supabase Account (FREE)

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up with GitHub (free)
3. Create a new project:
   - **Name**: `mola-tracker`
   - **Database Password**: Choose a strong password
   - **Region**: Select closest to your location
   - **Plan**: Free (perfect for your needs)

## ✅ Step 2: Run Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Copy the entire content from `supabase-schema.sql`
3. Paste it into the SQL Editor
4. Click **Run** to create all tables and policies

## ✅ Step 3: Get Your API Keys

1. In Supabase dashboard, go to **Settings > API**
2. Copy these values:
   - **Project URL**: `https://your-project-id.supabase.co`
   - **Anon/Public Key**: `eyJhbGciOiJIUzI1NiIs...`

## ✅ Step 4: Configure Environment

Create a file `.env.local` in your project root:

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

## ✅ Step 5: Install Dependencies

```bash
bun install @supabase/supabase-js
```

## ✅ Step 6: Test the Connection

After completing the setup, your app will:

1. **Replace localStorage with Supabase database**
2. **Enable real-time cross-browser sync**
3. **Work across Firefox ↔ Opera ↔ Chrome**
4. **Keep all existing UI/UX exactly the same**

## 🧪 Testing Cross-Browser Sync

1. **Create user in Firefox admin panel**
2. **Immediately try login in Opera** ✅ Should work!
3. **Real-time updates** across all browsers
4. **No more localStorage isolation issues**

## 📊 Storage Usage

- **50 users × 7 days**: ~385 KB
- **Supabase free tier**: 50 MB
- **Your needs**: Perfect fit! ✅

## 🔄 Migration Status

The migration will happen gradually:

- ✅ **Users table** - Ready to migrate
- ✅ **Work sessions** - Ready to migrate  
- ✅ **Break tracking** - Ready to migrate
- ✅ **Real-time sync** - Ready to implement

## ⚡ Benefits After Migration

- ✅ **True cross-browser sync** (Firefox ↔ Opera ↔ Chrome)
- ✅ **Real-time updates** (no page refresh needed)
- ✅ **Secure password hashing** (no plaintext in browser)
- ✅ **Professional database** (not localStorage)
- ✅ **Same UI/UX** (users won't notice the change)
- ✅ **Still 100% free** (Supabase free tier)

## 🛠️ Next Steps

After you complete the Supabase setup:

1. Let me know when you have the API keys
2. I'll update the code to use Supabase instead of localStorage
3. Test cross-browser user creation/login
4. Gradually migrate other features

**Ready to start? Complete steps 1-4 above and share your API keys!** 