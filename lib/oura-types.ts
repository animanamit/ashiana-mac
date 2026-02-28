// Oura API v2 TypeScript Types
// Documentation: https://cloud.ouraring.com/v2/docs

// OAuth Token Response
export interface OuraTokenResponse {
  token_type: "bearer";
  access_token: string;
  expires_in: number;
  refresh_token?: string;
}

// Personal Info
export interface OuraPersonalInfo {
  id: string;
  age: number;
  weight: number;
  height: number;
  biological_sex: string;
  email: string;
}

// Heart Rate Data
export interface HeartRateData {
  interval: number;
  items: (number | null)[];
  timestamp: string;
}

// HRV Data
export interface HrvData {
  interval: number;
  items: (number | null)[];
  timestamp: string;
}

// Sleep Contributors
export interface SleepContributors {
  deep_sleep: number;
  efficiency: number;
  latency: number;
  rem_sleep: number;
  restfulness: number;
  timing: number;
  total_sleep: number;
}

// Readiness Contributors
export interface ReadinessContributors {
  activity_balance: number | null;
  body_temperature: number | null;
  hrv_balance: number | null;
  previous_day_activity: number | null;
  previous_night: number | null;
  recovery_index: number | null;
  resting_heart_rate: number | null;
  sleep_balance: number | null;
}

// Readiness Data (embedded in sleep session)
export interface ReadinessData {
  contributors: ReadinessContributors;
  score: number;
  temperature_deviation: number | null;
  temperature_trend_deviation: number | null;
}

// Daily Sleep Summary
export interface DailySleep {
  id: string;
  day: string; // YYYY-MM-DD
  score: number | null;
  timestamp: string;
  contributors: SleepContributors;
}

export interface DailySleepResponse {
  data: DailySleep[];
  next_token: string | null;
}

// Detailed Sleep Session
export interface SleepSession {
  id: string;
  average_breath: number;
  average_heart_rate: number;
  average_hrv: number;
  awake_time: number;
  bedtime_end: string;
  bedtime_start: string;
  day: string;
  deep_sleep_duration: number;
  efficiency: number;
  heart_rate: HeartRateData | null;
  hrv: HrvData | null;
  latency: number;
  light_sleep_duration: number;
  low_battery_alert: boolean;
  lowest_heart_rate: number;
  movement_30_sec: string | null;
  period: number;
  readiness: ReadinessData | null;
  readiness_score_delta: number | null;
  rem_sleep_duration: number;
  restless_periods: number;
  sleep_phase_5_min: string | null;
  sleep_score_delta: number | null;
  sleep_algorithm_version: string;
  time_in_bed: number;
  total_sleep_duration: number;
  type: "deleted" | "sleep" | "long_sleep" | "late_nap" | "rest";
}

export interface SleepResponse {
  data: SleepSession[];
  next_token: string | null;
}

// Activity Contributors
export interface ActivityContributors {
  meet_daily_targets: number;
  move_every_hour: number;
  recovery_time: number;
  stay_active: number;
  training_frequency: number;
  training_volume: number;
}

// Daily Activity
export interface DailyActivity {
  id: string;
  class_5_min: string | null;
  score: number | null;
  active_calories: number;
  average_met_minutes: number;
  contributors: ActivityContributors;
  equivalent_walking_distance: number;
  high_activity_met_minutes: number;
  high_activity_time: number;
  inactivity_alerts: number;
  low_activity_met_minutes: number;
  low_activity_time: number;
  medium_activity_met_minutes: number;
  medium_activity_time: number;
  met: {
    interval: number;
    items: number[];
    timestamp: string;
  } | null;
  meters_to_target: number;
  non_wear_time: number;
  resting_time: number;
  sedentary_met_minutes: number;
  sedentary_time: number;
  steps: number;
  target_calories: number;
  target_meters: number;
  total_calories: number;
  day: string;
  timestamp: string;
}

export interface DailyActivityResponse {
  data: DailyActivity[];
  next_token: string | null;
}

// Daily Readiness
export interface DailyReadiness {
  id: string;
  day: string;
  score: number | null;
  temperature_deviation: number | null;
  temperature_trend_deviation: number | null;
  timestamp: string;
  contributors: ReadinessContributors;
}

export interface DailyReadinessResponse {
  data: DailyReadiness[];
  next_token: string | null;
}

// Aggregated dashboard data
export interface OuraDashboardData {
  lastNight: SleepSession | null;
  sleepSessions7Days: SleepSession[];
  dailySleep7Days: DailySleep[];
  dailySleep30Days: DailySleep[];
  dailyActivity7Days: DailyActivity[];
  dailyReadiness7Days: DailyReadiness[];
}

// Legacy type alias for backward compatibility
export type SleepData = SleepSession;

