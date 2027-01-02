export const AVAILABLE_TIME_ZONES = [
  "Australia/Brisbane",
  "Australia/Sydney",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Pacific/Auckland",
] as const;

export function addTimeZone(timeZones: readonly string[], timeZone: string) {
  return timeZones.includes(timeZone) ? timeZones : [...timeZones, timeZone];
}

export function removeTimeZone(timeZones: readonly string[], timeZone: string) {
  return timeZones.filter((zone) => zone !== timeZone);
}

export function formatClock(date: Date, timeZone: string) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
  const localDate = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return { time, localDate };
}
