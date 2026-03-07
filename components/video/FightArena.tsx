'use client';

import { useLocalParticipant, useRemoteParticipants } from '@livekit/components-react';
import VideoFeed from './VideoFeed';

interface FightArenaProps {
  localPlayerName?: string;
}

export default function FightArena({ localPlayerName }: FightArenaProps) {
  const { localParticipant } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();

  // Filter out agent participants
  const players = remoteParticipants.filter(
    (p) => !p.identity.startsWith('agent-')
  );

  const opponent = players[0] || null;

  return (
    <div className="flex-1 flex flex-col md:flex-row relative">
      {/* Local player (left side) */}
      <div className="flex-1 relative border-b md:border-b-0 md:border-r border-[var(--color-hud-border)]">
        <VideoFeed
          participant={localParticipant}
          isLocal={true}
          label={localPlayerName || localParticipant.identity}
          accentColor="blue"
        />
      </div>

      {/* Divider */}
      <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[var(--color-hud-border)] to-transparent z-10" />

      {/* Remote player (right side) */}
      <div className="flex-1 relative">
        {opponent ? (
          <VideoFeed
            participant={opponent}
            isLocal={false}
            label={opponent.identity}
            accentColor="red"
          />
        ) : (
          <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
            <p className="text-zinc-600 font-mono text-sm uppercase">Waiting for opponent...</p>
          </div>
        )}
      </div>
    </div>
  );
}
