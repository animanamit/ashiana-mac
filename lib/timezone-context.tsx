'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

export type SupportedTimezone = 'Asia/Singapore' | 'Asia/Kolkata';

interface TimezoneContextType {
  timezone: SupportedTimezone;
  toggleTimezone: () => void;
  formatTime: (dateString: string) => string;
  formatDate: (dateString: string) => string;
  formatDateTime: (dateString: string) => string;
  formatMatchDate: (dateString: string) => string;
  formatMatchTime: (dateString: string) => string;
  getTimezoneLabel: () => string;
  getTimezoneOffset: () => string;
}

const TimezoneContext = createContext<TimezoneContextType | undefined>(undefined);

export const TimezoneProvider = ({ children }: { children: ReactNode }) => {
  const [timezone, setTimezone] = useState<SupportedTimezone>('Asia/Singapore');

  const toggleTimezone = () => {
    setTimezone(prev => prev === 'Asia/Singapore' ? 'Asia/Kolkata' : 'Asia/Singapore');
  };

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-SG', { 
      hour: '2-digit', 
      minute: '2-digit',
      timeZone: timezone
    });
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      timeZone: timezone
    });
  };

  const formatDateTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: timezone
    });
  };

  const formatMatchDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      timeZone: timezone
    });
  };

  const formatMatchTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true,
      timeZone: timezone
    });
  };

  const getTimezoneLabel = (): string => {
    return timezone === 'Asia/Singapore' ? 'Singapore' : 'India';
  };

  const getTimezoneOffset = (): string => {
    return timezone === 'Asia/Singapore' ? 'UTC+8' : 'UTC+5:30';
  };

  return (
    <TimezoneContext.Provider value={{
      timezone,
      toggleTimezone,
      formatTime,
      formatDate,
      formatDateTime,
      formatMatchDate,
      formatMatchTime,
      getTimezoneLabel,
      getTimezoneOffset
    }}>
      {children}
    </TimezoneContext.Provider>
  );
};

export const useTimezone = () => {
  const context = useContext(TimezoneContext);
  if (context === undefined) {
    throw new Error('useTimezone must be used within a TimezoneProvider');
  }
  return context;
};