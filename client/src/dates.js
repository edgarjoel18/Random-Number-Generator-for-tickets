/**
 * Dates shown in the UI are Pacific, because that's the day the draw belongs
 * to. These are for display only — the server decides which day's numbers to
 * return, so a device with a wrong clock shows an odd label but still gets the
 * correct draw.
 */
const PACIFIC = 'America/Los_Angeles';

/** "2026-12-09" */
export function pacificToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PACIFIC,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** "Tuesday, December 9" */
export function pacificLongDate() {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: PACIFIC,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

/** "11:46 AM" — the time a session was created, in Pacific. */
export function formatSessionTime(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: PACIFIC,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** "Thursday, December 10" — the day a session belongs to. */
export function formatSessionDate(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: PACIFIC,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(iso));
}
