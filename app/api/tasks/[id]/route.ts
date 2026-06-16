import { NextResponse } from "next/server";
import { deleteTask, updateTask } from "../../../../lib/data-store";
import { TaskCategory, TaskStatus } from "../../../../lib/types";

export const dynamic = "force-dynamic";

function normalizeCategory(value: unknown): TaskCategory | undefined {
  if (value === "homework" || value === "notice" || value === "extra") {
    return value;
  }

  return undefined;
}

function normalizeStatus(value: unknown): TaskStatus | undefined {
  if (value === "pending" || value === "done") {
    return value;
  }

  return undefined;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const payload = await request.json();
  const { id } = await context.params;

  const task = await updateTask(id, {
    title: payload.title == null ? undefined : String(payload.title).trim(),
    description:
      payload.description == null ? undefined : String(payload.description).trim(),
    category: normalizeCategory(payload.category),
    subject: payload.subject == null ? undefined : String(payload.subject).trim(),
    isRequired:
      payload.isRequired == null ? undefined : Boolean(payload.isRequired),
    isHighlightedForVoice:
      payload.isHighlightedForVoice == null
        ? undefined
        : Boolean(payload.isHighlightedForVoice),
    displayOrder:
      payload.displayOrder == null ? undefined : Number(payload.displayOrder),
    dueDate: payload.dueDate == null ? undefined : String(payload.dueDate).trim(),
    status: normalizeStatus(payload.status)
  });

  return NextResponse.json({ task });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await deleteTask(id);

  return NextResponse.json({ ok: true });
}
