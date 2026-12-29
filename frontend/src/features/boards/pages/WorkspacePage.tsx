import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Kanban, Layers3, Menu, Plus, Table2 } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { useThemeStore } from '../../../shared/hooks/theme.store';
import { cn } from '../../../shared/utils/cn';
import { useAuth } from '../../auth/hooks/useAuth';
import { ChangePasswordModal } from '../../auth/components/ChangePasswordModal';
import { FlowRadarDrawer } from '../../focus/components/FlowRadarDrawer';
import { FocusCapsuleBar } from '../../focus/components/FocusCapsuleBar';
import { useFocusSession } from '../../focus/hooks/useFocusSession';
import { exportBoardTasksToCsv } from '../../focus/utils/exportBoardCsv';
import type { NotificationItem } from '../../notifications/types/notification.types';
import { CreateTaskModal } from '../../tasks/components/CreateTaskModal';
import { KanbanBoard } from '../../tasks/components/KanbanBoard';
import { TaskCalendarView } from '../../tasks/components/TaskCalendarView';
import { TaskDetailModal } from '../../tasks/components/TaskDetailModal';
import { TaskFiltersBar } from '../../tasks/components/TaskFiltersBar';
import { TaskTableView } from '../../tasks/components/TaskTableView';
import { useTasks } from '../../tasks/hooks/useTasks';
import { BoardHeader } from '../components/BoardHeader';
import { BoardSidebar } from '../components/BoardSidebar';
import { CommandPaletteModal } from '../components/CommandPaletteModal';
import { CreateBoardModal } from '../components/CreateBoardModal';
import { InviteMemberModal } from '../components/InviteMemberModal';
import { useBoardRealtime } from '../hooks/useBoardRealtime';
import { useBoards } from '../hooks/useBoards';
import type { BoardDetail, BoardViewMode, TaskItem } from '../types/board.types';

