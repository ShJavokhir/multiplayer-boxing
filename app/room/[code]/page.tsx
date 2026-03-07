'use client';

import { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import FightScreen from '@/components/FightScreen';
import CalibrationOverlay from '@/components/overlays/CalibrationOverlay';
import FaceoffOverlay from '@/components/overlays/FaceoffOverlay';
import { Copy, Check, Loader2, Users, Swords, AlertTriangle } from 'lucide-react';

type RoomState = 'lobby' | 'ready' | 'calibrating' | 'faceoff' | 'fight' | 'finished';

interface RoomData {
  id: number;
  code: string;
  livekit_room: string;
  player1_name: string;
  player2_name: string | null;
  status: string;
  winner: string | null;
  created_at: string;
}

export default function RoomPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="scanline" />
        <p className="text-gray-400 font-mono uppercase tracking-widest">Loading...</p>
      </main>
    }>
      <RoomPageContent />
    </Suspense>
  );
}

function RoomPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const code = (params.code as string)?.toUpperCase();
  const token = searchParams.get('token') || '';
  const livekitUrl = searchParams.get('livekitUrl') || '';
  const playerName = searchParams.get('playerName') || '';

  const [roomState, setRoomState] = useState<RoomState>('lobby');
  const [room, setRoom] = useState<RoomData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [calibrationP1, setCalibrationP1] = useState<'checking' | 'passed' | 'failed'>('checking');
  const [calibrationP2, setCalibrationP2] = useState<'checking' | 'passed' | 'failed'>('checking');
  const [calibrationHint, setCalibrationHint] = useState<string>('');
  const [faceoffImage, setFaceoffImage] = useState<string>('');
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch room data
  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${code}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Room not found');
        return;
      }
      const { room: roomData } = await res.json();
      setRoom(roomData);
    } catch {
      setError('Failed to connect to server');
    }
  }, [code]);

  // Validate connection parameters on mount
  useEffect(() => {
    if (!token || !livekitUrl) {
      setError('Missing connection parameters. Please create or join a room from the home page.');
    }
  }, [token, livekitUrl]);

  // Initial fetch
  useEffect(() => {
    if (code) {
      fetchRoom();
    }
  }, [code, fetchRoom]);

  // Poll for room updates every 2 seconds
  useEffect(() => {
    if (roomState !== 'lobby' && roomState !== 'ready') return;

    pollingRef.current = setInterval(() => {
      fetchRoom();
    }, 2000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [roomState, fetchRoom]);

  // Update room state based on room data
  useEffect(() => {
    if (!room) return;

    if (room.status === 'finished') {
      setRoomState('finished');
    } else if (room.status === 'fighting') {
      setRoomState('fight');
    } else if (room.player2_name && roomState === 'lobby') {
      setRoomState('ready');
    }
  }, [room, roomState]);

  const copyCode = useCallback(() => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const handleReady = () => {
    setIsReady(true);
    setTimeout(() => {
      setRoomState('calibrating');
      // Auto-pass calibration after 3 seconds as fallback
      setTimeout(() => {
        setCalibrationP1('passed');
      }, 1500);
      setTimeout(() => {
        setCalibrationP2('passed');
      }, 2500);
    }, 1000);
  };

  const handleCalibrationComplete = () => {
    setRoomState('faceoff');
    setIsGeneratingPoster(true);
    // Actual poster/countdown will trigger transition via onCountdownComplete
  };

  const handleFightStart = () => {
    setRoomState('fight');
  };

  const handleLeave = () => {
    window.location.href = '/';
  };

  // Error state
  if (error) {
    return (
      <main className="min-h-screen bg-black text-white relative font-sans">
        <div className="scanline" />
        <div className="min-h-screen flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="hud-panel p-12 max-w-md w-full text-center rounded-lg"
          >
            <AlertTriangle className="w-16 h-16 text-[var(--color-neon-red)] mx-auto mb-6" />
            <h2 className="text-2xl font-bold uppercase tracking-widest text-[var(--color-neon-red)] mb-4">
              Error
            </h2>
            <p className="text-gray-400 font-mono mb-8">{error}</p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLeave}
              className="bg-transparent border-2 border-white text-white px-8 py-3 font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-all duration-300"
            >
              Return Home
            </motion.button>
          </motion.div>
        </div>
      </main>
    );
  }

  // Loading state
  if (!room) {
    return (
      <main className="min-h-screen bg-black text-white relative font-sans">
        <div className="scanline" />
        <div className="min-h-screen flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center"
          >
            <Loader2 className="w-12 h-12 text-[var(--color-neon-blue)] animate-spin mx-auto mb-4" />
            <p className="text-gray-400 font-mono uppercase tracking-widest">Loading Room...</p>
          </motion.div>
        </div>
      </main>
    );
  }

  // Fight state
  if (roomState === 'fight') {
    return <FightScreen
      playerName={playerName || room.player1_name}
      onLeave={handleLeave}
      token={token}
      livekitUrl={livekitUrl}
      roomCode={code}
    />;
  }

  const bothPlayersJoined = !!room.player2_name;

  return (
    <main className="min-h-screen bg-black text-white relative font-sans">
      <div className="scanline" />

      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [transform:perspective(500px)_rotateX(60deg)] origin-bottom opacity-50" />

      <div className="absolute top-4 left-4 z-20">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLeave}
          className="hud-panel px-4 py-2 rounded-lg text-gray-400 hover:text-white font-mono text-sm uppercase tracking-wider transition-colors"
        >
          &larr; Leave Room
        </motion.button>
      </div>

      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative z-10">
        <AnimatePresence mode="wait">
          {/* Lobby: Waiting for opponent */}
          {roomState === 'lobby' && !bothPlayersJoined && (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-2xl w-full"
            >
              <h2 className="text-xl font-mono text-gray-400 uppercase tracking-widest mb-4">
                Room Code
              </h2>

              {/* Giant room code */}
              <div className="flex items-center justify-center gap-4 mb-8">
                <motion.h1
                  className="font-mono text-7xl sm:text-8xl md:text-9xl font-bold text-[var(--color-neon-blue)] tracking-[0.3em] select-all"
                  animate={{
                    textShadow: [
                      '0 0 20px rgba(0,240,255,0.5)',
                      '0 0 40px rgba(0,240,255,0.8)',
                      '0 0 20px rgba(0,240,255,0.5)',
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {code}
                </motion.h1>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={copyCode}
                  className="hud-panel p-3 rounded-lg hover:border-[var(--color-neon-blue)] transition-colors"
                  title="Copy room code"
                >
                  {copied ? (
                    <Check className="w-6 h-6 text-green-400" />
                  ) : (
                    <Copy className="w-6 h-6 text-[var(--color-neon-blue)]" />
                  )}
                </motion.button>
              </div>

              {copied && (
                <motion.p
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-green-400 font-mono text-sm mb-4"
                >
                  Copied to clipboard!
                </motion.p>
              )}

              {/* Player info */}
              <div className="hud-panel p-6 rounded-lg mb-8 max-w-md mx-auto">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-[var(--color-neon-blue)]" />
                    <span className="font-mono text-[var(--color-neon-blue)] uppercase">
                      {room.player1_name}
                    </span>
                  </div>
                  <span className="text-sm font-mono text-gray-600 uppercase">Player 1</span>
                </div>
                <div className="border-t border-gray-800 my-4" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <motion.div
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <Loader2 className="w-5 h-5 text-gray-600 animate-spin" />
                    </motion.div>
                    <span className="font-mono text-gray-600 uppercase">
                      Waiting for opponent...
                    </span>
                  </div>
                  <span className="text-sm font-mono text-gray-600 uppercase">Player 2</span>
                </div>
              </div>

              <p className="text-sm text-gray-500 font-mono">
                Share this code with your opponent to start the fight.
              </p>
            </motion.div>
          )}

          {/* Ready: Both players joined - VS screen */}
          {(roomState === 'ready' || (roomState === 'lobby' && bothPlayersJoined)) && (
            <motion.div
              key="vs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-3xl w-full"
            >
              {/* VS Display */}
              <div className="flex items-center justify-center gap-4 sm:gap-8 mb-12">
                {/* Player 1 */}
                <motion.div
                  initial={{ x: -100, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="flex-1 text-right"
                >
                  <div className="hud-panel p-6 sm:p-8 rounded-lg border-[var(--color-neon-blue)]">
                    <p className="text-xs font-mono text-gray-500 uppercase mb-2">Player 1</p>
                    <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--color-neon-blue)] uppercase tracking-wider break-all">
                      {room.player1_name}
                    </h3>
                  </div>
                </motion.div>

                {/* VS */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.5, delay: 0.6, type: 'spring' }}
                  className="flex-shrink-0"
                >
                  <h2 className="text-5xl sm:text-6xl md:text-7xl font-bold glitch-text uppercase">
                    VS
                  </h2>
                </motion.div>

                {/* Player 2 */}
                <motion.div
                  initial={{ x: 100, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="flex-1 text-left"
                >
                  <div className="hud-panel p-6 sm:p-8 rounded-lg border-[var(--color-neon-red)]" style={{ borderColor: 'var(--color-neon-red)' }}>
                    <p className="text-xs font-mono text-gray-500 uppercase mb-2">Player 2</p>
                    <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[var(--color-neon-red)] uppercase tracking-wider break-all">
                      {room.player2_name}
                    </h3>
                  </div>
                </motion.div>
              </div>

              {/* Room code small */}
              <div className="flex items-center justify-center gap-2 mb-8">
                <span className="text-sm font-mono text-gray-500 uppercase">Room</span>
                <span className="font-mono text-lg text-[var(--color-neon-blue)] tracking-widest">{code}</span>
              </div>

              {/* Ready button or waiting */}
              {!isReady ? (
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(0,240,255,0.6)' }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleReady}
                  className="bg-transparent border-2 border-[var(--color-neon-blue)] text-[var(--color-neon-blue)] px-16 py-5 font-bold text-2xl uppercase tracking-widest hover:bg-[var(--color-neon-blue)] hover:text-black transition-all duration-300 inline-flex items-center gap-4"
                >
                  <Swords className="w-7 h-7" />
                  Ready
                </motion.button>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center"
                >
                  <motion.p
                    className="text-2xl font-bold text-[var(--color-neon-red)] uppercase tracking-widest glitch-text"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  >
                    Initializing Combat...
                  </motion.p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Finished state */}
          {roomState === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <h2 className="text-6xl md:text-8xl font-bold uppercase tracking-tighter mb-4 glitch-text">
                Match Over
              </h2>
              {room.winner && (
                <p className="text-2xl md:text-4xl font-mono text-[var(--color-neon-blue)] mb-8 uppercase">
                  {room.winner} Wins
                </p>
              )}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleLeave}
                className="bg-transparent border-2 border-white text-white px-8 py-3 font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
              >
                Return Home
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Calibration Overlay */}
      <AnimatePresence>
        {roomState === 'calibrating' && (
          <CalibrationOverlay
            player1Status={calibrationP1}
            player2Status={calibrationP2}
            hint={calibrationHint}
            onComplete={handleCalibrationComplete}
          />
        )}
      </AnimatePresence>

      {/* Faceoff Overlay */}
      <AnimatePresence>
        {roomState === 'faceoff' && (
          <FaceoffOverlay
            player1Name={room.player1_name}
            player2Name={room.player2_name || 'OPPONENT'}
            posterImage={faceoffImage}
            isGenerating={isGeneratingPoster}
            onCountdownComplete={handleFightStart}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
