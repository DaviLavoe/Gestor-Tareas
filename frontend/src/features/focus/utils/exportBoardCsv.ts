import type { BoardDetail } from '../../boards/types/board.types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBoardTasksToCsv(board: BoardDetail): void {
  const columnMap = new Map(board.columns.map((c) => [c.id, c.title]));
  const headers = [
    'Título',
    'Descripción',
    'Columna',
    'Prioridad',
    'Responsable',
    'Etiquetas',
    'Subtareas',
    'Comentarios',
    'Fecha límite',
    'Tiempo enfoque (min)',
    'Archivada',
  ];

  const rows = board.tasks.map((task) => {
    const subDone = task.subtasks.filter((s) => s.completed).length;
    const subSummary = task.subtasks.length > 0 ? `${subDone}/${task.subtasks.length}` : '0/0';
    return [
      task.title,
      task.description ?? '',
      columnMap.get(task.columnId) ?? '',
      task.priority,
      task.assignee?.name ?? 'Sin asignar',
      task.labels.map((tl) => tl.label.name).join(' | '),
      subSummary,
      task._count.comments,
      task.dueDate ? task.dueDate.slice(0, 10) : '',
      Math.round(task.totalFocusSeconds / 60),
      task.isArchived ? 'Sí' : 'No',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const safeTitle = board.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'tablero';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `kinetik-${safeTitle}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
