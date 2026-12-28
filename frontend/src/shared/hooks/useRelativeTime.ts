import { useEffect, useState } from 'react';
import { formatRelativeOrAbsolute } from '../utils/date.utils';

export function useRelativeTime(dateInput: string | Date): string {
  const [label, setLabel] = useState(() => formatRelativeOrAbsolute(dateInput));

  useEffect(() => {
    setLabel(formatRelativeOrAbsolute(dateInput));
    const interval = window.setInterval(() => {
      setLabel(formatRelativeOrAbsolute(dateInput));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [dateInput]);

  return label;
}
