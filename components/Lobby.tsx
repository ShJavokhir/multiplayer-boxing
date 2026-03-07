'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { User, Shield, Swords } from 'lucide-react';

interface LobbyProps {
  onJoin: (name: string) => void;
}

export default function Lobby({ onJoin }: LobbyProps) {
  const [name, setName] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setIsSearching(true);
    // Simulate matchmaking delay
    setTimeout(() => {
      onJoin(name);
    }, 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-black/80 z-0" />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="hud-panel p-8 md:p-12 max-w-lg w-full z-10 rounded-xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-neon-blue)] to-transparent opacity-50" />
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-neon-red)] to-transparent opacity-50" />

        <h2 className="text-3xl font-bold mb-8 text-center uppercase tracking-widest text-[var(--color-neon-blue)]">
          Combatant Registration
        </h2>

        {!isSearching ? (
          <form onSubmit={handleJoin} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-mono text-gray-400 mb-2 uppercase">
                Enter Callsign
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-neon-blue)] w-5 h-5" />
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-black/50 border border-[var(--color-neon-blue)] rounded-none py-3 pl-10 pr-4 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[var(--color-neon-blue)] focus:border-transparent transition-all"
                  placeholder="PLAYER_ONE"
                  autoComplete="off"
                  maxLength={16}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-8">
              <div className="border border-gray-800 p-4 text-center rounded bg-black/30">
                <Shield className="w-8 h-8 mx-auto mb-2 text-gray-500" />
                <p className="text-xs font-mono text-gray-400 uppercase">Defense</p>
              </div>
              <div className="border border-gray-800 p-4 text-center rounded bg-black/30">
                <Swords className="w-8 h-8 mx-auto mb-2 text-gray-500" />
                <p className="text-xs font-mono text-gray-400 uppercase">Offense</p>
              </div>
            </div>

            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full bg-[var(--color-neon-blue)] text-black font-bold py-4 uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-8"
            >
              Enter Matchmaking
            </button>
          </form>
        ) : (
          <div className="text-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="inline-block mb-6"
            >
              <CrosshairIcon className="w-16 h-16 text-[var(--color-neon-red)]" />
            </motion.div>
            <h3 className="text-xl font-mono text-[var(--color-neon-red)] uppercase glitch-text mb-2">
              Searching for Opponent
            </h3>
            <p className="text-sm text-gray-500 font-mono">
              Establishing secure WebRTC connection...
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}

function CrosshairIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="22" x2="18" y1="12" y2="12" />
      <line x1="6" x2="2" y1="12" y2="12" />
      <line x1="12" x2="12" y1="6" y2="2" />
      <line x1="12" x2="12" y1="22" y2="18" />
    </svg>
  );
}
