'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LiveKitRoom } from '@livekit/components-react';
import '@livekit/components-styles';
import HUD from './HUD';
import FightArena from './video/FightArena';
import DamageNumbers from './fight/DamageNumbers';
import LowHPWarning from './fight/LowHPWarning';
import AudioControls from './fight/AudioControls';
import RecapScreen from './overlays/RecapScreen';
import FaceoffOverlay from './overlays/FaceoffOverlay';
import { useGameData, GameState } from '@/hooks/use-game-data';
import { useAudio } from '@/hooks/use-audio';

interface FightScreenProps {
  playerName: string;
  onLeave: () => void;
  token: string;
  livekitUrl: string;
  roomCode: string;
  player1Name: string;
  player2Name: string;
}

type ActionType = 'PUNCH' | 'PUNCH_LEFT' | 'PUNCH_RIGHT' | 'BLOCK' | 'DODGE' | 'IDLE';

interface PlayerState {
  hp: number;
  maxHp: number;
  combo: number;
  action: ActionType;
  name: string;
}

export default function FightScreen({ playerName, onLeave, token, livekitUrl, roomCode, player1Name, player2Name }: FightScreenProps) {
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
      <FightScreenInner playerName={playerName} onLeave={onLeave} player1Name={player1Name} player2Name={player2Name} />
    </LiveKitRoom>
  );
}

