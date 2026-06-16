"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { BroadcastSetting, DashboardSnapshot, Task } from "../lib/types";

function formatDateLabel(date: string) {
  const value = new Date(`${date}T00:00:00`);

  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(value);
}

const DAILY_LINES = [
  "今日暗号：先搞定一项，快乐就会显示进度。",
  "豆豆今天主打一个稳：先写最简单的那项。",
  "不用一口气很厉害，先开始就已经很厉害。",
  "作业排队来，豆豆一个一个点名。",
  "小手一动，进度条就会乖乖往前走。",
  "今天的任务很懂事，做完一项少一项。",
  "先把第一项拿下，后面的就会变轻一点。"
];

function getDailyLine(date: string) {
  const dayValue = date.replace(/-/g, "");
  const index = Number(dayValue) % DAILY_LINES.length;

  return DAILY_LINES[index];
}

function buildBroadcastText(tasks: Task[], broadcastSetting: BroadcastSetting) {
  const pendingTasks = tasks.filter((task) => task.status === "pending");
  const homeworkTasks = pendingTasks.filter((task) => task.category !== "notice");
  const notices = pendingTasks.filter(
    (task) => task.category === "notice" && task.isHighlightedForVoice
  );

  const values: Record<string, string> = {
    count: String(pendingTasks.length),
    homework: homeworkTasks.map((task) => task.title).join("、") || "没有待完成作业",
    notices: notices.map((task) => task.title).join("、") || "今天没有重点提醒"
  };

  return broadcastSetting.voiceTemplate.replace(
    /\{\{\s*(count|homework|notices)\s*\}\}/g,
    (_, key: string) => values[key] ?? ""
  );
}

