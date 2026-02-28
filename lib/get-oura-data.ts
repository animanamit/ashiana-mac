import type { OuraDashboardData } from "@/lib/oura-types";

export const getOuraDashboardData = async (): Promise<OuraDashboardData> => {
  const response = await fetch("/api/oura/data");

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Not authenticated with Oura");
    }
    throw new Error(`Failed to fetch Oura data: ${response.statusText}`);
  }

  return await response.json();
};

// Backward compatible function for existing components
export const getOuraSleepData = async (
  startDate: string,
  endDate: string
): Promise<SleepSession[]> => {
  const dashboardData = await getOuraDashboardData();

  // Return sleep sessions from the dashboard data
  // Filter by date range if needed
  const start = new Date(startDate);
  const end = new Date(endDate);

  return dashboardData.sleepSessions7Days.filter((session) => {
    const sessionDate = new Date(session.day);
    return sessionDate >= start && sessionDate <= end;
  });
};

// Check if user is connected to Oura
export const checkOuraConnection = async (): Promise<boolean> => {
  try {
    const response = await fetch("/api/oura/data");
    return response.ok;
  } catch {
    return false;
  }
};
