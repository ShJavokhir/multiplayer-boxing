'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';

interface AudioControlsProps {
  volume: number;
  muted: boolean;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
}

export default function AudioControls({ volume, muted, onVolumeChange, onToggleMute }: AudioControlsProps) {
  return (
    <div className="absolute top-4 right-4 z-40 flex items-center gap-2 hud-panel px-3 py-2 rounded-lg pointer-events-auto">
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={onToggleMute}
        className="text-gray-400 hover:text-white transition-colors"
        title={muted ? 'Unmute' : 'Mute'}
      >
        {muted ? (
          <VolumeX className="w-5 h-5" />
        ) : (
          <Volume2 className="w-5 h-5" />
        )}
      </motion.button>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={muted ? 0 : volume}
        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
        className="w-20 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[var(--color-neon-blue)]"
      />
    </div>
  );
}
