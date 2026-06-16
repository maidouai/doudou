import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  BroadcastSetting,
  DashboardSnapshot,
  StoreData,
  Task,
  TaskCategory,
  TaskStatus
} from "./types";

type TaskDraft = {
  title: string;
  description: string;
  category: TaskCategory;
  subject: string;
  isRequired: boolean;
  isHighlightedForVoice: boolean;
  displayOrder: number;
  dueDate: string;
};

type TaskUpdate = Partial<
  Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt">
> & {
  status?: TaskStatus;
};

type BroadcastUpdate = Partial<BroadcastSetting>;

const dataDirectory = path.join(process.cwd(), "data");
const storeFilePath = path.join(dataDirectory, "store.json");

const defaultStore: StoreData = {
  tasks: [],
  broadcastSetting: {
    enabled: true,
    timeOfDay: "18:30",
    voiceTemplate:
      "豆豆，今天还有 {{count}} 项待完成任务。先完成 {{homework}}。老师提醒：{{notices}}。",
    updatedAt: new Date().toISOString()
  }
};

function todayKey() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai"
  }).format(new Date());
}

function sortTasks(tasks: Task[]) {
  return [...tasks].sort((left, right) => {
    if (left.dueDate !== right.dueDate) {
      return left.dueDate.localeCompare(right.dueDate);
    }

    if (left.status !== right.status) {
      return left.status === "pending" ? -1 : 1;
    }

    return left.displayOrder - right.displayOrder;
  });
}

async function ensureStore() {
  await mkdir(dataDirectory, { recursive: true });

  try {
    await readFile(storeFilePath, "utf8");
  } catch {
    await writeFile(storeFilePath, JSON.stringify(defaultStore, null, 2), "utf8");
  }
}

async function readStore() {
  await ensureStore();
  const content = await readFile(storeFilePath, "utf8");
  return JSON.parse(content) as StoreData;
}

async function saveStore(store: StoreData) {
  await ensureStore();
  await writeFile(storeFilePath, JSON.stringify(store, null, 2), "utf8");
}

export async function getDashboardSnapshot(
  targetDate = todayKey()
): Promise<DashboardSnapshot> {
  const store = await readStore();

  return {
    today: targetDate,
    tasks: sortTasks(store.tasks.filter((task) => task.dueDate === targetDate)),
    broadcastSetting: store.broadcastSetting
  };
}

export async function listTasks(targetDate?: string) {
  const store = await readStore();
  const tasks = targetDate
    ? store.tasks.filter((task) => task.dueDate === targetDate)
    : store.tasks;

  return sortTasks(tasks);
}

export async function createTask(input: TaskDraft) {
  if (!input.title.trim()) {
    throw new Error("任务标题不能为空。");
  }

  if (!input.dueDate) {
    throw new Error("请选择任务日期。");
  }

  const store = await readStore();
  const now = new Date().toISOString();
  const task: Task = {
    id: randomUUID(),
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    subject: input.subject.trim(),
    isRequired: input.isRequired,
    isHighlightedForVoice: input.isHighlightedForVoice,
    displayOrder: Number.isFinite(input.displayOrder) ? input.displayOrder : 1,
    dueDate: input.dueDate,
    status: "pending",
    completedAt: null,
    source: "manual",
    createdAt: now,
    updatedAt: now
  };

  store.tasks.push(task);
  await saveStore(store);

  return task;
}

export async function updateTask(id: string, updates: TaskUpdate) {
  const store = await readStore();
  const task = store.tasks.find((item) => item.id === id);

  if (!task) {
    throw new Error("未找到对应任务。");
  }

  if (updates.title !== undefined) {
    task.title = updates.title;
  }

  if (updates.description !== undefined) {
    task.description = updates.description;
  }

  if (updates.category !== undefined) {
    task.category = updates.category;
  }

  if (updates.subject !== undefined) {
    task.subject = updates.subject;
  }

  if (updates.isRequired !== undefined) {
    task.isRequired = updates.isRequired;
  }

  if (updates.isHighlightedForVoice !== undefined) {
    task.isHighlightedForVoice = updates.isHighlightedForVoice;
  }

  if (updates.displayOrder !== undefined) {
    task.displayOrder = updates.displayOrder;
  }

  if (updates.dueDate !== undefined) {
    task.dueDate = updates.dueDate;
  }

  if (updates.status !== undefined) {
    task.status = updates.status;
    task.completedAt = updates.status === "done" ? new Date().toISOString() : null;
  }

  task.updatedAt = new Date().toISOString();
  await saveStore(store);

  return task;
}

export async function deleteTask(id: string) {
  const store = await readStore();
  store.tasks = store.tasks.filter((task) => task.id !== id);
  await saveStore(store);
}

export async function getBroadcastSetting() {
  const store = await readStore();
  return store.broadcastSetting;
}

export async function updateBroadcastSetting(updates: BroadcastUpdate) {
  const store = await readStore();
  store.broadcastSetting = {
    ...store.broadcastSetting,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  await saveStore(store);
  return store.broadcastSetting;
}
