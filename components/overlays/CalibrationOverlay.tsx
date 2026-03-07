'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Check, X, Loader2 } from 'lucide-react';

interface CalibrationOverlayProps {
  player1Status: 'checking' | 'passed' | 'failed';
  player2Status: 'checking' | 'passed' | 'failed';
  hint?: string;
  onComplete?: () => void;
}

export default function CalibrationOverlay({
  player1Status,
  player2Status,
  hint,
  onComplete
}: CalibrationOverlayProps) {
  const bothPassed = player1Status === 'passed' && player2Status === 'passed';

  useEffect(() => {
    if (bothPassed && onComplete) {
      const timer = setTimeout(onComplete, 1000);
      return () => clearTimeout(timer);
    }
  }, [bothPassed, onComplete]);

  const renderStatus = (status: 'checking' | 'passed' | 'failed', label: string, color: string) => (
    <div className="flex flex-col items-center gap-3">
      <div className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
        status === 'passed' ? 'border-green-400 bg-green-400/20' :
        status === 'failed' ? 'border-red-500 bg-red-500/20' :
        `border-[${color}] bg-[${color}]/10`
      }`}>
        {status === 'checking' && <Loader2 className="w-8 h-8 animate-spin" style={{ color }} />}
        {status === 'passed' && <Check className="w-8 h-8 text-green-400" />}
        {status === 'failed' && <X className="w-8 h-8 text-red-500" />}
      </div>
      <span className="font-mono text-sm uppercase tracking-widest text-gray-400">{label}</span>
      <span className={`font-mono text-xs uppercase ${
        status === 'passed' ? 'text-green-400' :
        status === 'failed' ? 'text-red-500' :
        'text-gray-500'
      }`}>
        {status === 'checking' ? 'Analyzing...' : status === 'passed' ? 'Ready!' : 'Adjust position'}
      </span>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center"
    >
      {/* Fighting stance silhouette hint */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <Shield className="w-20 h-20 text-[var(--color-neon-blue)] mx-auto mb-6 opacity-60" />

        <h2 className="text-4xl md:text-6xl font-bold uppercase tracking-wider text-white mb-4 glitch-text">
          Raise Your Fists
        </h2>
        <p className="text-lg text-gray-400 font-mono uppercase tracking-widest">
          Get into fighting stance
        </p>
      </motion.div>

      {/* Player status indicators */}
      <div className="flex items-center gap-16 md:gap-24 mb-12">
        {renderStatus(player1Status, 'Player 1', 'var(--color-neon-blue)')}
        <div className="text-3xl font-bold text-gray-600 uppercase">VS</div>
        {renderStatus(player2Status, 'Player 2', 'var(--color-neon-red)')}
      </div>

      {/* Hint text for failed calibration */}
      <AnimatePresence>
        {hint && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-[var(--color-neon-red)] font-mono text-sm uppercase tracking-wider"
          >
            {hint}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Both passed message */}
      <AnimatePresence>
        {bothPassed && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-8"
          >
            <p className="text-2xl font-bold text-green-400 uppercase tracking-widest">
              Calibration Complete!
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
