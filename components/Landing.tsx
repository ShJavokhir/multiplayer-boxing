'use client';

import { motion } from 'motion/react';
import { Crosshair, Zap, Activity } from 'lucide-react';

interface LandingProps {
  onStart: () => void;
}

export default function Landing({ onStart }: LandingProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [transform:perspective(500px)_rotateX(60deg)] origin-bottom opacity-50" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center max-w-3xl px-4"
      >
        <motion.div 
          className="mb-6 inline-block"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        >
          <Crosshair className="w-16 h-16 text-[var(--color-neon-blue)] opacity-80" />
        </motion.div>
        
        <h1 className="text-6xl md:text-8xl font-bold mb-4 tracking-tighter uppercase glitch-text">
          ShadowStrike
        </h1>
        
        <p className="text-xl md:text-2xl text-gray-400 mb-12 font-mono tracking-widest uppercase">
          Your body is the controller
        </p>
        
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

        <motion.button
          whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(0,240,255,0.5)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onStart}
          className="bg-transparent border-2 border-[var(--color-neon-blue)] text-[var(--color-neon-blue)] px-12 py-4 rounded-none font-bold text-xl uppercase tracking-widest hover:bg-[var(--color-neon-blue)] hover:text-black transition-all duration-300"
        >
          Initialize Combat
        </motion.button>
      </motion.div>
    </div>
  );
}
