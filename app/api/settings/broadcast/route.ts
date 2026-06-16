import { NextResponse } from "next/server";
import {
  getBroadcastSetting,
  updateBroadcastSetting
} from "../../../../lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const broadcastSetting = await getBroadcastSetting();
  return NextResponse.json({ broadcastSetting });
}

export async function PATCH(request: Request) {
  const payload = await request.json();

  const broadcastSetting = await updateBroadcastSetting({
    enabled: payload.enabled == null ? undefined : Boolean(payload.enabled),
    timeOfDay:
      payload.timeOfDay == null ? undefined : String(payload.timeOfDay).trim(),
    voiceTemplate:
      payload.voiceTemplate == null
        ? undefined
        : String(payload.voiceTemplate).trim()
  });

  return NextResponse.json({ broadcastSetting });
}
