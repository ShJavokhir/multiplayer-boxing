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
  type: 'FACEOFF_START' | 'FACEOFF_IMAGE' | 'FIGHT_START' | 'FIGHT_END' | 'GAME_STATE' | 'RECAP_GENERATING' | 'RECAP_READY' | 'AGENT_READY' | 'CALIBRATION_START' | 'CALIBRATION_STATUS' | 'CALIBRATION_PASSED';
  [key: string]: unknown;
}

export function useGameData() {
  const room = useRoomContext();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [lastEvent, setLastEvent] = useState<GameEvent | null>(null);
  const [recapData, setRecapData] = useState<{ commentary: any; stats: any } | null>(null);
  const [isRecapGenerating, setIsRecapGenerating] = useState(false);
  const [faceoffImage, setFaceoffImage] = useState<string | undefined>(undefined);
  const [fightStarted, setFightStarted] = useState(false);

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

        if (data.type === 'FACEOFF_IMAGE') {
          setFaceoffImage((data as any).image || '');
        }
        if (data.type === 'FIGHT_START') {
          setFightStarted(true);
        }
        if (data.type === 'GAME_STATE') {
          setGameState(data as unknown as GameState);
        }
        if (data.type === 'RECAP_GENERATING') {
          setIsRecapGenerating(true);
        }
        if (data.type === 'RECAP_READY') {
          setIsRecapGenerating(false);
          setRecapData({
            commentary: (data as any).commentary,
            stats: (data as any).stats,
          });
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

  return { gameState, lastEvent, recapData, isRecapGenerating, faceoffImage, fightStarted };
}
