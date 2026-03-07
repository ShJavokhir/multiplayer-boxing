'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Swords, Shield, Wind, Zap, ArrowLeft, RotateCcw } from 'lucide-react';

interface Commentary {
  headline: string;
  play_by_play: string;
  player1_analysis: string;
  player2_analysis: string;
  player1_tip: string;
  player2_tip: string;
  mvp_moment: string;
  trash_talk: string;
}

interface PlayerStats {
  name: string;
  punches: number;
  blocks: number;
}

interface RecapScreenProps {
  commentary: Commentary | null;
  isGenerating: boolean;
  winner: string | null;
  reason: string | null;
  stats: {
    player1: PlayerStats;
    player2: PlayerStats;
    finalHp: { player1: number; player2: number };
    duration: number;
  } | null;
  onRematch: () => void;
  onExit: () => void;
}

function TypewriterText({ text, delay = 0, speed = 20 }: { text: string; delay?: number; speed?: number }) {
  const [displayed, setDisplayed] = useState('');
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!started || !text) return;
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, i + 1));
        i++;
      } else {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [started, text, speed]);

  return <span>{displayed}<span className="animate-pulse">|</span></span>;
}

function StatBar({ value, maxValue, color }: { value: number; maxValue: number; color: string }) {
  const pct = Math.max(0, (value / maxValue) * 100);
  return (
    <div className="h-3 bg-black/40 rounded-full overflow-hidden border border-gray-800">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 1, delay: 0.5 }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

function AnimatedNumber({ value, delay = 0 }: { value: number; delay?: number }) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      let current = 0;
      const step = Math.max(1, Math.floor(value / 20));
      const interval = setInterval(() => {
        current += step;
        if (current >= value) {
          setDisplayed(value);
          clearInterval(interval);
        } else {
          setDisplayed(current);
        }
      }, 50);
      return () => clearInterval(interval);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return <span>{displayed}</span>;
}

export default function RecapScreen({
  commentary,
  isGenerating,
  winner,
  reason,
  stats,
  onRematch,
  onExit
}: RecapScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-50 bg-black/95 backdrop-blur-lg overflow-y-auto"
    >
      <div className="min-h-screen flex flex-col items-center justify-start py-8 px-4 max-w-4xl mx-auto">
        {/* Winner announcement */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: 'spring' }}
          className="text-center mb-8"
        >
          <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
          <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-wider text-white mb-2">
            {winner === 'DRAW' ? 'Draw!' : `${winner} Wins!`}
          </h2>
          <p className="text-gray-400 font-mono uppercase text-sm">
            {reason === 'ko' ? 'Knockout' : 'Time Expired'}
            {stats ? ` - ${Math.round(stats.duration)}s` : ''}
          </p>
        </motion.div>

        {/* HP comparison */}
        {stats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="w-full grid grid-cols-2 gap-8 mb-8"
          >
            <div className="hud-panel p-6 rounded-lg text-center">
              <h3 className="text-lg font-bold text-[var(--color-neon-blue)] uppercase mb-4">{stats.player1.name}</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm font-mono text-gray-400 mb-1">
                    <span>HP</span>
                    <span><AnimatedNumber value={stats.finalHp.player1} delay={500} /> / 100</span>
                  </div>
                  <StatBar value={stats.finalHp.player1} maxValue={100} color="var(--color-neon-blue)" />
                </div>
                <div className="flex justify-between text-sm font-mono text-gray-400">
                  <span className="flex items-center gap-1"><Swords className="w-3 h-3" /> Punches</span>
                  <span><AnimatedNumber value={stats.player1.punches} delay={700} /></span>
                </div>
                <div className="flex justify-between text-sm font-mono text-gray-400">
                  <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Blocks</span>
                  <span><AnimatedNumber value={stats.player1.blocks} delay={900} /></span>
                </div>
              </div>
            </div>
            <div className="hud-panel p-6 rounded-lg text-center">
              <h3 className="text-lg font-bold text-[var(--color-neon-red)] uppercase mb-4">{stats.player2.name}</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm font-mono text-gray-400 mb-1">
                    <span>HP</span>
                    <span><AnimatedNumber value={stats.finalHp.player2} delay={500} /> / 100</span>
                  </div>
                  <StatBar value={stats.finalHp.player2} maxValue={100} color="var(--color-neon-red)" />
                </div>
                <div className="flex justify-between text-sm font-mono text-gray-400">
                  <span className="flex items-center gap-1"><Swords className="w-3 h-3" /> Punches</span>
                  <span><AnimatedNumber value={stats.player2.punches} delay={700} /></span>
                </div>
                <div className="flex justify-between text-sm font-mono text-gray-400">
                  <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> Blocks</span>
                  <span><AnimatedNumber value={stats.player2.blocks} delay={900} /></span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* AI Commentary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="w-full hud-panel p-6 rounded-lg mb-8"
        >
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-[var(--color-neon-blue)]" />
            <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--color-neon-blue)]">
              AI Referee Analysis
            </h3>
          </div>

          {isGenerating && !commentary && (
            <div className="text-center py-8">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="inline-block mb-4"
              >
                <Zap className="w-8 h-8 text-[var(--color-neon-blue)]" />
              </motion.div>
              <p className="text-gray-400 font-mono text-sm uppercase">AI Referee analyzing the fight...</p>
            </div>
          )}

          {commentary && (
            <div className="space-y-4">
              <h4 className="text-xl md:text-2xl font-bold text-white uppercase tracking-wider">
                <TypewriterText text={commentary.headline} delay={200} speed={30} />
              </h4>
              <p className="text-gray-300 font-mono text-sm leading-relaxed">
                <TypewriterText text={commentary.play_by_play} delay={1500} speed={15} />
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-800">
                <div>
                  <p className="text-xs text-[var(--color-neon-blue)] uppercase font-bold mb-1">Player 1 Analysis</p>
                  <p className="text-gray-400 text-sm font-mono">
                    <TypewriterText text={commentary.player1_analysis} delay={4000} speed={15} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--color-neon-red)] uppercase font-bold mb-1">Player 2 Analysis</p>
                  <p className="text-gray-400 text-sm font-mono">
                    <TypewriterText text={commentary.player2_analysis} delay={5500} speed={15} />
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-800">
                <p className="text-xs text-yellow-400 uppercase font-bold mb-1">MVP Moment</p>
                <p className="text-gray-300 text-sm font-mono italic">
                  <TypewriterText text={commentary.mvp_moment} delay={7000} speed={15} />
                </p>
              </div>

              <div className="pt-4 border-t border-gray-800">
                <p className="text-xs text-gray-500 uppercase font-bold mb-1">Trash Talk</p>
                <p className="text-gray-400 text-sm font-mono italic">
                  <TypewriterText text={commentary.trash_talk} delay={8500} speed={15} />
                </p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="flex gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: '0 0 20px rgba(0,240,255,0.5)' }}
            whileTap={{ scale: 0.95 }}
            onClick={onRematch}
            className="bg-transparent border-2 border-[var(--color-neon-blue)] text-[var(--color-neon-blue)] px-8 py-3 font-bold uppercase tracking-widest hover:bg-[var(--color-neon-blue)] hover:text-black transition-all flex items-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            Rematch
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onExit}
            className="bg-transparent border-2 border-gray-600 text-gray-400 px-8 py-3 font-bold uppercase tracking-widest hover:bg-gray-600 hover:text-white transition-all flex items-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Exit
          </motion.button>
        </motion.div>
      </div>
    </motion.div>
  );
}
