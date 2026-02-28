// Helper to get Singapore date string (YYYY-MM-DD)
export function getSingaporeDate(): string {
  // Get current UTC date
  const now = new Date();

  // Convert to Singapore timezone and get the date components
  const singaporeTime = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Singapore" })
  );

  // Extract year, month, day in Singapore timezone
  const year = singaporeTime.getFullYear();
  const month = String(singaporeTime.getMonth() + 1).padStart(2, "0");
  const day = String(singaporeTime.getDate()).padStart(2, "0");

  const dateString = `${year}-${month}-${day}`;
  return dateString;
}