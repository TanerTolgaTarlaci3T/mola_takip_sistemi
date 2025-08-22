-- Supabase Database Schema for Mola Tracker
-- This will solve the cross-browser localStorage isolation problem

-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret-here';

-- Users table (replaces localStorage users)
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Work sessions table (replaces localStorage workSessions)
CREATE TABLE work_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  entry_time TIMESTAMP WITH TIME ZONE,
  exit_time TIMESTAMP WITH TIME ZONE,
  date DATE NOT NULL,
  is_late BOOLEAN DEFAULT FALSE,
  extra_work_hours INTEGER DEFAULT 0,
  no_payment BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily break data table (replaces localStorage dailyBreakData)
CREATE TABLE daily_break_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_break_used_minutes DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Break sessions table (for tracking individual breaks)
CREATE TABLE break_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  daily_break_data_id UUID REFERENCES daily_break_data(id) ON DELETE CASCADE,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  duration_minutes DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily reports table (replaces localStorage dailyReports)
CREATE TABLE daily_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  entry_time TIMESTAMP WITH TIME ZONE,
  exit_time TIMESTAMP WITH TIME ZONE,
  is_late BOOLEAN DEFAULT FALSE,
  extra_work_hours INTEGER DEFAULT 0,
  no_payment BOOLEAN DEFAULT FALSE,
  break_rule_violation BOOLEAN DEFAULT FALSE,
  total_break_used_minutes DECIMAL(5,2) DEFAULT 0,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Row Level Security Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_break_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE break_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid()::text = id::text);

-- Admins can read all user data
CREATE POLICY "Admins can read all users" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Users can read their own work sessions
CREATE POLICY "Users can read own work sessions" ON work_sessions
  FOR SELECT USING (auth.uid()::text = user_id::text);

-- Admins can read all work sessions
CREATE POLICY "Admins can read all work sessions" ON work_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Users can insert their own work sessions
CREATE POLICY "Users can insert own work sessions" ON work_sessions
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Users can update their own work sessions
CREATE POLICY "Users can update own work sessions" ON work_sessions
  FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Similar policies for other tables...
CREATE POLICY "Users can read own break data" ON daily_break_data
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Admins can read all break data" ON daily_break_data
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true
    )
  );

CREATE POLICY "Users can insert own break data" ON daily_break_data
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update own break data" ON daily_break_data
  FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Insert default admin users
INSERT INTO users (username, password_hash, is_admin) VALUES
  ('demir', crypt('SimSek', gen_salt('bf')), true),
  ('backup', crypt('kage', gen_salt('bf')), true);

-- Create indexes for performance
CREATE INDEX idx_work_sessions_user_date ON work_sessions(user_id, date);
CREATE INDEX idx_daily_break_data_user_date ON daily_break_data(user_id, date);
CREATE INDEX idx_daily_reports_user_date ON daily_reports(user_id, date);
CREATE INDEX idx_break_sessions_daily_break_data ON break_sessions(daily_break_data_id);

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE work_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE daily_break_data;
ALTER PUBLICATION supabase_realtime ADD TABLE break_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE daily_reports; 