export function WorkspacePage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useThemeStore();
  const boardsState = useBoards();
  const { activeBoard, setActiveBoard, reloadBoard } = boardsState;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createBoardOpen, setCreateBoardOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [viewMode, setViewMode] = useState<BoardViewMode>('kanban');
  const [createTaskColumnId, setCreateTaskColumnId] = useState<string | null>(null);
  const [createTaskDueDate, setCreateTaskDueDate] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const handleReloadSilent = useCallback(() => reloadBoard(true), [reloadBoard]);

  const focus = useFocusSession(
    activeBoard,
    user?.id,
    handleReloadSilent,
    boardsState.updateTasks
  );

  const syncBoardUpdater = useCallback(
    (updater: (prev: BoardDetail) => BoardDetail) => {
      setActiveBoard((prev) => (prev ? updater(prev) : prev));
    },
    [setActiveBoard]
  );

  const { onlineUsers, editingMap, emitEditing } = useBoardRealtime(
    activeBoard?.id,
    user?.id,
    syncBoardUpdater,
    handleReloadSilent,
    focus.fetchRadar
  );

  const tasksState = useTasks(
    activeBoard?.id,
    activeBoard?.tasks ?? [],
    boardsState.updateTasks,
    focus.fetchRadar,
    handleReloadSilent
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!user) return null;

  const canEdit = activeBoard ? activeBoard.myRole !== 'VIEWER' : false;
  const isOwner = activeBoard ? activeBoard.myRole === 'OWNER' : false;
  const selectedTask: TaskItem | null =
    selectedTaskId && activeBoard
      ? activeBoard.tasks.find((t) => t.id === selectedTaskId) ?? null
      : null;

  const handleSelectNotification = (item: NotificationItem) => {
    if (item.boardId && item.boardId !== activeBoard?.id) {
      boardsState.setActiveBoardId(item.boardId);
      tasksState.resetFilters();
    }
    if (item.taskId) {
      setSelectedTaskId(item.taskId);
    }
  };

  const handleExportCsv = () => {
    if (activeBoard) exportBoardTasksToCsv(activeBoard);
  };

  const openNewTask = (columnId?: string, dueDate = '') => {
    setCreateTaskDueDate(dueDate);
    setCreateTaskColumnId(columnId ?? activeBoard?.columns[0]?.id ?? null);
  };

  return (
    <div className="h-dvh flex bg-[#F7F6F3] overflow-hidden">
      <BoardSidebar
        user={user}
        boards={boardsState.boards.map((b) =>
          activeBoard && b.id === activeBoard.id
            ? {
                ...b,
                taskCount: activeBoard.tasks.filter((t) => !t.isArchived).length,
                memberCount: activeBoard.members.length,
              }
            : b
        )}
        activeBoardId={boardsState.activeBoardId}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectBoard={(id) => {
          boardsState.setActiveBoardId(id);
          tasksState.resetFilters();
        }}
        onOpenCreate={() => setCreateBoardOpen(true)}
        onDeleteBoard={(id) => void boardsState.deleteBoard(id)}
        onChangePassword={() => setChangePasswordOpen(true)}
        onLogout={logout}
      />

      <main className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
        {boardsState.loadingList || boardsState.loadingBoard ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-sm text-[#64635E]">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#0F766E] border-t-transparent" />
            Cargando espacio de trabajo…
          </div>
        ) : !activeBoard ? (
          <div className="flex-1 flex flex-col">
            <div className="lg:hidden px-4 h-14 border-b border-[#E6E4DF] bg-white flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir tableros"
                className="h-9 w-9 -ml-1 rounded-lg flex items-center justify-center text-[#161614] hover:bg-[#F0EFEA]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-display font-bold text-base">Kinetik</span>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                icon={<Layers3 className="h-6 w-6" />}
                title="Crea tu primer tablero Kanban"
                description="Organiza tareas con drag & drop, colabora en tiempo real y activa cápsulas de enfoque con métricas de flujo."
                action={
                  <Button onClick={() => setCreateBoardOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Crear tablero
                  </Button>
                }
              />
            </div>
          </div>
        ) : (
          <>
            <BoardHeader
              board={activeBoard}
              onlineUsers={onlineUsers}
              alertCount={focus.alertCount}
              canEdit={canEdit}
              viewMode={viewMode}
              theme={theme}
              onChangeView={setViewMode}
              onToggleTheme={toggleTheme}
              onOpenCommandPalette={() => setPaletteOpen(true)}
              onSelectNotification={handleSelectNotification}
              onOpenMenu={() => setMobileMenuOpen(true)}
              onOpenRadar={focus.openRadar}
              onOpenInvite={() => setInviteOpen(true)}
              onOpenNewTask={() => openNewTask()}
            />

            {/* Mobile View Switcher */}
            <div className="sm:hidden px-3.5 py-2 border-b border-[#E6E4DF] bg-white flex items-center gap-1">
              {(
                [
                  { id: 'kanban', label: 'Kanban', icon: <Kanban className="h-3.5 w-3.5" /> },
                  {
                    id: 'calendar',
                    label: 'Calendario',
                    icon: <CalendarDays className="h-3.5 w-3.5" />,
                  },
                  { id: 'table', label: 'Tabla', icon: <Table2 className="h-3.5 w-3.5" /> },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={cn(
                    'flex-1 h-8 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer',
                    viewMode === tab.id
                      ? 'bg-[#0F766E]/10 text-[#0F766E]'
                      : 'text-[#64635E]'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            <TaskFiltersBar
              filters={tasksState.filters}
              onChange={tasksState.setFilters}
              onReset={tasksState.resetFilters}
              hasActiveFilters={tasksState.hasActiveFilters}
              members={activeBoard.members}
              labels={activeBoard.labels}
              totalCount={
                tasksState.filters.showArchived ? activeBoard.tasks.length : tasksState.activeCount
              }
              visibleCount={tasksState.filteredTasks.length}
              archivedCount={tasksState.archivedCount}
            />

            {viewMode === 'kanban' ? (
              <KanbanBoard
                boardId={activeBoard.id}
                columns={activeBoard.columns}
                allTasks={activeBoard.tasks}
                visibleTasks={tasksState.filteredTasks}
                canEdit={canEdit}
                editingMap={editingMap}
                onTasksChange={boardsState.updateTasks}
                onReorderColumns={boardsState.reorderColumns}
                onArchiveCompleted={() => void tasksState.archiveCompleted()}
                onReload={handleReloadSilent}
                onAfterMove={focus.fetchRadar}
                onAddTask={(columnId) => openNewTask(columnId)}
                onOpenTask={(task) => setSelectedTaskId(task.id)}
                onCreateColumn={boardsState.createColumn}
                onUpdateColumn={(colId, payload) => void boardsState.updateColumn(colId, payload)}
                onDeleteColumn={(colId) => void boardsState.deleteColumn(colId)}
              />
            ) : viewMode === 'calendar' ? (
              <TaskCalendarView
                columns={activeBoard.columns}
                tasks={tasksState.filteredTasks}
                canEdit={canEdit}
                onOpenTask={(task) => setSelectedTaskId(task.id)}
                onCreateOnDate={(isoDate) => openNewTask(activeBoard.columns[0]?.id, isoDate)}
              />
            ) : (
              <TaskTableView
                columns={activeBoard.columns}
                tasks={tasksState.filteredTasks}
                canEdit={canEdit}
                onOpenTask={(task) => setSelectedTaskId(task.id)}
                onUpdateTask={tasksState.updateTask}
              />
            )}
          </>
        )}
      </main>

      <CreateBoardModal
        open={createBoardOpen}
        onClose={() => setCreateBoardOpen(false)}
        onSubmit={boardsState.createBoard}
      />

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        boards={boardsState.boards}
        tasks={activeBoard?.tasks ?? []}
        theme={theme}
        showArchived={tasksState.filters.showArchived}
        canEdit={canEdit}
        hasActiveBoard={Boolean(activeBoard)}
        onNewTask={() => openNewTask()}
        onNewBoard={() => setCreateBoardOpen(true)}
        onChangeView={setViewMode}
        onToggleTheme={toggleTheme}
        onOpenRadar={focus.openRadar}
        onExportCsv={handleExportCsv}
        onToggleArchived={() =>
          tasksState.setFilters((prev) => ({ ...prev, showArchived: !prev.showArchived }))
        }
        onChangePassword={() => setChangePasswordOpen(true)}
        onSelectBoard={(id) => {
          boardsState.setActiveBoardId(id);
          tasksState.resetFilters();
        }}
        onSelectTask={(taskId) => setSelectedTaskId(taskId)}
      />

      <ChangePasswordModal
        open={changePasswordOpen}
        email={user.email}
        onClose={() => setChangePasswordOpen(false)}
      />

      {activeBoard ? (
        <>
          <InviteMemberModal
            open={inviteOpen}
            onClose={() => setInviteOpen(false)}
            board={activeBoard}
            onInvite={boardsState.inviteMember}
            onUpdateRole={boardsState.updateMemberRole}
            onRemove={boardsState.removeMember}
          />

          <CreateTaskModal
            open={Boolean(createTaskColumnId)}
            onClose={() => {
              setCreateTaskColumnId(null);
              setCreateTaskDueDate('');
            }}
            columns={activeBoard.columns}
            defaultColumnId={createTaskColumnId ?? activeBoard.columns[0]?.id ?? ''}
            defaultDueDate={createTaskDueDate}
            members={activeBoard.members}
            onSubmit={tasksState.createTask}
          />

          <TaskDetailModal
            task={selectedTask}
            boardId={activeBoard.id}
            onClose={() => setSelectedTaskId(null)}
            columns={activeBoard.columns}
            allTasks={activeBoard.tasks}
            members={activeBoard.members}
            boardLabels={activeBoard.labels}
            currentUserId={user.id}
            canEdit={canEdit}
            isOwner={isOwner}
            onSave={tasksState.updateTask}
            onDelete={tasksState.deleteTask}
            onAddDependency={tasksState.addDependency}
            onRemoveDependency={tasksState.removeDependency}
            onCreateSubtask={tasksState.createSubtask}
            onToggleSubtask={tasksState.toggleSubtask}
            onDeleteSubtask={tasksState.deleteSubtask}
            onAddLabel={tasksState.addTaskLabel}
            onRemoveLabel={tasksState.removeTaskLabel}
            onCreateBoardLabel={boardsState.createLabel}
            onStartFocus={focus.startFocus}
            onStopFocus={focus.stopFocus}
            onEditingState={emitEditing}
          />

          <FlowRadarDrawer
            open={focus.radarOpen}
            onClose={() => focus.setRadarOpen(false)}
            radar={focus.radar}
            loading={focus.radarLoading}
            onRefresh={() => void focus.fetchRadar()}
            onExportCsv={handleExportCsv}
            onSelectTask={(taskId) => setSelectedTaskId(taskId)}
          />
        </>
      ) : null}

      <FocusCapsuleBar
        task={focus.activeTask}
        session={focus.activeSession}
        elapsedSeconds={focus.elapsedSeconds}
        onStop={(taskId) => void focus.stopFocus(taskId)}
        onOpenTask={(task) => setSelectedTaskId(task.id)}
      />
    </div>
  );
}
