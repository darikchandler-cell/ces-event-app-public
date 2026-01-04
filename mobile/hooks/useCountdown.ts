import { useState, useEffect, useRef } from 'react';

interface UseCountdownOptions {
  targetDate: Date;
  onComplete?: () => void;
  updateInterval?: number; // in milliseconds, default 1000 (1 second)
}

interface CountdownResult {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number; // total milliseconds remaining
  isPast: boolean;
  formatted: string; // formatted string like "5m 23s" or "2h 15m"
}

export function useCountdown({
  targetDate,
  onComplete,
  updateInterval = 1000,
}: UseCountdownOptions): CountdownResult {
  const [countdown, setCountdown] = useState<CountdownResult>(() => {
    const now = new Date();
    const diff = targetDate.getTime() - now.getTime();
    return calculateCountdown(diff);
  });

  const intervalRef = useRef<ReturnType<typeof global.setInterval> | null>(null);
  const onCompleteRef = useRef(onComplete);
  const targetDateRef = useRef(targetDate);

  // Update refs when props change
  useEffect(() => {
    onCompleteRef.current = onComplete;
    targetDateRef.current = targetDate;
  }, [onComplete, targetDate]);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const diff = targetDateRef.current.getTime() - now.getTime();
      const result = calculateCountdown(diff);
      setCountdown(result);

      if (diff <= 0 && onCompleteRef.current) {
        onCompleteRef.current();
      }
    };

    // Update immediately
    updateCountdown();

    // Set up interval
    intervalRef.current = global.setInterval(updateCountdown, updateInterval);

    return () => {
      if (intervalRef.current) {
        global.clearInterval(intervalRef.current);
      }
    };
  }, [updateInterval]);

  return countdown;
}

function calculateCountdown(diff: number): CountdownResult {
  const isPast = diff <= 0;
  const absDiff = Math.abs(diff);

  const days = Math.floor(absDiff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((absDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((absDiff % (1000 * 60)) / 1000);

  // Format the countdown string
  let formatted = '';
  if (isPast) {
    formatted = 'Started';
  } else if (days > 0) {
    formatted = `${days}d ${hours}h`;
  } else if (hours > 0) {
    formatted = `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    formatted = `${minutes}m ${seconds}s`;
  } else {
    formatted = `${seconds}s`;
  }

  return {
    days,
    hours,
    minutes,
    seconds,
    total: diff,
    isPast,
    formatted,
  };
}

