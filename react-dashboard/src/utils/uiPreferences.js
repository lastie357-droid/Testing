import { useEffect, useState } from 'react';

function readPreference(key, fallback, allowedValues) {
  if (typeof window === 'undefined') return fallback;

  let stored;
  try {
    stored = window.localStorage.getItem(key);
  } catch (error) {
    console.warn(`[Dashboard] Could not read browser preference "${key}".`, error);
    return fallback;
  }

  if (stored === null) return fallback;

  let value;
  try {
    value = JSON.parse(stored);
  } catch (error) {
    console.warn(`[Dashboard] Ignoring invalid browser preference "${key}".`, error);
    return fallback;
  }

  if (!allowedValues.includes(value)) {
    console.warn(`[Dashboard] Ignoring unsupported browser preference "${key}".`);
    return fallback;
  }

  return value;
}

function writePreference(key, value) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[Dashboard] Could not save browser preference "${key}".`, error);
  }
}

export function usePersistentPreference(key, fallback, allowedValues) {
  const [value, setValue] = useState(() => readPreference(key, fallback, allowedValues));

  useEffect(() => {
    writePreference(key, value);
  }, [key, value]);

  return [value, setValue];
}
