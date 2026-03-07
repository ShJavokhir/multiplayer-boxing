'use client';

import { useRef, useEffect } from 'react';
import { Track } from 'livekit-client';
import { useParticipantTracks, VideoTrack } from '@livekit/components-react';
import { Participant } from 'livekit-client';
import { motion } from 'motion/react';
import { CameraOff, Loader2 } from 'lucide-react';

interface VideoFeedProps {
  participant: Participant;
  isLocal?: boolean;
  label?: string;
  accentColor?: string; // 'blue' or 'red'
}

export default function VideoFeed({ participant, isLocal = false, label, accentColor = 'blue' }: VideoFeedProps) {
  const tracks = useParticipantTracks(
    [Track.Source.Camera],
    participant.identity
  );

  const videoTrack = tracks.find(t => t.source === Track.Source.Camera);
  const colorVar = accentColor === 'red' ? 'var(--color-neon-red)' : 'var(--color-neon-blue)';

  return (
    <div className="relative w-full h-full bg-zinc-900 overflow-hidden">
      {videoTrack ? (
        <div className={`w-full h-full ${isLocal ? '[transform:scaleX(-1)]' : ''}`}>
          <VideoTrack
            trackRef={videoTrack}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <CameraOff className="w-16 h-16 text-zinc-700 mb-4" />
          <p className="text-zinc-500 font-mono text-sm uppercase tracking-wider">
            {isLocal ? 'Enabling camera...' : 'Waiting for video...'}
          </p>
        </div>
      )}

      {/* Player label overlay */}
      {label && (
        <div className="absolute bottom-4 left-4 z-10">
          <div className="bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded border" style={{ borderColor: colorVar }}>
            <span className="font-mono text-sm uppercase tracking-wider" style={{ color: colorVar }}>
              {label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
