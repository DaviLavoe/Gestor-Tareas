import { emitBoardEvent } from '../../realtime/board.events';
import { Errors } from '../../utils/AppError';
import { assertBoardAccess, assertBoardEditor } from '../boards/board.service';
import { taskRepository } from '../tasks/task.repository';
import { focusRepository } from './focus.repository';
import type { StartFocusInput } from './focus.schema';

const STALE_HOURS_THRESHOLD = 48;
const DONE_COLUMN_REGEX = /completado|done|finalizado|hecho|lanzado/i;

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
    const [columns, allTasks, transitions, completedSessions] =
      await focusRepository.getBoardRadarData(boardId);
    const now = Date.now();
    const staleMs = STALE_HOURS_THRESHOLD * 3600 * 1000;
    const columnMap = new Map(columns.map((c) => [c.id, c]));

    const activeTasks = allTasks.filter((t) => !t.isArchived);
    const archivedTasks = allTasks.length - activeTasks.length;

    const doneColumnIds = new Set(
      columns.filter((c) => DONE_COLUMN_REGEX.test(c.title)).map((c) => c.id)
    );

    const tasksByColumn = columns.map((c) => {
      const count = activeTasks.filter((t) => t.columnId === c.id).length;
      return {
        columnId: c.id,
        title: c.title,
        count,
        wipLimit: c.wipLimit,
      };
    });

    const wipAlerts = tasksByColumn
      .filter((c) => c.wipLimit !== null && c.count > c.wipLimit)
      .map((c) => ({
        columnId: c.columnId,
        title: c.title,
        currentCount: c.count,
        wipLimit: c.wipLimit as number,
      }));

    const agingTasks = activeTasks
      .filter((t) => !doneColumnIds.has(t.columnId) && now - t.columnEnteredAt.getTime() >= staleMs)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        columnTitle: columnMap.get(t.columnId)?.title ?? '',
        hoursInColumn: Math.round((now - t.columnEnteredAt.getTime()) / 3600000),
        assignee: t.assignee,
      }))
      .sort((a, b) => b.hoursInColumn - a.hoursInColumn);

    const overdueTasks = activeTasks
      .filter((t) => !doneColumnIds.has(t.columnId) && t.dueDate && t.dueDate.getTime() < now)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
        columnTitle: columnMap.get(t.columnId)?.title ?? '',
        assignee: t.assignee,
      }));

    const blockedTasks = activeTasks
      .filter((t) => !doneColumnIds.has(t.columnId) && t.blockedBy.length > 0)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        blockers: t.blockedBy.map((b) => b.blockerTask),
      }));

    const activeFocus = activeTasks.flatMap((t) =>
      t.focusSessions.map((s) => ({
        sessionId: s.id,
        taskId: t.id,
        taskTitle: t.title,
        startedAt: s.startedAt,
        targetMinutes: s.targetMinutes,
        user: s.user,
      }))
    );

    const totalFocusSeconds = allTasks.reduce((sum, t) => sum + t.totalFocusSeconds, 0);
    const completedTasks = activeTasks.filter((t) => doneColumnIds.has(t.columnId)).length;
    const completionRate =
      activeTasks.length > 0 ? Math.round((completedTasks / activeTasks.length) * 100) : 0;

    const inProgressActiveTasks = activeTasks.filter((t) => !doneColumnIds.has(t.columnId));
    const avgHoursInStage =
      inProgressActiveTasks.length > 0
        ? Math.round(
            inProgressActiveTasks.reduce(
              (sum, t) => sum + (now - t.columnEnteredAt.getTime()) / 3600000,
              0
            ) / inProgressActiveTasks.length
          )
        : 0;

    const tasksByPriority = { URGENT: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const task of activeTasks) {
      tasksByPriority[task.priority] += 1;
    }

    const leaderboardMap = new Map<
      string,
      { user: (typeof completedSessions)[number]['user']; totalSeconds: number; sessionsCount: number }
    >();
    for (const s of completedSessions) {
      const entry = leaderboardMap.get(s.userId) ?? {
        user: s.user,
        totalSeconds: 0,
        sessionsCount: 0,
      };
      entry.totalSeconds += s.durationSeconds;
      entry.sessionsCount += 1;
      leaderboardMap.set(s.userId, entry);
    }
    const focusLeaderboard = Array.from(leaderboardMap.values()).sort(
      (a, b) => b.totalSeconds - a.totalSeconds
    );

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
      analytics: {
        totalActiveTasks: activeTasks.length,
        completedTasks,
        archivedTasks,
        completionRate,
        avgHoursInStage,
        tasksByColumn,
        tasksByPriority,
        focusLeaderboard,
      },
    };
  },
};
