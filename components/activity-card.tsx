// components/activity-card.tsx
import { Location01Icon, Calendar01Icon, Clock01Icon, FlashIcon, FavouriteIcon, ChartIncreaseIcon } from "hugeicons-react";

interface ActivityCardProps {
  activity: any;
}

// Sport type icons and colors
const getSportIcon = (sportType: string) => {
  switch (sportType.toLowerCase()) {
    case 'run':
      return '🏃';
    case 'ride':
    case 'cycling':
      return '🚴';
    case 'swim':
      return '🏊';
    case 'workout':
      return '⚽'; // Football for workout
    case 'walk':
      return '🚶';
    default:
      return '🏃';
  }
};

const getSportColor = (sportType: string) => {
  switch (sportType.toLowerCase()) {
    case 'run':
      return 'text-orange-400';
    case 'ride':
    case 'cycling':
      return 'text-blue-400';
    case 'swim':
      return 'text-cyan-400';
    case 'workout':
      return 'text-green-400';
    case 'walk':
      return 'text-purple-400';
    default:
      return 'text-orange-400';
  }
};

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m ${remainingSeconds}s`;
};

const formatPace = (speedMps: number, activityType: string): string => {
  if (!speedMps) return "0:00";
  
  // For cycling, show km/h instead of pace
  if (activityType.toLowerCase() === 'ride' || activityType.toLowerCase() === 'cycling') {
    const kmh = speedMps * 3.6;
    return `${kmh.toFixed(1)} km/h`;
  }
  
  const pacePerKm = 1000 / speedMps / 60; // Convert to minutes per kilometer
  const minutes = Math.floor(pacePerKm);
  const seconds = Math.round((pacePerKm - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}/km`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-SG', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });
};

const formatTime = (activity: any): string => {
  const timeString = activity.start_date_local || activity.start_date;
  const date = new Date(timeString);
  return date.toLocaleTimeString('en-SG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export function ActivityCard({ activity }: ActivityCardProps) {
  const hasDistance = activity.distance > 0;
  const hasHeartRate = activity.has_heartrate && activity.average_heartrate;
  const hasElevation = activity.total_elevation_gain > 0;
  
  return (
    <div className="bg-card rounded-lg border border-border/60 overflow-hidden">
      <div className="flex">
        {/* Route visualization placeholder - left side */}
        <div className="w-48 h-32 bg-secondary shrink-0 relative">
          <div className="flex items-center justify-center h-full">
            <Location01Icon className="w-8 h-8 text-muted-foreground" />
          </div>
        </div>

        {/* Activity details - right side */}
        <div className="flex-1 p-4 space-y-3">
          {/* Header */}
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <span className="text-lg">{getSportIcon(activity.sport_type || activity.type)}</span>
              <div>
                <h3 className="font-semibold text-foreground mb-1">{activity.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {activity.sport_type || activity.type}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-foreground">
                {formatDate(activity.start_date_local)}
              </div>
              <div className="text-lg font-bold text-foreground">
                {formatTime(activity)}
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {hasDistance && (
              <div>
                <div className="text-xs text-muted-foreground">Distance</div>
                <div className="text-lg font-bold text-foreground">
                  {(activity.distance / 1000).toFixed(2)}km
                </div>
              </div>
            )}

            <div>
              <div className="text-xs text-muted-foreground">Duration</div>
              <div className="text-lg font-bold text-foreground">
                {formatDuration(activity.moving_time)}
              </div>
            </div>

            {hasDistance && activity.average_speed && (
              <div>
                <div className="text-xs text-muted-foreground">
                  {(activity.sport_type || activity.type).toLowerCase() === 'ride' ? 'Speed' : 'Pace'}
                </div>
                <div className="text-lg font-bold text-foreground">
                  {formatPace(activity.average_speed, activity.sport_type || activity.type)}
                </div>
              </div>
            )}

            {hasHeartRate && (
              <div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <FavouriteIcon className="w-3 h-3" />
                  Avg HR
                </div>
                <div className="text-lg font-bold text-foreground">
                  {Math.round(activity.average_heartrate)} bpm
                </div>
              </div>
            )}

            {hasElevation && (
              <div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <ChartIncreaseIcon className="w-3 h-3" />
                  Elevation
                </div>
                <div className="text-lg font-bold text-foreground">
                  {Math.round(activity.total_elevation_gain)}m
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}