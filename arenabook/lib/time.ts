export function pad2(n: number) {
  return n.toString().padStart(2, '0');
}

export function minutesToHHMM(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function hhToMinutes(h: number, m = 0) {
  return h * 60 + m;
}

export function todayISODate() {
  const d = new Date();
  // local date in server timezone (demo). In production use venue timezone.
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function addDaysISO(date: string, days: number) {
  const d = new Date(date + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
