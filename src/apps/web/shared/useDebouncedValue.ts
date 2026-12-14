import { useEffect, useState } from 'react';

export function useDebouncedValue<T>(value: T, delayInMilliseconds: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayInMilliseconds);
    return () => clearTimeout(timer);
  }, [value, delayInMilliseconds]);

  return debounced;
}
