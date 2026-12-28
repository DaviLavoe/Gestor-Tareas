import { emitBoardEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { assertBoardAccess, assertBoardEditor } from '../boards/board.service';
import { taskRepository } from '../tasks/task.repository';
import { focusRepository } from './focus.repository';
import type { StartFocusInput } from './focus.schema';

const STALE_HOURS_THRESHOLD = 48;

export const focusService = {
  async startFocus(boardId: string, taskId: string, userId: string, input: StartFocusInput) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }

    // Close any previous active focus session for this user so presence stays clean
    const activeSessions = await focusRepository.findActiveByUser(userId);
    for (const prev of activeSessions) {
      const closed = await focusRepository.stopSessionAndAccumulate(
        prev.id,
        prev.taskId,
        prev.startedAt
      );
      emitBoardEvent(prev.task.boardId, 'focus:stopped', {
        taskId: prev.taskId,
        session: closed.session,
        totalFocusSeconds: closed.totalFocusSeconds,
      });
    }

    const session = await focusRepository.createSession({
      taskId,
      userId,
      targetMinutes: input.targetMinutes,
    });

    emitBoardEvent(boardId, 'focus:started', {
      taskId,
      session,
    });

    return session;
  },

  async stopFocus(boardId: string, taskId: string, userId: string) {
    await assertBoardEditor(boardId, userId);
    const task = await taskRepository.findByIdInBoard(taskId, boardId);
    if (!task) {
      throw Errors.notFound('Tarea no encontrada en este tablero');
    }
    const active = await focusRepository.findActiveByTaskAndUser(taskId, userId);
    if (!active) {
      throw Errors.notFound('No tienes una sesión de enfoque activa en esta tarea');
    }
    const result = await focusRepository.stopSessionAndAccumulate(
      active.id,
      taskId,
      active.startedAt
    );

    emitBoardEvent(boardId, 'focus:stopped', {
      taskId,
      session: result.session,
      totalFocusSeconds: result.totalFocusSeconds,
    });

    return result;
  },

  async getBoardRadar(boardId: string, userId: string) {
    await assertBoardAccess(boardId, userId);
    const [columns, tasks, transitions] = await focusRepository.getBoardRadarData(boardId);
    const now = Date.now();
    const staleMs = STALE_HOURS_THRESHOLD * 3600 * 1000;
    const columnMap = new Map(columns.map((c) => [c.id, c]));

    const doneColumnIds = new Set(
      columns
        .filter((c) => /completado|done|finalizado|hecho/i.test(c.title))
        .map((c) => c.id)
    );

    const wipAlerts = columns
      .filter((c) => c.wipLimit !== null && c._count.tasks > c.wipLimit)
      .map((c) => ({
        columnId: c.id,
        title: c.title,
        currentCount: c._count.tasks,
        wipLimit: c.wipLimit as number,
      }));

    const agingTasks = tasks
      .filter((t) => !doneColumnIds.has(t.columnId) && now - t.columnEnteredAt.getTime() >= staleMs)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        columnTitle: columnMap.get(t.columnId)?.title ?? '',
        hoursInColumn: Math.round((now - t.columnEnteredAt.getTime()) / 3600000),
        assignee: t.assignee,
      }))
      .sort((a, b) => b.hoursInColumn - a.hoursInColumn);

    const overdueTasks = tasks
      .filter((t) => !doneColumnIds.has(t.columnId) && t.dueDate && t.dueDate.getTime() < now)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
        columnTitle: columnMap.get(t.columnId)?.title ?? '',
        assignee: t.assignee,
      }));

    const blockedTasks = tasks
      .filter((t) => !doneColumnIds.has(t.columnId) && t.blockedBy.length > 0)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        blockers: t.blockedBy.map((b) => b.blockerTask),
      }));

    const activeFocus = tasks.flatMap((t) =>
      t.focusSessions.map((s) => ({
        sessionId: s.id,
        taskId: t.id,
        taskTitle: t.title,
        startedAt: s.startedAt,
        targetMinutes: s.targetMinutes,
        user: s.user,
      }))
    );

    const totalFocusSeconds = tasks.reduce((sum, t) => sum + t.totalFocusSeconds, 0);

    return {
      summary: {
        wipAlertCount: wipAlerts.length,
        agingCount: agingTasks.length,
        overdueCount: overdueTasks.length,
        blockedCount: blockedTasks.length,
        activeFocusCount: activeFocus.length,
        totalFocusSeconds,
      },
      wipAlerts,
      agingTasks,
      overdueTasks,
      blockedTasks,
      activeFocus,
      recentTransitions: transitions,
    };
  },
};
