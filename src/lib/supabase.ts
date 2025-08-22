import { createClient } from '@supabase/supabase-js'

// Supabase configuration
// You'll need to replace these with your actual Supabase project values
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key'

// Check if Supabase is actually configured
const isSupabaseConfigured = 
  supabaseUrl !== 'https://your-project.supabase.co' &&
  supabaseAnonKey !== 'your-anon-key' &&
  supabaseUrl.includes('supabase.co') &&
  supabaseAnonKey.startsWith('eyJ')

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types (matching our schema)
export interface DatabaseUser {
  id: string
  username: string
  password_hash: string
  is_admin: boolean
  created_at: string
  updated_at: string
}

export interface WorkSession {
  id: string
  user_id: string
  entry_time: string | null
  exit_time: string | null
  date: string
  is_late: boolean
  extra_work_hours: number
  no_payment: boolean
  created_at: string
  updated_at: string
}

export interface DailyBreakData {
  id: string
  user_id: string
  date: string
  total_break_used_minutes: number
  created_at: string
  updated_at: string
}

export interface BreakSession {
  id: string
  daily_break_data_id: string
  start_time: string
  end_time: string | null
  duration_minutes: number
  created_at: string
}

export interface DailyReport {
  id: string
  user_id: string
  date: string
  entry_time: string | null
  exit_time: string | null
  is_late: boolean
  extra_work_hours: number
  no_payment: boolean
  break_rule_violation: boolean
  total_break_used_minutes: number
  message: string | null
  created_at: string
}

// API Functions to replace localStorage operations
export class SupabaseAPI {
  
