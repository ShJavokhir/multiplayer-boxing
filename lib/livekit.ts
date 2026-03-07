import { AccessToken } from "livekit-server-sdk";

export const LIVEKIT_URL: string = process.env.LIVEKIT_URL || "";

export async function generateToken(
  roomName: string,
  participantName: string
): Promise<string> {
  const apiKey: string = process.env.LIVEKIT_API_KEY || "";
  const apiSecret: string = process.env.LIVEKIT_API_SECRET || "";

  const token: AccessToken = new AccessToken(apiKey, apiSecret, {
    identity: participantName,
  });

  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
  });

  return await token.toJwt();
}
