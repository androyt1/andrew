import { useEffect, useState } from 'react';

const UK_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZone: 'Europe/London',
});

/** Live clock in UK time (GMT/BST switches automatically). */
export default function LiveClock() {
  const [time, setTime] = useState(() => UK_TIME.format(new Date()));

  useEffect(() => {
    const id = setInterval(() => setTime(UK_TIME.format(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <time className="live-clock" aria-label={`Current UK time ${time}`}>
      {time} UK
    </time>
  );
}
