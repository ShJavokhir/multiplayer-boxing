import { NextResponse } from "next/server";
import { getRoom, updateRoomStatus } from "@/lib/db";

const VALID_STATUSES = [
  "waiting",
  "ready",
  "calibrating",
  "faceoff",
  "fighting",
  "finished",
] as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  try {
    const { code } = await params;
    const body = await request.json();
    const { status } = body as { status: string };

    if (!status || !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
      return NextResponse.json(
        {
          error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const room = getRoom(code);

    if (!room) {
      return NextResponse.json(
        { error: "Room not found" },
        { status: 404 }
      );
    }

    updateRoomStatus(code, status);
    const updatedRoom = getRoom(code);

    return NextResponse.json({ room: updatedRoom });
  } catch (error) {
    console.error("Error updating room status:", error);
    return NextResponse.json(
      { error: "Failed to update room status" },
      { status: 500 }
    );
  }
}
