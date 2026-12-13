"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: "BACKLOG" | "IN_PROGRESS" | "REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "BUG";
  tag: string;
  sprint: string;
  dueDate: string | null;
  assigneeInitials: string;
  checklistJson: Array<{ id: string; text: string; done: boolean }> | null;
}

const COLUMNS: Array<{
  key: TaskItem["status"];
  label: string;
  dotColor: string;
}> = [
  { key: "BACKLOG", label: "Backlog", dotColor: "bg-outline" },
  { key: "IN_PROGRESS", label: "In Progress", dotColor: "bg-electric-indigo" },
  { key: "REVIEW", label: "Client Review", dotColor: "bg-amber-accent" },
  { key: "DONE", label: "Done", dotColor: "bg-emerald-accent" },
];

export interface AssigneeOption {
  id: string;
  name: string;
  avatarInitials: string;
  role: string;
}

export function KanbanBoardClient({
  projectId,
  initialTasks,
  assignees = [],
  canEdit,
}: {
  projectId: string;
  initialTasks: TaskItem[];
  assignees?: AssigneeOption[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [sprintFilter, setSprintFilter] = useState("ALL");
  const [collapsedSprints, setCollapsedSprints] = useState<
    Record<string, boolean>
  >({});
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>(
    {}
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<TaskItem["priority"]>("MEDIUM");
  const [newTag, setNewTag] = useState("Frontend");
  const [newSprint, setNewSprint] = useState("Sprint 1");
  const [newAssigneeInitials, setNewAssigneeInitials] = useState(
    assignees[0]?.avatarInitials || "AD"
  );
  const [newDueDate, setNewDueDate] = useState("");
  const [newStatus, setNewStatus] = useState<TaskItem["status"]>("BACKLOG");

  const uniqueSprints = Array.from(
    new Set(tasks.map((t) => t.sprint || "Sprint 1"))
  ).sort();

  const filtered = tasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchPriority =
      priorityFilter === "ALL" || t.priority === priorityFilter;
    const matchSprint =
      sprintFilter === "ALL" || (t.sprint || "Sprint 1") === sprintFilter;
    return matchSearch && matchPriority && matchSprint;
  });

  const doneCount = tasks.filter((t) => t.status === "DONE").length;
  const progress =
    tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  function toggleSprintCollapse(sprintName: string) {
    setCollapsedSprints((prev) => ({
      ...prev,
      [sprintName]: !prev[sprintName],
    }));
  }

  async function moveTask(taskId: string, newCol: TaskItem["status"]) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newCol } : t))
    );
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newCol }),
    });
    router.refresh();
  }

  function openCreateTask() {
    setEditingTaskId(null);
    setNewTitle("");
    setNewDescription("");
    setNewPriority("MEDIUM");
    setNewTag("Frontend");
    setNewSprint(
      sprintFilter !== "ALL"
        ? sprintFilter
        : uniqueSprints[uniqueSprints.length - 1] || "Sprint 1"
    );
    setNewAssigneeInitials(assignees[0]?.avatarInitials || "AD");
    setNewDueDate("");
    setNewStatus("BACKLOG");
    setModalOpen(true);
  }

  function openEditTask(t: TaskItem) {
    setEditingTaskId(t.id);
    setNewTitle(t.title);
    setNewDescription(t.description || "");
    setNewPriority(t.priority);
    setNewTag(t.tag);
    setNewSprint(t.sprint || "Sprint 1");
    setNewAssigneeInitials(t.assigneeInitials || assignees[0]?.avatarInitials || "AD");
    setNewDueDate(t.dueDate ? t.dueDate.slice(0, 10) : "");
    setNewStatus(t.status);
    setModalOpen(true);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle) return;
    if (editingTaskId) {
      const res = await fetch(`/api/tasks/${editingTaskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          description: newDescription.trim() || null,
          priority: newPriority,
          tag: newTag,
          sprint: newSprint.trim() || "Sprint 1",
          assigneeInitials: newAssigneeInitials,
          status: newStatus,
          dueDate: newDueDate || undefined,
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTaskId ? updated : t))
        );
        setModalOpen(false);
        router.refresh();
      }
      return;
    }

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        title: newTitle,
        description: newDescription.trim() || null,
        priority: newPriority,
        tag: newTag,
        sprint: newSprint.trim() || "Sprint 1",
        assigneeInitials: newAssigneeInitials,
        status: newStatus,
        dueDate: newDueDate || null,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setTasks((prev) => [...prev, created]);
      setNewTitle("");
      setModalOpen(false);
      router.refresh();
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!window.confirm("Delete this task?")) return;
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    router.refresh();
  }

  const renderTaskCard = (task: TaskItem, colIdx: number) => {
    const checklist = Array.isArray(task.checklistJson)
      ? task.checklistJson
      : [];
    const doneSub = checklist.filter((c) => c.done).length;
    const priorityColor =
      task.priority === "HIGH" || task.priority === "BUG"
        ? "text-on-rose-container"
        : task.priority === "MEDIUM"
        ? "text-on-amber-container"
        : "text-on-surface-variant";

    return (
      <article
        key={task.id}
        className="bg-surface-container border border-outline-variant rounded p-4 flex flex-col gap-2.5 hover:border-electric-indigo transition-colors"
      >
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container">
              {task.tag}
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface-variant truncate">
              {task.sprint || "Sprint 1"}
            </span>
          </div>
          <span className={`text-[11px] font-medium shrink-0 ${priorityColor}`}>
            {task.priority}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-on-surface">
            {task.title}
          </h3>
          {canEdit && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title="Edit task"
                onClick={() => openEditTask(task)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  edit
                </span>
              </button>
              <button
                type="button"
                title="Delete task"
                onClick={() => handleDeleteTask(task.id)}
                className="text-on-surface-variant hover:text-on-rose-container"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  delete
                </span>
              </button>
            </div>
          )}
        </div>

        {task.description && (
          <div className="rounded bg-surface-container-low border border-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() =>
                setExpandedNotes((prev) => ({
                  ...prev,
                  [task.id]: !prev[task.id],
                }))
              }
              className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-medium text-on-surface-variant hover:text-on-surface"
            >
              <span className="inline-flex items-center gap-1">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "13px" }}
                >
                  sticky_note_2
                </span>
                <span>Note</span>
              </span>
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "14px" }}
              >
                {expandedNotes[task.id] ? "expand_more" : "chevron_right"}
              </span>
            </button>
            {expandedNotes[task.id] && (
              <p className="px-2.5 pb-2 pt-1 text-xs text-on-surface-variant whitespace-pre-line border-t border-outline-variant/60">
                {task.description}
              </p>
            )}
          </div>
        )}

        <footer className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
          <div className="flex items-center gap-2 text-on-surface-variant font-mono text-xs tabular-nums">
            {checklist.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  checklist
                </span>
                {doneSub}/{checklist.length}
              </span>
            )}
            {task.dueDate && (
              <span>
                {new Date(task.dueDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "2-digit",
                })}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {canEdit && colIdx > 0 && (
              <button
                type="button"
                title="Move Left"
                onClick={() => moveTask(task.id, COLUMNS[colIdx - 1].key)}
                className="w-6 h-6 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  chevron_left
                </span>
              </button>
            )}
            {canEdit && colIdx < COLUMNS.length - 1 && (
              <button
                type="button"
                title="Move Right"
                onClick={() => moveTask(task.id, COLUMNS[colIdx + 1].key)}
                className="w-6 h-6 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "14px" }}
                >
                  chevron_right
                </span>
              </button>
            )}
            <div
              title={
                assignees.find(
                  (a) => a.avatarInitials === task.assigneeInitials
                )?.name || task.assigneeInitials
              }
              className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-[11px] font-medium"
            >
              {task.assigneeInitials}
            </div>
          </div>
        </footer>
      </article>
    );
  };

  return (
    <>
      {/* Sub-toolbar */}
      <section className="flex flex-wrap items-center justify-between gap-4 bg-surface-container border border-outline-variant rounded-md p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-on-surface-variant absolute left-3 pointer-events-none"
              style={{ fontSize: "16px" }}
            >
              filter_list
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="h-9 pl-9 pr-3 w-48 rounded bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-on-surface-variant text-[13px] focus:outline-none focus:border-electric-indigo"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-on-surface text-[13px] font-medium focus:outline-none focus:border-electric-indigo"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="BUG">Bug</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>
          <select
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-on-surface text-[13px] font-medium focus:outline-none focus:border-electric-indigo"
          >
            <option value="ALL">All Sprints</option>
            {uniqueSprints.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-36 h-2 rounded-full bg-surface-container-lowest overflow-hidden">
              <div
                className="h-full bg-electric-indigo rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-mono text-xs text-on-surface tabular-nums">
              {progress}% Completed
            </span>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={openCreateTask}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-primary text-on-primary hover:bg-electric-indigo text-[13px] font-medium"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: "18px" }}
              >
                add
              </span>
              <span>Add Task</span>
            </button>
          )}
        </div>
      </section>

      {/* 4-Column Kanban Board */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col, colIdx) => {
          const colTasks = filtered.filter((t) => t.status === col.key);

          // Group DONE tasks by Sprint so completed sprints can be collapsed
          const doneSprints =
            col.key === "DONE"
              ? Array.from(
                  new Set(colTasks.map((t) => t.sprint || "Sprint 1"))
                ).sort()
              : [];

          return (
            <div
              key={col.key}
              className="bg-surface-container-low border border-outline-variant rounded-md p-4 flex flex-col gap-2.5"
            >
              <header className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                  <h2 className="text-[15px] font-semibold text-on-surface">
                    {col.label}
                  </h2>
                </div>
                <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-medium tabular-nums">
                  {colTasks.length}
                </span>
              </header>

              {col.key === "DONE" ? (
                <div className="flex flex-col gap-2.5">
                  {doneSprints.map((sprintName) => {
                    const sprintTasks = colTasks.filter(
                      (t) => (t.sprint || "Sprint 1") === sprintName
                    );
                    const isCollapsed = Boolean(collapsedSprints[sprintName]);
                    return (
                      <div
                        key={sprintName}
                        className="rounded border border-outline-variant bg-surface-container-lowest/60 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSprintCollapse(sprintName)}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 bg-surface-container-low hover:bg-surface-container text-left transition-colors"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="material-symbols-outlined text-emerald-accent"
                              style={{ fontSize: "16px" }}
                            >
                              {isCollapsed ? "chevron_right" : "expand_more"}
                            </span>
                            <span className="font-mono text-xs font-semibold text-on-surface truncate">
                              {sprintName}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-emerald-container text-on-emerald-container shrink-0">
                            {sprintTasks.length} done
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="p-2 flex flex-col gap-2">
                            {sprintTasks.map((task) =>
                              renderTaskCard(task, colIdx)
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                colTasks.map((task) => renderTaskCard(task, colIdx))
              )}
            </div>
          );
        })}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-surface-container border border-outline-variant rounded-md p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {editingTaskId ? "Edit Kanban Task" : "Add Kanban Task"}
            </h2>
            <form onSubmit={handleAddTask} className="flex flex-col gap-3">
              <input
                required
                placeholder="Task title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <textarea
                rows={3}
                placeholder="Task note (optional)..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="p-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as TaskItem["status"])
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="BACKLOG">Backlog</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REVIEW">Client Review</option>
                  <option value="DONE">Done</option>
                </select>
                <select
                  value={newPriority}
                  onChange={(e) =>
                    setNewPriority(e.target.value as TaskItem["priority"])
                  }
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="BUG">Bug</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Tag (Frontend, API...)"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                />
                <input
                  list="sprint-suggestions"
                  placeholder="Sprint (e.g. Sprint 1)"
                  value={newSprint}
                  onChange={(e) => setNewSprint(e.target.value)}
                  className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm font-mono text-on-surface"
                />
                <datalist id="sprint-suggestions">
                  {uniqueSprints.map((sp) => (
                    <option key={sp} value={sp} />
                  ))}
                  <option value="Sprint 1" />
                  <option value="Sprint 2" />
                  <option value="Sprint 3" />
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">
                    Assign To
                  </label>
                  <select
                    value={newAssigneeInitials}
                    onChange={(e) => setNewAssigneeInitials(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  >
                    {assignees.map((a) => (
                      <option key={a.id} value={a.avatarInitials}>
                        {a.name} ({a.avatarInitials})
                      </option>
                    ))}
                    {assignees.length === 0 && (
                      <option value={newAssigneeInitials}>
                        {newAssigneeInitials}
                      </option>
                    )}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-on-surface-variant">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="h-9 px-3 rounded bg-surface-container-lowest border border-outline-variant text-sm text-on-surface"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded bg-surface-container-high text-sm text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-medium"
                >
                  {editingTaskId ? "Update Task" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
