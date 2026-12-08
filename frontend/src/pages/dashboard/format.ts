export function localIsoDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDay(iso?: string | null) {
  if (!iso) return 'Date not set';
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatWhen(iso?: string | null) {
  if (!iso) return '';
  return iso.replace('T', ' ').slice(0, 16);
}

export function clock(value?: string | null) {
  if (!value) return '';
  return value.slice(0, 5);
}

export function percent(value?: number | null) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `${Number(value).toFixed(1)}%`;
}

export function settled<T>(result: PromiseSettledResult<T> | undefined, fallback: T): T {
  return result && result.status === 'fulfilled' ? result.value : fallback;
}

export interface TimedSession {
  batchName: string;
  roomName?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: string;
}

export function upcomingRoomClashes(sessions: TimedSession[], today: string) {
  const active = sessions.filter(
    (session) => session.sessionDate >= today && session.status !== 'CANCELLED' && session.roomName && session.startTime && session.endTime
  );
  const clashes: { room: string; date: string; batches: string }[] = [];
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const left = active[i];
      const right = active[j];
      const sameSlot = left.sessionDate === right.sessionDate
        && left.roomName === right.roomName
        && left.startTime < right.endTime
        && right.startTime < left.endTime;
      if (sameSlot) {
        clashes.push({
          room: left.roomName || 'Room',
          date: left.sessionDate,
          batches: `${left.batchName} and ${right.batchName}`,
        });
      }
    }
  }
  return clashes.slice(0, 4);
}
