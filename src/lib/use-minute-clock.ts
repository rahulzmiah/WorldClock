import { useEffect, useState } from "react";

/** The current time, refreshed just after each minute boundary. */
export function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const scheduleNextMinute = () => {
      // The extra millisecond keeps a timer that fires fractionally early from landing in the old minute.
      timer = setTimeout(
        () => {
          setNow(new Date());
          scheduleNextMinute();
        },
        60_000 - (Date.now() % 60_000) + 1,
      );
    };
    scheduleNextMinute();
    return () => clearTimeout(timer);
  }, []);

  return now;
}
