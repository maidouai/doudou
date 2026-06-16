export type TaskCategory = "homework" | "notice" | "extra";
export type TaskStatus = "pending" | "done";
export type TaskSource = "manual" | "dingtalk" | "ai_generated";

export type Task = {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  subject: string;
  isRequired: boolean;
  isHighlightedForVoice: boolean;
  displayOrder: number;
  dueDate: string;
  status: TaskStatus;
  completedAt: string | null;
  source: TaskSource;
  createdAt: string;
  updatedAt: string;
};

export type BroadcastSetting = {
  enabled: boolean;
  timeOfDay: string;
  voiceTemplate: string;
  updatedAt: string;
};

export type StoreData = {
  tasks: Task[];
  broadcastSetting: BroadcastSetting;
};

export type DashboardSnapshot = {
  today: string;
  tasks: Task[];
  broadcastSetting: BroadcastSetting;
};
