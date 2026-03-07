import { NextResponse } from "next/server";
import { getRoom } from "@/lib/db";
import { generateToken, LIVEKIT_URL } from "@/lib/livekit";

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

    const token: string = await generateToken(room.livekit_room, playerName);

    return NextResponse.json({
      token,
      livekitUrl: LIVEKIT_URL,
    });
  } catch (error) {
    console.error("Error generating token:", error);
    return NextResponse.json(
      { error: "Failed to generate token" },
      { status: 500 }
    );
  }
}
