import { TaskBoard } from "../components/task-board";
import { getDashboardSnapshot } from "../lib/data-store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const snapshot = await getDashboardSnapshot();

  return <TaskBoard initialSnapshot={snapshot} />;
}
