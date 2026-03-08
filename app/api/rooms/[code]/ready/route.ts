import { NextResponse } from "next/server";
import { getRoom, markPlayerReady } from "@/lib/db";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  try {
    const { code } = await params;
    const body = await request.json();
    const { playerName } = body as { playerName: string };

    if (!playerName || typeof playerName !== "string") {
      return NextResponse.json(
        { error: "playerName is required" },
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

    const updatedRoom = markPlayerReady(code, playerName);

    return NextResponse.json({ room: updatedRoom });
  } catch (error) {
    console.error("Error marking player ready:", error);
    return NextResponse.json(
      { error: "Failed to mark player ready" },
      { status: 500 }
    );
  }
}
