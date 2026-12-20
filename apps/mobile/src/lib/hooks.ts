import { useEffect, useState } from 'react';

/** Değeri gecikmeli yansıtır (ör. yazarken her tuşta istek atılmasın). */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
