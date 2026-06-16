import { ParentConsole } from "../../components/parent-console";
import { getDashboardSnapshot } from "../../lib/data-store";

export const dynamic = "force-dynamic";

export default async function ParentPage() {
  const snapshot = await getDashboardSnapshot();

  return <ParentConsole initialSnapshot={snapshot} />;
}
