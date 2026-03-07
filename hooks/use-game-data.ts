'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent, DataPacket_Kind } from 'livekit-client';

export interface GameState {
  type: 'GAME_STATE';
  player1: {
    hp: number;
    maxHp: number;
    action: string;
    combo: number;
    name: string;
  };
  player2: {
    hp: number;
    maxHp: number;
    action: string;
    combo: number;
    name: string;
  };
  timeLeft: number;
  status: string;
  winner: string | null;
}

export interface GameEvent {
  type: 'FACEOFF_START' | 'FACEOFF_IMAGE' | 'FIGHT_START' | 'FIGHT_END' | 'GAME_STATE';
  [key: string]: unknown;
}

export function useGameData() {
  const room = useRoomContext();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [lastEvent, setLastEvent] = useState<GameEvent | null>(null);

  useEffect(() => {
    const handleDataReceived = (
      payload: Uint8Array,
      participant?: any,
      kind?: DataPacket_Kind,
      topic?: string,
    ) => {
      try {
        const text = new TextDecoder().decode(payload);
        const data = JSON.parse(text) as GameEvent;

        console.log('[GameData] Received:', data.type, data);
        setLastEvent(data);

        if (data.type === 'GAME_STATE') {
          setGameState(data as unknown as GameState);
        }
      } catch (err) {
        console.error('[GameData] Failed to parse message:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room]);

  return { gameState, lastEvent };
}
