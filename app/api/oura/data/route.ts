import { NextRequest, NextResponse } from "next/server";
import type {
  DailySleepResponse,
  SleepResponse,
  DailyActivityResponse,
  DailyReadinessResponse,
  OuraDashboardData,
} from "@/lib/oura-types";

const OURA_API_BASE = "https://api.ouraring.com/v2/usercollection";

// Helper to format date as YYYY-MM-DD
function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

// Helper to get date range
function getDateRange(daysAgo: number): { start_date: string; end_date: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - daysAgo);
  return {
    start_date: formatDate(start),
    end_date: formatDate(end),
  };
}

// Fetch data from Oura API
async function fetchOuraData<T>(
  endpoint: string,
  accessToken: string,
  params: Record<string, string> = {}
): Promise<T | null> {
  const url = new URL(`${OURA_API_BASE}/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: 'no-store', // Always fetch fresh data from Oura
    });

    if (!response.ok) {
      console.error(`Oura API error for ${endpoint}:`, response.status);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error(`Error fetching ${endpoint}:`, error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("oura_access_token")?.value;

  if (!accessToken) {
    return NextResponse.json(
      { error: "Not authenticated with Oura" },
      { status: 401 }
    );
  }

  const range7Days = getDateRange(7);
  const range30Days = getDateRange(30);

  try {
    // Fetch all data in parallel
    const [
      dailySleep7Days,
      dailySleep30Days,
      sleepSessions,
      dailyActivity7Days,
      dailyReadiness7Days,
    ] = await Promise.all([
      fetchOuraData<DailySleepResponse>("daily_sleep", accessToken, range7Days),
      fetchOuraData<DailySleepResponse>("daily_sleep", accessToken, range30Days),
      fetchOuraData<SleepResponse>("sleep", accessToken, {
        start_date: range7Days.start_date,
        end_date: range7Days.end_date,
      }),
      fetchOuraData<DailyActivityResponse>("daily_activity", accessToken, range7Days),
      fetchOuraData<DailyReadinessResponse>("daily_readiness", accessToken, range7Days),
    ]);

    // Get all sleep sessions (long_sleep, sleep, and late_nap contribute to daily scores)
    const sleepData = sleepSessions?.data || [];
    const mainSleepSessions = sleepData
      .filter((s) => s.type === "long_sleep" || s.type === "sleep" || s.type === "late_nap")
      .sort((a, b) => new Date(b.bedtime_end).getTime() - new Date(a.bedtime_end).getTime());

    // Find last night's sleep (most recent sleep session)
    const lastNight = mainSleepSessions[0] || null;

    const dashboardData: OuraDashboardData = {
      lastNight,
      sleepSessions7Days: mainSleepSessions,
      dailySleep7Days: dailySleep7Days?.data || [],
      dailySleep30Days: dailySleep30Days?.data || [],
      dailyActivity7Days: dailyActivity7Days?.data || [],
      dailyReadiness7Days: dailyReadiness7Days?.data || [],
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error fetching Oura data:", error);
    return NextResponse.json(
      { error: "Failed to fetch Oura data" },
      { status: 500 }
    );
  }
}

// Endpoint to disconnect Oura (clear token)
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("oura_access_token");
  return response;
}

