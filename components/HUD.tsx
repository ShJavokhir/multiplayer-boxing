'use client';

import { useState, useEffect, useRef } from 'react';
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

function getHPColor(percent: number): string {
  if (percent > 60) return '#22c55e'; // green
  if (percent > 30) return '#eab308'; // yellow
  return '#ef4444'; // red
}

function getHPGlow(percent: number): string {
  if (percent > 60) return 'rgba(34,197,94,0.4)';
  if (percent > 30) return 'rgba(234,179,8,0.4)';
  return 'rgba(239,68,68,0.6)';
}

export default function HUD({ player1, player2, timeLeft }: HUDProps) {
  const p1HpPercent = (player1.hp / player1.maxHp) * 100;
  const p2HpPercent = (player2.hp / player2.maxHp) * 100;

  // Ghost bar state - tracks delayed HP for trailing effect
  const [p1Ghost, setP1Ghost] = useState(100);
  const [p2Ghost, setP2Ghost] = useState(100);
  const p1GhostTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const p2GhostTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // When real HP drops, delay the ghost bar
    if (p1HpPercent < p1Ghost) {
      if (p1GhostTimeout.current) clearTimeout(p1GhostTimeout.current);
      p1GhostTimeout.current = setTimeout(() => {
        setP1Ghost(p1HpPercent);
      }, 500);
    } else {
      setP1Ghost(p1HpPercent);
    }
  }, [p1HpPercent]);

  useEffect(() => {
    if (p2HpPercent < p2Ghost) {
      if (p2GhostTimeout.current) clearTimeout(p2GhostTimeout.current);
      p2GhostTimeout.current = setTimeout(() => {
        setP2Ghost(p2HpPercent);
      }, 500);
    } else {
      setP2Ghost(p2HpPercent);
    }
  }, [p2HpPercent]);

  const p1Color = getHPColor(p1HpPercent);
  const p2Color = getHPColor(p2HpPercent);
  const p1Glow = getHPGlow(p1HpPercent);
  const p2Glow = getHPGlow(p2HpPercent);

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
          {/* Ghost Bar - trails behind real HP */}
          <div
            className="absolute top-0 left-0 h-full"
            style={{
              width: `${p1Ghost}%`,
              backgroundColor: 'rgba(255,255,255,0.25)',
              transition: 'width 0.8s ease-out',
            }}
          />
          {/* Real Health Fill */}
          <motion.div
            className="h-full origin-left relative z-[1]"
            style={{
              backgroundColor: p1Color,
              boxShadow: `0 0 12px ${p1Glow}, inset 0 1px 0 rgba(255,255,255,0.2)`,
            }}
            initial={{ width: '100%' }}
            animate={{ width: `${p1HpPercent}%` }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          />
          {/* Grid Overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.5)_1px,transparent_1px)] bg-[size:20px_100%] z-[2]" />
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
          {/* Ghost Bar - trails behind real HP */}
          <div
            className="absolute top-0 right-0 h-full"
            style={{
              width: `${p2Ghost}%`,
              backgroundColor: 'rgba(255,255,255,0.25)',
              transition: 'width 0.8s ease-out',
            }}
          />
          {/* Real Health Fill */}
          <motion.div
            className="h-full origin-right ml-auto relative z-[1]"
            style={{
              backgroundColor: p2Color,
              boxShadow: `0 0 12px ${p2Glow}, inset 0 1px 0 rgba(255,255,255,0.2)`,
            }}
            initial={{ width: '100%' }}
            animate={{ width: `${p2HpPercent}%` }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          />
          {/* Grid Overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.5)_1px,transparent_1px)] bg-[size:20px_100%] z-[2]" />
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
