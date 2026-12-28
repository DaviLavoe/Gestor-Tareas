const pluralRules = new Intl.PluralRules('es');

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${pluralRules.select(count) === 'one' ? singular : plural}`;
}

export function formatRelativeOrAbsolute(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays >= 7 || diffDays < -7) {
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  }
  if (diffSec < 60 && diffSec >= 0) return 'ahora';
  if (diffMin < 60 && diffMin > 0) return `hace ${diffMin} min`;
  if (diffHours < 24 && diffHours > 0) return `hace ${diffHours} h`;
  if (diffDays >= 1) return `hace ${pluralize(diffDays, 'día', 'días')}`;

  return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

export function formatDueDate(dateInput?: string | null): { label: string; isOverdue: boolean; isToday: boolean } | null {
  if (!dateInput) return null;
  const due = new Date(dateInput);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const dayDiff = Math.round((startOfDue - startOfToday) / 86400000);

  if (dayDiff < 0) {
    return { label: due.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }), isOverdue: true, isToday: false };
  }
  if (dayDiff === 0) return { label: 'Hoy', isOverdue: false, isToday: true };
  if (dayDiff === 1) return { label: 'Mañana', isOverdue: false, isToday: false };
  return {
    label: due.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
    isOverdue: false,
    isToday: false,
  };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatFocusSummary(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function toDateInputValue(dateInput?: string | null): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