async function fetchSnapshot() {
  const response = await fetch("/api/overview", {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("无法获取最新任务。");
  }

  return (await response.json()) as DashboardSnapshot;
}

export function TaskBoard({
  initialSnapshot
}: {
  initialSnapshot: DashboardSnapshot;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const homeworkTasks = snapshot.tasks.filter((task) => task.category !== "notice");
  const noticeTasks = snapshot.tasks.filter((task) => task.category === "notice");
  const doneCount = snapshot.tasks.filter((task) => task.status === "done").length;
  const totalCount = snapshot.tasks.length;
  const pendingCount = totalCount - doneCount;
  const requiredCount = snapshot.tasks.filter(
    (task) => task.status === "pending" && task.isRequired
  ).length;
  const dailyLine = getDailyLine(snapshot.today);

  const speakTasks = useEffectEvent((mode: "manual" | "auto") => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setNotice("当前设备不支持语音播报。");
      return;
    }

    if (mode === "auto") {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;

      if (!snapshot.broadcastSetting.enabled) {
        return;
      }

      if (currentTime !== snapshot.broadcastSetting.timeOfDay) {
        return;
      }

      const broadcastKey = `doudou-broadcast-${snapshot.today}-${currentTime}`;

      if (window.localStorage.getItem(broadcastKey)) {
        return;
      }

      window.localStorage.setItem(broadcastKey, "1");
    }

    const speechText = buildBroadcastText(
      snapshot.tasks,
      snapshot.broadcastSetting
    );

    if (!speechText.trim()) {
      setNotice("今天还没有可以播报的任务。");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = "zh-CN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    setNotice(mode === "manual" ? "正在播报今天的安排。" : "已按计划自动播报。");
  });

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      speakTasks("auto");
    }, 30_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [speakTasks]);

  async function refreshSnapshot() {
    try {
      const nextSnapshot = await fetchSnapshot();
      setSnapshot(nextSnapshot);
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "更新任务时发生了未知错误。"
      );
    }
  }

  async function handleToggle(task: Task) {
    const nextStatus = task.status === "done" ? "pending" : "done";

    setSnapshot((current) => ({
      ...current,
      tasks: current.tasks.map((item) =>
        item.id === task.id
          ? {
              ...item,
              status: nextStatus,
              completedAt:
                nextStatus === "done" ? new Date().toISOString() : null
            }
          : item
      )
    }));

    startTransition(() => {
      void (async () => {
        const response = await fetch(`/api/tasks/${task.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            status: nextStatus
          })
        });

        if (!response.ok) {
          setNotice("保存失败，已经恢复最新数据。");
        }

        await refreshSnapshot();
      })();
    });
  }

  return (
    <main className="page-shell">
      <section className="daily-card">
        <div className="daily-copy" aria-label="今日豆豆一句话">
          <p>今日豆豆一句话</p>
          <h1>{dailyLine}</h1>
          <span>
            {totalCount === 0
              ? "今天还没有任务，先等家长放进来。"
              : doneCount === totalCount
                ? "今日清单已完成，豆豆可以收工啦。"
                : "先挑一项开始，今天就会轻一点。"}
          </span>
        </div>
        <div className="daily-actions">
          <button
            className="primary-button compact"
            type="button"
            onClick={() => speakTasks("manual")}
          >
            播报任务
          </button>
          <Link className="ghost-button compact" href="/parent">
            家长管理
          </Link>
        </div>
      </section>

      <section className="overview-ribbon">
        <article className="info-card date-card">
          <span>今天</span>
          <strong>{formatDateLabel(snapshot.today)}</strong>
          <small>豆豆今天的学习安排</small>
        </article>
        <article className="info-card todo">
          <span>待完成</span>
          <strong>{pendingCount}</strong>
          <small>{requiredCount} 项必做</small>
        </article>
        <article className="info-card done">
          <span>已完成</span>
          <strong>{doneCount}</strong>
          <small>{totalCount === 0 ? "还没开始" : `共 ${totalCount} 项`}</small>
        </article>
        <article className="info-card notice-count">
          <span>老师通知</span>
          <strong>{noticeTasks.length}</strong>
          <small>重点事项</small>
        </article>
        <div className="progress-card">
          <div className="progress-header compact">
            <h2>完成进度</h2>
            <span>
              {doneCount}/{totalCount || 0}
            </span>
          </div>
          <div className="progress-track compact" aria-hidden="true">
            <div
              className="progress-fill"
              style={{
                width: `${totalCount === 0 ? 0 : (doneCount / totalCount) * 100}%`
              }}
            />
          </div>
          <p>
            {totalCount === 0
              ? "今天还没有录入任务。"
              : doneCount === totalCount
                ? "今天的任务已经全部完成啦。"
                : "完成一项就回来打一个勾。"}
          </p>
        </div>
      </section>

      {notice ? <p className="status-banner compact">{notice}</p> : null}

      <section className="board-grid">
        <article className="board-column">
          <div className="section-heading compact">
            <p className="eyebrow">作业与加练</p>
            <h2>今天要完成</h2>
          </div>
          <div className="card-stack">
            {homeworkTasks.length === 0 ? (
              <div className="empty-card">
                现在还没有作业，家长可以先去管理页录入今天的任务。
              </div>
            ) : (
              homeworkTasks.map((task) => (
                <article className="task-card compact" key={task.id}>
                  <button
                    aria-label={task.status === "done" ? "取消完成" : "标记完成"}
                    className={`check-button ${task.status === "done" ? "is-done" : ""}`}
                    disabled={isPending}
                    type="button"
                    onClick={() => handleToggle(task)}
                  >
                    {task.status === "done" ? "已完成" : "打勾"}
                  </button>
                  <div className="task-copy">
                    <div className="task-meta">
                      <span className={`task-tag ${task.category}`}>
                        {task.category === "extra" ? "补充任务" : "作业"}
                      </span>
                      {task.subject ? <span>{task.subject}</span> : null}
                      {task.isRequired ? <span>必做</span> : <span>选做</span>}
                    </div>
                    <h3>{task.title}</h3>
                    {task.description ? <p>{task.description}</p> : null}
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        <article className="board-column">
          <div className="section-heading compact">
            <p className="eyebrow">老师提醒</p>
            <h2>今天要记得</h2>
          </div>
          <div className="card-stack">
            {noticeTasks.length === 0 ? (
              <div className="empty-card">今天暂时没有老师通知。</div>
            ) : (
              noticeTasks.map((task) => (
                <article className="notice-card compact" key={task.id}>
                  <div className="task-copy">
                    <div className="task-meta">
                      <span className="task-tag notice">通知</span>
                      {task.isHighlightedForVoice ? <span>重点播报</span> : null}
                    </div>
                    <h3>{task.title}</h3>
                    {task.description ? <p>{task.description}</p> : null}
                  </div>
                  <button
                    className={`tiny-action ${task.status === "done" ? "is-done" : ""}`}
                    disabled={isPending}
                    type="button"
                    onClick={() => handleToggle(task)}
                  >
                    {task.status === "done" ? "已准备" : "记住了"}
                  </button>
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </main>
  );
}
