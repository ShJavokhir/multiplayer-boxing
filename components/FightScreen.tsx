'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LiveKitRoom } from '@livekit/components-react';
import '@livekit/components-styles';
import HUD from './HUD';
import FightArena from './video/FightArena';
import { ShieldAlert, Zap } from 'lucide-react';

interface FightScreenProps {
  playerName: string;
  onLeave: () => void;
  token: string;
  livekitUrl: string;
  roomCode: string;
}

type ActionType = 'PUNCH_LEFT' | 'PUNCH_RIGHT' | 'BLOCK' | 'DODGE' | 'IDLE';

interface PlayerState {
  hp: number;
  maxHp: number;
  combo: number;
  action: ActionType;
  name: string;
}

export default function FightScreen({ playerName, onLeave, token, livekitUrl, roomCode }: FightScreenProps) {
  const [player1, setPlayer1] = useState<PlayerState>({
    hp: 100,
    maxHp: 100,
    combo: 0,
    action: 'IDLE',
    name: playerName || 'PLAYER_ONE',
  });

  const [player2, setPlayer2] = useState<PlayerState>({
    hp: 100,
    maxHp: 100,
    combo: 0,
    action: 'IDLE',
    name: 'OPPONENT_AI',
  });

  const [timeLeft, setTimeLeft] = useState(60);
  const [hitEffect, setHitEffect] = useState<'none' | 'p1' | 'p2'>('none');

  const matchOver = player1.hp <= 0 || player2.hp <= 0 || timeLeft <= 0;
  let winner = null;
  if (matchOver) {
    if (player1.hp > player2.hp) winner = player1.name;
    else if (player2.hp > player1.hp) winner = player2.name;
    else winner = 'DRAW';
  }

  // Simulate game loop
  useEffect(() => {
    if (matchOver) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [matchOver]);

  // Simulate opponent actions
  useEffect(() => {
    if (matchOver) return;

    const interval = setInterval(() => {
      const actions: ActionType[] = ['PUNCH_LEFT', 'PUNCH_RIGHT', 'BLOCK', 'DODGE', 'IDLE'];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      setPlayer2(prev => ({ ...prev, action: randomAction }));

      if (randomAction === 'PUNCH_LEFT' || randomAction === 'PUNCH_RIGHT') {
        setPlayer1(prev => {
          if (prev.action !== 'BLOCK' && prev.action !== 'DODGE') {
            const newHp = Math.max(0, prev.hp - 15);
            return { ...prev, hp: newHp };
          }
          return prev;
        });

        setHitEffect('p1');
        setTimeout(() => setHitEffect('none'), 200);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [matchOver, player2.name]);

  // Handle player actions (simulated via keyboard for demo purposes)
  useEffect(() => {
    if (matchOver) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key.toLowerCase()) {
        case 'a':
          setPlayer1(prev => ({ ...prev, action: 'PUNCH_LEFT' }));
          // Simulate hit
          if (player2.action !== 'BLOCK' && player2.action !== 'DODGE') {
            setHitEffect('p2');
            setTimeout(() => setHitEffect('none'), 200);
            setPlayer2(prev => {
              const newHp = Math.max(0, prev.hp - 15);
              return { ...prev, hp: newHp };
            });
            setPlayer1(prev => ({ ...prev, combo: prev.combo + 1 }));
          } else {
            setPlayer1(prev => ({ ...prev, combo: 0 }));
          }
          break;
        case 'd':
          setPlayer1(prev => ({ ...prev, action: 'PUNCH_RIGHT' }));
           // Simulate hit
           if (player2.action !== 'BLOCK' && player2.action !== 'DODGE') {
            setHitEffect('p2');
            setTimeout(() => setHitEffect('none'), 200);
            setPlayer2(prev => {
              const newHp = Math.max(0, prev.hp - 15);
              return { ...prev, hp: newHp };
            });
            setPlayer1(prev => ({ ...prev, combo: prev.combo + 1 }));
          } else {
            setPlayer1(prev => ({ ...prev, combo: 0 }));
          }
          break;
        case 's':
          setPlayer1(prev => ({ ...prev, action: 'BLOCK' }));
          break;
        case 'w':
          setPlayer1(prev => ({ ...prev, action: 'DODGE' }));
          break;
      }

      // Reset to IDLE after a short delay
      setTimeout(() => {
        setPlayer1(prev => ({ ...prev, action: 'IDLE' }));
      }, 500);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [matchOver, player2.action, player1.name]);

  return (
    <LiveKitRoom
      token={token}
      serverUrl={livekitUrl}
      connect={true}
      video={true}
      audio={false}
      onDisconnected={onLeave}
      data-lk-theme="default"
      style={{ height: '100vh' }}
    >
      <div className={`min-h-screen bg-black relative overflow-hidden flex flex-col ${hitEffect !== 'none' ? 'animate-shake' : ''}`}>
        {/* Hit Flash Overlay */}
        <AnimatePresence>
          {hitEffect !== 'none' && (
            <motion.div
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`absolute inset-0 z-30 pointer-events-none ${hitEffect === 'p1' ? 'bg-red-500/30' : 'bg-red-500/30'}`}
            />
          )}
        </AnimatePresence>

        {/* Split Screen Video Feeds via LiveKit */}
        <FightArena localPlayerName={playerName} />

        {/* Action Overlays */}
        <div className="absolute inset-0 flex flex-col md:flex-row pointer-events-none z-20">
          {/* Player 1 Action */}
          <div className="flex-1 relative">
            <AnimatePresence>
              {player1.action !== 'IDLE' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <div className="bg-black/50 px-6 py-3 rounded-full border border-[var(--color-neon-blue)] backdrop-blur-sm">
                    <span className="text-[var(--color-neon-blue)] font-bold text-2xl uppercase tracking-widest">
                      {player1.action.replace('_', ' ')}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Player 2 Action */}
          <div className="flex-1 relative">
            <AnimatePresence>
              {player2.action !== 'IDLE' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.5 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <div className="bg-black/50 px-6 py-3 rounded-full border border-[var(--color-neon-red)] backdrop-blur-sm">
                    <span className="text-[var(--color-neon-red)] font-bold text-2xl uppercase tracking-widest">
                      {player2.action.replace('_', ' ')}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* HUD Overlay */}
        <HUD
          player1={player1}
          player2={player2}
          timeLeft={timeLeft}
        />

        {/* Match Over Overlay */}
        <AnimatePresence>
          {matchOver && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center backdrop-blur-md"
            >
              <div className="text-center">
                <h2 className="text-6xl md:text-8xl font-bold uppercase tracking-tighter mb-4 glitch-text">
                  K.O.
                </h2>
                <p className="text-2xl md:text-4xl font-mono text-[var(--color-neon-blue)] mb-8 uppercase">
                  {winner} Wins
                </p>
                <button
                  onClick={onLeave}
                  className="bg-transparent border-2 border-white text-white px-8 py-3 font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
                >
                  Return to Lobby
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls Hint */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 bg-black/60 px-4 py-2 rounded-full border border-zinc-800 backdrop-blur-sm">
          <p className="text-xs font-mono text-zinc-400 uppercase flex items-center gap-4">
            <span><kbd className="bg-zinc-800 px-1 rounded text-zinc-200">A</kbd> / <kbd className="bg-zinc-800 px-1 rounded text-zinc-200">D</kbd> Punch</span>
            <span><kbd className="bg-zinc-800 px-1 rounded text-zinc-200">S</kbd> Block</span>
            <span><kbd className="bg-zinc-800 px-1 rounded text-zinc-200">W</kbd> Dodge</span>
          </p>
        </div>
      </div>
    </LiveKitRoom>
  );
}
