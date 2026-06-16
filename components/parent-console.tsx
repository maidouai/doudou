"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { DashboardSnapshot, Task, TaskCategory } from "../lib/types";

type TaskFormState = {
  title: string;
  description: string;
  category: TaskCategory;
  subject: string;
  isRequired: boolean;
  isHighlightedForVoice: boolean;
  displayOrder: number;
  dueDate: string;
};

function createBlankForm(snapshot: DashboardSnapshot): TaskFormState {
  return {
    title: "",
    description: "",
    category: "homework",
    subject: "",
    isRequired: true,
    isHighlightedForVoice: false,
    displayOrder: snapshot.tasks.length + 1,
    dueDate: snapshot.today
  };
}

async function fetchSnapshot() {
  const response = await fetch("/api/overview", {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("无法获取最新数据。");
  }

  return (await response.json()) as DashboardSnapshot;
}

export function ParentConsole({
  initialSnapshot
}: {
  initialSnapshot: DashboardSnapshot;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [form, setForm] = useState(() => createBlankForm(initialSnapshot));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  async function refreshSnapshot() {
    const nextSnapshot = await fetchSnapshot();
    setSnapshot(nextSnapshot);
    setForm((current) =>
      editingId ? current : createBlankForm(nextSnapshot)
    );
    return nextSnapshot;
  }

  function loadTask(task: Task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      category: task.category,
      subject: task.subject,
      isRequired: task.isRequired,
      isHighlightedForVoice: task.isHighlightedForVoice,
      displayOrder: task.displayOrder,
      dueDate: task.dueDate
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!form.title.trim()) {
      setMessage("请先填写任务标题。");
      return;
    }

    startTransition(() => {
      void (async () => {
        const url = editingId ? `/api/tasks/${editingId}` : "/api/tasks";
        const method = editingId ? "PATCH" : "POST";
        const response = await fetch(url, {
          method,
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(form)
        });

        if (!response.ok) {
          setMessage("保存失败，请稍后再试。");
          return;
        }

        const nextSnapshot = await fetchSnapshot();
        setSnapshot(nextSnapshot);
        setEditingId(null);
        setForm(createBlankForm(nextSnapshot));
        setMessage(editingId ? "任务已更新。" : "新任务已添加。");
      })();
    });
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`确认删除“${task.title}”？`)) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const response = await fetch(`/api/tasks/${task.id}`, {
          method: "DELETE"
        });

        if (!response.ok) {
          setMessage("删除失败，请稍后再试。");
          return;
        }

        const nextSnapshot = await refreshSnapshot();
        if (editingId === task.id) {
          setEditingId(null);
          setForm(createBlankForm(nextSnapshot));
        }
        setMessage("任务已删除。");
      })();
    });
  }

  async function handleBroadcastSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const formData = new FormData(event.currentTarget);

    startTransition(() => {
      void (async () => {
        const response = await fetch("/api/settings/broadcast", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            enabled: formData.get("enabled") === "on",
            timeOfDay: formData.get("timeOfDay"),
            voiceTemplate: formData.get("voiceTemplate")
          })
        });

        if (!response.ok) {
          setMessage("播报设置保存失败。");
          return;
        }

        await refreshSnapshot();
        setMessage("播报设置已更新。");
      })();
    });
  }

  return (
    <main className="page-shell parent-mode">
      <section className="hero-panel compact">
        <div>
          <p className="eyebrow">家长管理台</p>
          <h1>维护今天的任务和播报设置。</h1>
          <p className="hero-subtitle">
            第一版先保证录入稳定，自动抓取钉钉和智能加练已经记录在需求文档里。
          </p>
        </div>
        <div className="hero-actions">
          <Link className="ghost-button" href="/">
            返回 Pad 看板
          </Link>
        </div>
      </section>

      {message ? <p className="status-banner">{message}</p> : null}

      <section className="parent-grid">
        <article className="parent-card">
          <div className="section-heading">
            <p className="eyebrow">任务录入</p>
            <h2>{editingId ? "编辑任务" : "新增任务"}</h2>
          </div>
          <form className="task-form" onSubmit={handleSubmit}>
            <label>
              任务标题
              <input
                required
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value
                  }))
                }
              />
            </label>

            <label>
              详细说明
              <textarea
                rows={4}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value
                  }))
                }
              />
            </label>

            <div className="form-row">
              <label>
                类型
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as TaskCategory
                    }))
                  }
                >
                  <option value="homework">作业</option>
                  <option value="notice">通知</option>
                  <option value="extra">补充任务</option>
                </select>
              </label>

              <label>
                学科
                <input
                  placeholder="如：语文"
                  value={form.subject}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      subject: event.target.value
                    }))
                  }
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                日期
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      dueDate: event.target.value
                    }))
                  }
                />
              </label>

              <label>
                排序
                <input
                  min={1}
                  type="number"
                  value={form.displayOrder}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      displayOrder: Number(event.target.value)
                    }))
                  }
                />
              </label>
            </div>

            <div className="toggle-row">
              <label className="toggle-field">
                <input
                  checked={form.isRequired}
                  type="checkbox"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isRequired: event.target.checked
                    }))
                  }
                />
                <span>标记为必做</span>
              </label>

              <label className="toggle-field">
                <input
                  checked={form.isHighlightedForVoice}
                  type="checkbox"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isHighlightedForVoice: event.target.checked
                    }))
                  }
                />
                <span>语音重点提醒</span>
              </label>
            </div>

            <div className="button-row">
              <button className="primary-button" disabled={isPending} type="submit">
                {editingId ? "保存修改" : "添加任务"}
              </button>
              <button
                className="ghost-button"
                disabled={isPending}
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(createBlankForm(snapshot));
                }}
              >
                清空表单
              </button>
            </div>
          </form>
        </article>

        <article className="parent-card">
          <div className="section-heading">
            <p className="eyebrow">今日任务</p>
            <h2>当前列表</h2>
          </div>
          <div className="card-stack tight">
            {snapshot.tasks.length === 0 ? (
              <div className="empty-card">今天还没有任务，先添加第一条吧。</div>
            ) : (
              snapshot.tasks.map((task) => (
                <article className="manage-card" key={task.id}>
                  <div>
                    <div className="task-meta">
                      <span className={`task-tag ${task.category}`}>
                        {task.category === "notice"
                          ? "通知"
                          : task.category === "extra"
                            ? "补充任务"
                            : "作业"}
                      </span>
                      <span>{task.status === "done" ? "已完成" : "未完成"}</span>
                    </div>
                    <h3>{task.title}</h3>
                    <p>{task.description || "暂无说明"}</p>
                  </div>
                  <div className="manage-actions">
                    <button
                      className="ghost-button small"
                      type="button"
                      onClick={() => loadTask(task)}
                    >
                      编辑
                    </button>
                    <button
                      className="tiny-action"
                      type="button"
                      onClick={() => handleDelete(task)}
                    >
                      删除
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </article>
      </section>

      <section className="parent-card">
        <div className="section-heading">
          <p className="eyebrow">语音播报</p>
          <h2>自动提醒设置</h2>
        </div>
        <form className="task-form" onSubmit={handleBroadcastSave}>
          <div className="toggle-row">
            <label className="toggle-field">
              <input
                defaultChecked={snapshot.broadcastSetting.enabled}
                name="enabled"
                type="checkbox"
              />
              <span>启用固定时间自动播报</span>
            </label>
          </div>

          <div className="form-row">
            <label>
              播报时间
              <input
                defaultValue={snapshot.broadcastSetting.timeOfDay}
                name="timeOfDay"
                type="time"
              />
            </label>
          </div>

          <label>
            播报模板
            <textarea
              defaultValue={snapshot.broadcastSetting.voiceTemplate}
              name="voiceTemplate"
              rows={4}
            />
          </label>
          <p className="field-note">
            可用变量：{"{{count}}"}、{"{{homework}}"}、{"{{notices}}"}
          </p>

          <div className="button-row">
            <button className="primary-button" disabled={isPending} type="submit">
              保存播报设置
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
