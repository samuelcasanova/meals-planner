const inSpanish = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' });

const dayNumber = inSpanish({ day: 'numeric' });
const monthName = inSpanish({ month: 'long' });
const weekdayName = inSpanish({ weekday: 'long' });

const atMidnight = (date: string) => new Date(`${date}T00:00:00Z`);

function sixDaysLater(monday: string): string {
  const sunday = atMidnight(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  return sunday.toISOString().slice(0, 10);
}

export function formatWeekRange(monday: string): string {
  const first = atMidnight(monday);
  const last = atMidnight(sixDaysLater(monday));
  const sameMonth = monthName.format(first) === monthName.format(last);
  const start = sameMonth ? dayNumber.format(first) : `${dayNumber.format(first)} de ${monthName.format(first)}`;
  return `${start} – ${dayNumber.format(last)} de ${monthName.format(last)}`;
}

export function formatDayHeading(date: string): string {
  const day = atMidnight(date);
  const name = weekdayName.format(day);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${dayNumber.format(day)}`;
}
