import { useEffect, useState } from 'react';

export function readList(key) {
  try {
    const items = JSON.parse(localStorage.getItem('dfauzy-' + key) || '[]');
    return Array.isArray(items) ? items : [];
  } catch { return []; }
}

export function writeList(key, items) {
  try { localStorage.setItem('dfauzy-' + key, JSON.stringify(items)); } catch {
    // Keep the current visit usable when browser storage is unavailable.
  }
}

export function useStoredList(key) {
  const [items, setItems] = useState(() => readList(key));
  useEffect(() => { writeList(key, items); }, [key, items]);
  return [items, setItems];
}

export function newReference() {
  return 'DF-' + crypto.randomUUID().slice(0, 8).toUpperCase();
}

export function recordEnquiry(reference, subject) {
  const previous = readList('enquiries').filter((item) => item?.reference !== reference);
  writeList('enquiries', [{ reference, subject, date: new Date().toISOString() }, ...previous].slice(0, 30));
}
