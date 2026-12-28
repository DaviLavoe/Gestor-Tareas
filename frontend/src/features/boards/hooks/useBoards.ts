import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../../shared/types/api.types';
import { toast } from '../../../shared/hooks/toast.store';
import { boardService } from '../services/board.service';
import type { BoardDetail, BoardSummary, TaskItem } from '../types/board.types';

export function useBoards() {
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [activeBoard, setActiveBoard] = useState<BoardDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingBoard, setLoadingBoard] = useState(false);

  const loadBoards = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await boardService.list();
      setBoards(list);
      setActiveBoardId((curr) => {
        if (curr && list.some((b) => b.id === curr)) return curr;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Error al cargar tableros');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadBoardDetail = useCallback(async (boardId: string, silent = false) => {
    if (!silent) setLoadingBoard(true);
    try {
      const detail = await boardService.getById(boardId);
      setActiveBoard(detail);
    } catch (err) {
      if (!silent) {
        toast.error(err instanceof ApiClientError ? err.message : 'No se pudo abrir el tablero');
      }
      setActiveBoard(null);
    } finally {
      if (!silent) setLoadingBoard(false);
    }
  }, []);

  useEffect(() => {
    void loadBoards();
  }, [loadBoards]);

  useEffect(() => {
    if (activeBoardId) {
      void loadBoardDetail(activeBoardId);
    } else {
      setActiveBoard(null);
    }
  }, [activeBoardId, loadBoardDetail]);

  const createBoard = async (payload: { title: string; description?: string | null }) => {
    try {
      const created = await boardService.create(payload);
      await loadBoards();
      setActiveBoardId(created.id);
      toast.success('Tablero creado');
      return created;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo crear el tablero');
      return null;
    }
  };

  const deleteBoard = async (boardId: string) => {
    try {
      await boardService.remove(boardId);
      toast.success('Tablero eliminado');
      const remaining = boards.filter((b) => b.id !== boardId);
      setBoards(remaining);
      setActiveBoardId((curr) => (curr === boardId ? remaining[0]?.id ?? null : curr));
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo eliminar el tablero');
    }
  };

  const inviteMember = async (email: string, role: 'EDITOR' | 'VIEWER') => {
    if (!activeBoardId) return false;
    try {
      const member = await boardService.inviteMember(activeBoardId, { email, role });
      setActiveBoard((prev) =>
        prev && !prev.members.some((m) => m.userId === member.userId)
          ? { ...prev, members: [...prev.members, member] }
          : prev
      );
      toast.success(`${member.user.name} se unió al tablero`);
      void loadBoards();
      return true;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo invitar al usuario');
      return false;
    }
  };

  const removeMember = async (memberUserId: string) => {
    if (!activeBoardId) return;
    try {
      await boardService.removeMember(activeBoardId, memberUserId);
      setActiveBoard((prev) =>
        prev ? { ...prev, members: prev.members.filter((m) => m.userId !== memberUserId) } : prev
      );
      toast.success('Miembro removido');
      void loadBoards();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo remover al miembro');
    }
  };

  const createColumn = async (title: string) => {
    if (!activeBoardId) return;
    try {
      const col = await boardService.createColumn(activeBoardId, { title });
      setActiveBoard((prev) =>
        prev && !prev.columns.some((c) => c.id === col.id)
          ? { ...prev, columns: [...prev.columns, col] }
          : prev
      );
      toast.success('Columna creada');
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo crear la columna');
    }
  };

  const updateColumn = async (columnId: string, payload: { title?: string; wipLimit?: number | null }) => {
    if (!activeBoardId) return;
    try {
      const updated = await boardService.updateColumn(activeBoardId, columnId, payload);
      setActiveBoard((prev) =>
        prev
          ? { ...prev, columns: prev.columns.map((c) => (c.id === updated.id ? updated : c)) }
          : prev
      );
      toast.success('Columna actualizada');
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo actualizar la columna');
    }
  };

  const deleteColumn = async (columnId: string) => {
    if (!activeBoardId) return;
    try {
      await boardService.deleteColumn(activeBoardId, columnId);
      setActiveBoard((prev) =>
        prev
          ? {
              ...prev,
              columns: prev.columns.filter((c) => c.id !== columnId),
              tasks: prev.tasks.filter((t) => t.columnId !== columnId),
            }
          : prev
      );
      toast.success('Columna eliminada');
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'No se pudo eliminar la columna');
    }
  };

  const updateTasks = useCallback((updater: (prev: TaskItem[]) => TaskItem[]) => {
    setActiveBoard((prev) => (prev ? { ...prev, tasks: updater(prev.tasks) } : prev));
  }, []);

  const reloadBoard = useCallback(
    (silent = true) => {
      if (activeBoardId) void loadBoardDetail(activeBoardId, silent);
    },
    [activeBoardId, loadBoardDetail]
  );

  return {
    boards,
    activeBoardId,
    setActiveBoardId,
    activeBoard,
    setActiveBoard,
    loadingList,
    loadingBoard,
    loadBoards,
    reloadBoard,
    createBoard,
    deleteBoard,
    inviteMember,
    removeMember,
    createColumn,
    updateColumn,
    deleteColumn,
    updateTasks,
  };
}
