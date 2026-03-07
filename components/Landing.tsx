'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Crosshair, Zap, Activity, User, Hash, Loader2 } from 'lucide-react';

interface LandingProps {}

type Mode = 'create' | 'join';

export default function Landing({}: LandingProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('create');
  const [fighterName, setFighterName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fighterName.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: fighterName.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create room');
      }

      const { code, token, livekitUrl } = await res.json();
      const params = new URLSearchParams({ token, livekitUrl, playerName: fighterName.trim() });
      router.push(`/room/${code}?${params.toString()}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fighterName.trim() || roomCode.length !== 4) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/rooms/${roomCode.toUpperCase()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: fighterName.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to join room');
      }

      const { token, livekitUrl } = await res.json();
      const params = new URLSearchParams({ token, livekitUrl, playerName: fighterName.trim() });
      router.push(`/room/${roomCode.toUpperCase()}?${params.toString()}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [transform:perspective(500px)_rotateX(60deg)] origin-bottom opacity-50" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center max-w-4xl w-full px-4"
      >
        {/* Branding */}
        <motion.div
          className="mb-6 inline-block"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        >
          <Crosshair className="w-16 h-16 text-[var(--color-neon-blue)] opacity-80" />
        </motion.div>

        <h1 className="text-6xl md:text-8xl font-bold mb-4 tracking-tighter uppercase glitch-text">
          ShadowStrike
        </h1>

        <p className="text-xl md:text-2xl text-gray-400 mb-12 font-mono tracking-widest uppercase">
          Your body is the controller
        </p>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 text-left">
          <div className="hud-panel p-6 rounded-lg">
            <Zap className="w-8 h-8 text-[var(--color-neon-blue)] mb-4" />
            <h3 className="text-lg font-bold mb-2 uppercase tracking-wider">Real-Time AI</h3>
            <p className="text-sm text-gray-400 font-mono">Gemini 3.1 Vision detects your punches, blocks, and dodges instantly.</p>
          </div>
          <div className="hud-panel p-6 rounded-lg">
            <Activity className="w-8 h-8 text-[var(--color-neon-red)] mb-4" />
            <h3 className="text-lg font-bold mb-2 uppercase tracking-wider">Live Combat</h3>
            <p className="text-sm text-gray-400 font-mono">Face off against opponents over low-latency WebRTC video.</p>
          </div>
          <div className="hud-panel p-6 rounded-lg">
            <Crosshair className="w-8 h-8 text-yellow-400 mb-4" />
            <h3 className="text-lg font-bold mb-2 uppercase tracking-wider">Dynamic Audio</h3>
            <p className="text-sm text-gray-400 font-mono">Music and sound effects react to the intensity of the fight.</p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex justify-center mb-8">
          <div className="hud-panel inline-flex rounded-none overflow-hidden">
            <button
              onClick={() => { setMode('create'); setError(null); }}
              className={`px-8 py-3 font-bold text-sm uppercase tracking-widest transition-all duration-300 ${
                mode === 'create'
                  ? 'bg-[var(--color-neon-blue)] text-black'
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              Create Room
            </button>
            <button
              onClick={() => { setMode('join'); setError(null); }}
              className={`px-8 py-3 font-bold text-sm uppercase tracking-widest transition-all duration-300 ${
                mode === 'join'
                  ? 'bg-[var(--color-neon-red)] text-black'
                  : 'bg-transparent text-gray-400 hover:text-white'
              }`}
            >
              Join Room
            </button>
          </div>
        </div>

        {/* Panels */}
        <AnimatePresence mode="wait">
          {mode === 'create' ? (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <form
                onSubmit={handleCreate}
                className="hud-panel p-8 max-w-md mx-auto rounded-lg space-y-6"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-neon-blue)] to-transparent opacity-50" />

                <h2 className="text-2xl font-bold uppercase tracking-widest text-[var(--color-neon-blue)]">
                  Create a Room
                </h2>
                <p className="text-sm text-gray-500 font-mono">
                  Start a new arena and share the code with your opponent.
                </p>

                <div>
                  <label htmlFor="create-name" className="block text-sm font-mono text-gray-400 mb-2 uppercase">
                    Fighter Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-neon-blue)] w-5 h-5" />
                    <input
                      id="create-name"
                      type="text"
                      value={fighterName}
                      onChange={(e) => setFighterName(e.target.value)}
                      className="w-full bg-black/50 border border-[var(--color-neon-blue)] rounded-none py-3 pl-10 pr-4 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[var(--color-neon-blue)] focus:border-transparent transition-all uppercase"
                      placeholder="PLAYER_ONE"
                      autoComplete="off"
                      maxLength={16}
                      disabled={loading}
                    />
                  </div>
                </div>

                {error && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[var(--color-neon-red)] text-sm font-mono"
                  >
                    {error}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={!fighterName.trim() || loading}
                  whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(0,240,255,0.5)' }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-transparent border-2 border-[var(--color-neon-blue)] text-[var(--color-neon-blue)] py-4 font-bold text-lg uppercase tracking-widest hover:bg-[var(--color-neon-blue)] hover:text-black transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Room'
                  )}
                </motion.button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="join"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <form
                onSubmit={handleJoin}
                className="hud-panel p-8 max-w-md mx-auto rounded-lg space-y-6"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-neon-red)] to-transparent opacity-50" />

                <h2 className="text-2xl font-bold uppercase tracking-widest text-[var(--color-neon-red)]">
                  Join a Room
                </h2>
                <p className="text-sm text-gray-500 font-mono">
                  Enter the 4-character room code to join the fight.
                </p>

                <div>
                  <label htmlFor="join-name" className="block text-sm font-mono text-gray-400 mb-2 uppercase">
                    Fighter Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-neon-red)] w-5 h-5" />
                    <input
                      id="join-name"
                      type="text"
                      value={fighterName}
                      onChange={(e) => setFighterName(e.target.value)}
                      className="w-full bg-black/50 border border-[var(--color-neon-red)] rounded-none py-3 pl-10 pr-4 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[var(--color-neon-red)] focus:border-transparent transition-all uppercase"
                      placeholder="PLAYER_TWO"
                      autoComplete="off"
                      maxLength={16}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="room-code" className="block text-sm font-mono text-gray-400 mb-2 uppercase">
                    Room Code
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-neon-red)] w-5 h-5" />
                    <input
                      id="room-code"
                      type="text"
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      className="w-full bg-black/50 border border-[var(--color-neon-red)] rounded-none py-3 pl-10 pr-4 text-white font-mono text-2xl tracking-[0.5em] text-center focus:outline-none focus:ring-2 focus:ring-[var(--color-neon-red)] focus:border-transparent transition-all uppercase"
                      placeholder="----"
                      autoComplete="off"
                      maxLength={4}
                      disabled={loading}
                    />
                  </div>
                </div>

                {error && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[var(--color-neon-red)] text-sm font-mono"
                  >
                    {error}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={!fighterName.trim() || roomCode.length !== 4 || loading}
                  whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(255,42,42,0.5)' }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-transparent border-2 border-[var(--color-neon-red)] text-[var(--color-neon-red)] py-4 font-bold text-lg uppercase tracking-widest hover:bg-[var(--color-neon-red)] hover:text-black transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Joining...
                    </>
                  ) : (
                    'Join Room'
                  )}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