  // USER OPERATIONS (replaces localStorage users)
  static async getUsers(): Promise<DatabaseUser[]> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Please set up .env.local file.')
    }
    
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('username')
    
    if (error) {
      console.error('Error fetching users:', error)
      return []
    }
    
    return data || []
  }

  static async createUser(username: string, password: string, isAdmin = false): Promise<DatabaseUser | null> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Please set up .env.local file.')
    }
    
    // Hash password on client side (basic hashing - in production you'd do this server-side)
    const passwordHash = await this.hashPassword(password)
    
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          username,
          password_hash: passwordHash,
          is_admin: isAdmin
        }
      ])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating user:', error)
      return null
    }
    
    return data
  }

  static async authenticateUser(username: string, password: string): Promise<DatabaseUser | null> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Please set up .env.local file.')
    }
    
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single()
    
    if (error || !data) {
      console.error('User not found:', error)
      return null
    }
    
    // Verify password (basic verification - in production use proper bcrypt)
    const isValidPassword = await this.verifyPassword(password, data.password_hash)
    if (!isValidPassword) {
      console.error('Invalid password')
      return null
    }
    
    return data
  }

  static async deleteUser(userId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured. Please set up .env.local file.')
    }
    
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userId)
    
    if (error) {
      console.error('Error deleting user:', error)
      return false
    }
    
    return true
  }

  // WORK SESSION OPERATIONS (replaces localStorage workSessions)
  static async getTodayWorkSession(userId: string): Promise<WorkSession | null> {
    const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD format
    
    const { data, error } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single()
    
    if (error) {
      // No session for today is normal
      return null
    }
    
    return data
  }

  static async createWorkSession(userId: string, entryTime: string, isLate: boolean, extraWorkHours: number, noPayment: boolean): Promise<WorkSession | null> {
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase
      .from('work_sessions')
      .insert([
        {
          user_id: userId,
          entry_time: entryTime,
          date: today,
          is_late: isLate,
          extra_work_hours: extraWorkHours,
          no_payment: noPayment
        }
      ])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating work session:', error)
      return null
    }
    
    return data
  }

  static async updateWorkSessionExit(userId: string, exitTime: string): Promise<WorkSession | null> {
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase
      .from('work_sessions')
      .update({ exit_time: exitTime })
      .eq('user_id', userId)
      .eq('date', today)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating work session exit:', error)
      return null
    }
    
    return data
  }

  // BREAK DATA OPERATIONS (replaces localStorage dailyBreakData)
  static async getTodayBreakData(userId: string): Promise<{ breakData: DailyBreakData | null, breakSessions: BreakSession[] }> {
    const today = new Date().toISOString().split('T')[0]
    
    // Get daily break data
    const { data: breakData, error: breakError } = await supabase
      .from('daily_break_data')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single()
    
    if (breakError || !breakData) {
      return { breakData: null, breakSessions: [] }
    }
    
    // Get break sessions
    const { data: breakSessions, error: sessionsError } = await supabase
      .from('break_sessions')
      .select('*')
      .eq('daily_break_data_id', breakData.id)
      .order('start_time')
    
    if (sessionsError) {
      console.error('Error fetching break sessions:', sessionsError)
      return { breakData, breakSessions: [] }
    }
    
    return { breakData, breakSessions: breakSessions || [] }
  }

  static async createOrUpdateDailyBreakData(userId: string): Promise<DailyBreakData | null> {
    const today = new Date().toISOString().split('T')[0]
    
    // Try to get existing
    const { data: existing } = await supabase
      .from('daily_break_data')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single()
    
    if (existing) {
      return existing
    }
    
    // Create new
    const { data, error } = await supabase
      .from('daily_break_data')
      .insert([
        {
          user_id: userId,
          date: today,
          total_break_used_minutes: 0
        }
      ])
      .select()
      .single()
    
    if (error) {
      console.error('Error creating daily break data:', error)
      return null
    }
    
    return data
  }

  static async startBreakSession(dailyBreakDataId: string, startTime: string): Promise<BreakSession | null> {
    const { data, error } = await supabase
      .from('break_sessions')
      .insert([
        {
          daily_break_data_id: dailyBreakDataId,
          start_time: startTime
        }
      ])
      .select()
      .single()
    
    if (error) {
      console.error('Error starting break session:', error)
      return null
    }
    
    return data
  }

  static async endBreakSession(breakSessionId: string, endTime: string, durationMinutes: number): Promise<BreakSession | null> {
    const { data, error } = await supabase
      .from('break_sessions')
      .update({
        end_time: endTime,
        duration_minutes: durationMinutes
      })
      .eq('id', breakSessionId)
      .select()
      .single()
    
    if (error) {
      console.error('Error ending break session:', error)
      return null
    }
    
    return data
  }

  static async updateDailyBreakTotal(dailyBreakDataId: string, totalMinutes: number): Promise<DailyBreakData | null> {
    const { data, error } = await supabase
      .from('daily_break_data')
      .update({ total_break_used_minutes: totalMinutes })
      .eq('id', dailyBreakDataId)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating daily break total:', error)
      return null
    }
    
    return data
  }

  // ADMIN OPERATIONS
  static async getAllUsersWithTodayData(): Promise<DatabaseUser[]> {
    const today = new Date().toISOString().split('T')[0]
    
    // Get all non-admin users with their today's work sessions and break data
    const { data, error } = await supabase
      .from('users')
      .select(`
        *,
        work_sessions!inner (
          id,
          entry_time,
          exit_time,
          is_late,
          extra_work_hours,
          no_payment
        ),
        daily_break_data (
          id,
          total_break_used_minutes,
          break_sessions (
            id,
            start_time,
            end_time,
            duration_minutes
          )
        )
      `)
      .eq('is_admin', false)
      .eq('work_sessions.date', today)
      .eq('daily_break_data.date', today)
    
    if (error) {
      console.error('Error fetching admin data:', error)
      return []
    }
    
    return data || []
  }

  // UTILITY FUNCTIONS
  private static async hashPassword(password: string): Promise<string> {
    // Basic client-side hashing (in production, use server-side bcrypt)
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  }

  private static async verifyPassword(password: string, hash: string): Promise<boolean> {
    const passwordHash = await this.hashPassword(password)
    return passwordHash === hash
  }

  // REAL-TIME SUBSCRIPTIONS (for cross-browser sync)
  static subscribeToUsers(callback: (payload: unknown) => void) {
    return supabase
      .channel('users-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, callback)
      .subscribe()
  }

  static subscribeToWorkSessions(callback: (payload: unknown) => void) {
    return supabase
      .channel('work-sessions-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'work_sessions' }, callback)
      .subscribe()
  }

  static subscribeToBreakData(callback: (payload: unknown) => void) {
    return supabase
      .channel('break-data-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_break_data' }, callback)
      .subscribe()
  }
} 