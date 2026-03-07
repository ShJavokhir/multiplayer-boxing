'use client';

import { motion } from 'motion/react';
import { Activity, ShieldAlert, Zap } from 'lucide-react';

interface PlayerState {
  hp: number;
  maxHp: number;
  combo: number;
  action: string;
  name: string;
}

interface HUDProps {
  player1: PlayerState;
  player2: PlayerState;
  timeLeft: number;
}

export default function HUD({ player1, player2, timeLeft }: HUDProps) {
  const p1HpPercent = (player1.hp / player1.maxHp) * 100;
  const p2HpPercent = (player2.hp / player2.maxHp) * 100;

  return (
    <div className="absolute top-0 left-0 w-full p-4 md:p-8 z-40 pointer-events-none flex justify-between items-start">
      {/* Player 1 HUD */}
      <div className="flex-1 max-w-md">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xl md:text-3xl font-bold uppercase tracking-widest text-[var(--color-neon-blue)] drop-shadow-[0_0_10px_rgba(0,240,255,0.8)]">
            {player1.name}
          </h3>
          <span className="text-sm font-mono text-gray-400 uppercase">
            {player1.hp} / {player1.maxHp}
          </span>
        </div>
        
        {/* Health Bar Container */}
        <div className="h-6 md:h-8 bg-black/60 border-2 border-[var(--color-neon-blue)] rounded-none relative overflow-hidden backdrop-blur-sm shadow-[0_0_15px_rgba(0,240,255,0.2)]">
          {/* Health Fill */}
          <motion.div
            className="h-full bg-[var(--color-neon-blue)] origin-left"
            initial={{ width: '100%' }}
            animate={{ width: `${p1HpPercent}%` }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          />
          {/* Grid Overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.5)_1px,transparent_1px)] bg-[size:20px_100%]" />
        </div>

        {/* Combo Counter */}
        {player1.combo > 1 && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-4 inline-flex items-center gap-2 bg-black/80 border border-[var(--color-neon-blue)] px-4 py-2 rounded-full backdrop-blur-md"
          >
            <Zap className="w-5 h-5 text-[var(--color-neon-blue)]" />
            <span className="font-mono font-bold text-[var(--color-neon-blue)] uppercase">
              {player1.combo}x Combo
            </span>
          </motion.div>
        )}
      </div>

      {/* Timer */}
      <div className="mx-8 text-center shrink-0">
        <div className="hud-panel px-6 py-4 rounded-b-xl border-t-0 flex flex-col items-center justify-center min-w-[120px]">
          <span className="text-xs font-mono text-gray-400 uppercase mb-1 tracking-widest">Time</span>
          <span className={`text-4xl md:text-5xl font-bold font-mono ${timeLeft <= 10 ? 'text-[var(--color-neon-red)] glitch-text' : 'text-white'}`}>
            {timeLeft.toString().padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Player 2 HUD */}
      <div className="flex-1 max-w-md text-right">
        <div className="flex items-center justify-between mb-2 flex-row-reverse">
          <h3 className="text-xl md:text-3xl font-bold uppercase tracking-widest text-[var(--color-neon-red)] drop-shadow-[0_0_10px_rgba(255,42,42,0.8)]">
            {player2.name}
          </h3>
          <span className="text-sm font-mono text-gray-400 uppercase">
            {player2.hp} / {player2.maxHp}
          </span>
        </div>
        
        {/* Health Bar Container */}
        <div className="h-6 md:h-8 bg-black/60 border-2 border-[var(--color-neon-red)] rounded-none relative overflow-hidden backdrop-blur-sm shadow-[0_0_15px_rgba(255,42,42,0.2)]">
          {/* Health Fill */}
          <motion.div
            className="h-full bg-[var(--color-neon-red)] origin-right ml-auto"
            initial={{ width: '100%' }}
            animate={{ width: `${p2HpPercent}%` }}
            transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          />
          {/* Grid Overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.5)_1px,transparent_1px)] bg-[size:20px_100%]" />
        </div>

        {/* Combo Counter */}
        {player2.combo > 1 && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-4 inline-flex items-center gap-2 bg-black/80 border border-[var(--color-neon-red)] px-4 py-2 rounded-full backdrop-blur-md ml-auto"
          >
            <span className="font-mono font-bold text-[var(--color-neon-red)] uppercase">
              {player2.combo}x Combo
            </span>
            <Zap className="w-5 h-5 text-[var(--color-neon-red)]" />
          </motion.div>
        )}
      </div>
    </div>
  );
}
