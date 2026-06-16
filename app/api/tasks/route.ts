import { NextResponse } from "next/server";
import { createTask, listTasks } from "../../../lib/data-store";
import { TaskCategory } from "../../../lib/types";

export const dynamic = "force-dynamic";

function normalizeCategory(value: unknown): TaskCategory {
  if (value === "notice" || value === "extra") {
    return value;
  }

  return "homework";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dueDate = searchParams.get("dueDate") ?? undefined;
  const tasks = await listTasks(dueDate);

  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const payload = await request.json();

  const task = await createTask({
    title: String(payload.title ?? "").trim(),
    description: String(payload.description ?? "").trim(),
    category: normalizeCategory(payload.category),
    subject: String(payload.subject ?? "").trim(),
    isRequired: Boolean(payload.isRequired),
    isHighlightedForVoice: Boolean(payload.isHighlightedForVoice),
    displayOrder: Number(payload.displayOrder ?? 0),
    dueDate: String(payload.dueDate ?? "").trim()
  });

  return NextResponse.json({ task }, { status: 201 });
}
