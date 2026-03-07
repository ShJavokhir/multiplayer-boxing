import { NextResponse } from "next/server";
import { getRoom, joinRoom, setWinner } from "@/lib/db";
import { generateToken, LIVEKIT_URL } from "@/lib/livekit";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  try {
    const { code } = await params;
    const room = getRoom(code);

    if (!room) {
      return NextResponse.json(
        { error: "Room not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ room });
  } catch (error) {
    console.error("Error getting room:", error);
    return NextResponse.json(
      { error: "Failed to get room" },
      { status: 500 }
    );
  }
}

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

    const existingRoom = getRoom(code);

    if (!existingRoom) {
      return NextResponse.json(
        { error: "Room not found" },
        { status: 404 }
      );
    }

    if (existingRoom.status !== "waiting") {
      return NextResponse.json(
        { error: "Room is not available to join" },
        { status: 400 }
      );
    }

    const room = joinRoom(code, playerName);
    const token: string = await generateToken(room.livekit_room, playerName);

    return NextResponse.json({
      room,
      token,
      livekitUrl: LIVEKIT_URL,
    });
  } catch (error) {
    console.error("Error joining room:", error);
    return NextResponse.json(
      { error: "Failed to join room" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
): Promise<NextResponse> {
  try {
    const { code } = await params;
    const body = await request.json();
    const { winner } = body as { winner: string };

    if (!winner || typeof winner !== "string") {
      return NextResponse.json(
        { error: "winner is required" },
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

    setWinner(code, winner);
    const updatedRoom = getRoom(code);

    return NextResponse.json({ room: updatedRoom });
  } catch (error) {
    console.error("Error setting winner:", error);
    return NextResponse.json(
      { error: "Failed to set winner" },
      { status: 500 }
    );
  }
}
