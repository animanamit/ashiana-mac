export const TIMEZONES = {
  SINGAPORE: 'Asia/Singapore' as const,
  INDIA: 'Asia/Kolkata' as const,
} as const;

export type SupportedTimezone = typeof TIMEZONES[keyof typeof TIMEZONES];

export const getTimezoneLabel = (timezone: SupportedTimezone): string => {
  switch (timezone) {
    case TIMEZONES.SINGAPORE:
      return 'Singapore';
    case TIMEZONES.INDIA:
      return 'India';
    default:
      return 'Singapore';
  }
};

export const getTimezoneOffset = (timezone: SupportedTimezone): string => {
  switch (timezone) {
    case TIMEZONES.SINGAPORE:
      return 'UTC+8';
    case TIMEZONES.INDIA:
      return 'UTC+5:30';
    default:
      return 'UTC+8';
  }
};

export const getTimezoneAbbreviation = (timezone: SupportedTimezone): string => {
  switch (timezone) {
    case TIMEZONES.SINGAPORE:
      return 'SGT';
    case TIMEZONES.INDIA:
      return 'IST';
    default:
      return 'SGT';
  }
};

export const convertToTimezone = (dateString: string, timezone: SupportedTimezone): Date => {
  const date = new Date(dateString);
  // Create a new date object with timezone-aware calculations
  const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
  
  // Get offset for target timezone
  const targetOffset = timezone === TIMEZONES.SINGAPORE ? 8 : 5.5; // hours
  const targetTime = new Date(utc + (targetOffset * 3600000));
  
  return targetTime;
};

// Helper function for activity filtering by local time
export const isWithinTimeRange = (
  activityDate: string, 
  startHour: number, 
  endHour: number, 
  timezone: SupportedTimezone
): boolean => {
  const date = new Date(activityDate);
  const localHour = parseInt(date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    hour12: false,
    timeZone: timezone
  }));
  
  return localHour >= startHour && localHour < endHour;
};

// Get current date in specified timezone
export const getCurrentDateInTimezone = (timezone: SupportedTimezone): Date => {
  const now = new Date();
  return new Date(now.toLocaleString('en-US', { timeZone: timezone }));
};

// Get start of day in specified timezone
export const getStartOfDayInTimezone = (date: Date, timezone: SupportedTimezone): Date => {
  const dateStr = date.toLocaleDateString('en-CA', { timeZone: timezone }); // YYYY-MM-DD format
  return new Date(dateStr + 'T00:00:00');
};
