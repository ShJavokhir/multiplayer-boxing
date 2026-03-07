import { NextResponse } from "next/server";
import { createRoom, deleteOldRooms } from "@/lib/db";
import { generateToken, LIVEKIT_URL } from "@/lib/livekit";
import { generateRoomCode } from "@/lib/utils";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { playerName } = body as { playerName: string };

    if (!playerName || typeof playerName !== "string") {
      return NextResponse.json(
        { error: "playerName is required" },
        { status: 400 }
      );
    }

    // Clean up old rooms
    deleteOldRooms();

    const code: string = generateRoomCode();
    const room = createRoom(code, playerName);

    const token: string = await generateToken(room.livekit_room, playerName);

    return NextResponse.json({
      code: room.code,
      token,
      livekitUrl: LIVEKIT_URL,
    });
  } catch (error) {
    console.error("Error creating room:", error);
    return NextResponse.json(
      { error: "Failed to create room" },
      { status: 500 }
    );
  }
}