function FightScreenInner({ playerName, onLeave, player1Name, player2Name }: { playerName: string; onLeave: () => void; player1Name: string; player2Name: string }) {
  const { gameState, lastEvent, recapData, isRecapGenerating, faceoffImage, fightStarted } = useGameData();
  const audio = useAudio();
  const [localFightStarted, setLocalFightStarted] = useState(false);

  // Fight starts when either the agent sends FIGHT_START or the faceoff countdown completes
  const isFighting = fightStarted || localFightStarted;

  const handleFaceoffComplete = useCallback(() => {
    setLocalFightStarted(true);
  }, []);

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
    name: 'OPPONENT',
  });

  const [timeLeft, setTimeLeft] = useState(60);
  const [hitEffect, setHitEffect] = useState<'none' | 'p1' | 'p2'>('none');
  const [matchOver, setMatchOver] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [agentConnected, setAgentConnected] = useState(false);
  const [lastDamageEvent, setLastDamageEvent] = useState<Record<string, unknown> | null>(null);
  const [showRecap, setShowRecap] = useState(false);
  const prevHpRef = useRef({ p1: 100, p2: 100 });

  // Update state from agent game data
  useEffect(() => {
    if (!gameState) return;

    setAgentConnected(true);

    const p1 = gameState.player1;
    const p2 = gameState.player2;

    // Detect HP changes for hit effects
    if (p1.hp < prevHpRef.current.p1) {
      setHitEffect('p1');
      setTimeout(() => setHitEffect('none'), 200);
    }
    if (p2.hp < prevHpRef.current.p2) {
      setHitEffect('p2');
      setTimeout(() => setHitEffect('none'), 200);
    }
    prevHpRef.current = { p1: p1.hp, p2: p2.hp };

    setPlayer1({
      hp: p1.hp,
      maxHp: p1.maxHp,
      combo: p1.combo,
      action: p1.action as ActionType,
      name: p1.name,
    });

    setPlayer2({
      hp: p2.hp,
      maxHp: p2.maxHp,
      combo: p2.combo,
      action: p2.action as ActionType,
      name: p2.name,
    });

    setTimeLeft(gameState.timeLeft);

    if (gameState.status === 'finished') {
      setMatchOver(true);
      setWinner(gameState.winner || null);
    }
  }, [gameState]);

  // Handle FIGHT_END event and damage events
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.type === 'FIGHT_END') {
      setMatchOver(true);
      setWinner((lastEvent as Record<string, unknown>).winner as string || null);
    }
    // Pass through damage events from GAME_STATE
    if (lastEvent.type === 'GAME_STATE') {
      const gs = lastEvent as Record<string, unknown>;
      if (gs.lastEvent) {
        setLastDamageEvent(gs.lastEvent as Record<string, unknown>);
      }
    }
  }, [lastEvent]);

  // Fallback: local timer if agent isn't connected (only during fight, not faceoff)
  useEffect(() => {
    if (!isFighting || agentConnected || matchOver) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setMatchOver(true);
          setWinner(player1.hp >= player2.hp ? player1.name : player2.name);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFighting, agentConnected, matchOver, player1.hp, player2.hp, player1.name, player2.name]);

  // Initialize audio on mount
  useEffect(() => {
    audio.initAudio();
  }, [audio.initAudio]);

  // Update music tier from game state
  useEffect(() => {
    if (!gameState) return;
    audio.updateFromGameState(
      gameState.player1.hp,
      gameState.player2.hp,
      gameState.player1.maxHp
    );
  }, [gameState, audio.updateFromGameState]);

  // Play SFX on damage events
  useEffect(() => {
    if (!lastDamageEvent) return;
    const eventType = lastDamageEvent.type as string;
    const isCombo = lastDamageEvent.isCombo as boolean;
    audio.playEventSfx(eventType, isCombo);
  }, [lastDamageEvent, audio.playEventSfx]);

  // Play KO sound when match ends
  useEffect(() => {
    if (matchOver) {
      audio.playKO();
    }
  }, [matchOver, audio.playKO]);

  // Show recap screen after match ends
  useEffect(() => {
    if (matchOver) {
      const timer = setTimeout(() => setShowRecap(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [matchOver]);

  return (
    <div className={`min-h-screen bg-black relative overflow-hidden flex flex-col ${isFighting && hitEffect !== 'none' ? 'animate-shake' : ''}`}>
      {/* Hit Flash Overlay */}
      <AnimatePresence>
        {isFighting && hitEffect !== 'none' && (
          <motion.div
            initial={{ opacity: 0.8 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-30 pointer-events-none bg-red-500/30"
          />
        )}
      </AnimatePresence>

      {/* Split Screen Video Feeds via LiveKit — always visible */}
      <FightArena localPlayerName={playerName} />

      {/* Faceoff Overlay — shown before fight starts, on top of video feeds */}
      <AnimatePresence>
        {!isFighting && (
          <FaceoffOverlay
            player1Name={player1Name}
            player2Name={player2Name}
            posterImage={faceoffImage}
            isGenerating={true}
            onCountdownComplete={handleFaceoffComplete}
          />
        )}
      </AnimatePresence>

      {/* Fight UI — only visible once fight has started */}
      {isFighting && (
        <>
          {/* Action Overlays */}
          <div className="absolute inset-0 flex flex-col md:flex-row pointer-events-none z-20">
            {/* Player 1 Action */}
            <div className="flex-1 relative">
              <AnimatePresence>
                {player1.action !== 'IDLE' && (
                  <motion.div
                    key={`p1-${player1.action}`}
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
                    key={`p2-${player2.action}`}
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

          {/* Damage Numbers */}
          <DamageNumbers
            lastEvent={lastDamageEvent}
            player1Name={player1.name}
            player2Name={player2.name}
          />

          {/* Low HP Warnings */}
          <LowHPWarning side="left" active={player1.hp <= 25 && player1.hp > 0} />
          <LowHPWarning side="right" active={player2.hp <= 25 && player2.hp > 0} />
        </>
      )}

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
                {winner === 'DRAW' ? 'Draw!' : `${winner} Wins`}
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

      {/* Post-Match Recap */}
      <AnimatePresence>
        {showRecap && (
          <RecapScreen
            commentary={recapData?.commentary || null}
            isGenerating={isRecapGenerating}
            winner={winner}
            reason={recapData?.stats?.reason || null}
            stats={recapData?.stats ? {
              player1: recapData.stats.stats.player1,
              player2: recapData.stats.stats.player2,
              finalHp: recapData.stats.finalHp,
              duration: recapData.stats.duration,
            } : null}
            onRematch={onLeave}
            onExit={onLeave}
          />
        )}
      </AnimatePresence>

      {/* Audio Controls */}
      <AudioControls
        volume={audio.volume}
        muted={audio.muted}
        onVolumeChange={audio.setVolume}
        onToggleMute={audio.toggleMute}
      />

      {/* Connection indicator */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 bg-black/60 px-4 py-2 rounded-full border border-zinc-800 backdrop-blur-sm">
        <p className="text-xs font-mono text-zinc-400 uppercase flex items-center gap-3">
          <span className={`w-2 h-2 rounded-full ${agentConnected ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'}`} />
          {agentConnected ? 'Agent Connected' : 'Waiting for agent...'}
        </p>
      </div>
    </div>
  );
}
