'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Swords } from 'lucide-react';

interface FaceoffOverlayProps {
  player1Name: string;
  player2Name: string;
  posterImage?: string; // base64 data URL or null
  isGenerating: boolean;
  onCountdownComplete: () => void;
}

export default function FaceoffOverlay({
  player1Name,
  player2Name,
  posterImage,
  isGenerating,
  onCountdownComplete
}: FaceoffOverlayProps) {
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showFight, setShowFight] = useState(false);
  const [posterRevealed, setPosterRevealed] = useState(false);

  // Start countdown when poster is ready
  useEffect(() => {
    if (posterImage && posterImage.length > 0 && !posterRevealed) {
      setPosterRevealed(true);
      // Show poster for 2 seconds, then start countdown
      const timer = setTimeout(() => {
        setCountdown(3);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [posterImage, posterRevealed]);

  // Start countdown immediately when server says no poster (empty string)
  useEffect(() => {
    if (posterImage === '' && countdown === null) {
      // Brief pause for VS display, then start countdown
      const timer = setTimeout(() => {
        setCountdown(3);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [posterImage, countdown]);

  // Auto-start countdown if generating takes too long (fallback)
  useEffect(() => {
    if (isGenerating && posterImage === undefined) {
      const timeout = setTimeout(() => {
        setCountdown(3);
      }, 15000);
      return () => clearTimeout(timeout);
    }
  }, [isGenerating, posterImage]);

  // Countdown logic
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      setShowFight(true);
      const timer = setTimeout(() => {
        onCountdownComplete();
      }, 1500);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, onCountdownComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Background energy effect */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.1)_0%,transparent_70%)]" />

      <AnimatePresence mode="wait">
        {/* Loading state while generating */}
        {isGenerating && !posterRevealed && countdown === null && (
          <motion.div
            key="generating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="text-center z-10"
          >
            {/* VS Display */}
            <div className="flex items-center gap-6 md:gap-12 mb-12">
              <motion.h3
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-2xl md:text-4xl font-bold text-[var(--color-neon-blue)] uppercase tracking-wider"
              >
                {player1Name}
              </motion.h3>

              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  rotate: [0, 5, -5, 0],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Swords className="w-12 h-12 md:w-16 md:h-16 text-white" />
              </motion.div>

              <motion.h3
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-2xl md:text-4xl font-bold text-[var(--color-neon-red)] uppercase tracking-wider"
              >
                {player2Name}
              </motion.h3>
            </div>

            <motion.p
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-gray-400 font-mono text-sm uppercase tracking-widest"
            >
              Generating your fight card...
            </motion.p>
          </motion.div>
        )}

        {/* Poster reveal */}
        {posterRevealed && posterImage && countdown === null && (
          <motion.div
            key="poster"
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, type: 'spring' }}
            className="w-full h-full flex items-center justify-center p-8"
          >
            <img
              src={posterImage}
              alt="Fight poster"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl shadow-cyan-500/20"
            />
          </motion.div>
        )}

        {/* Countdown */}
        {countdown !== null && countdown > 0 && !showFight && (
          <motion.div
            key={`countdown-${countdown}`}
            initial={{ scale: 2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="z-10"
          >
            <span className="text-[12rem] md:text-[16rem] font-bold text-white leading-none drop-shadow-[0_0_30px_rgba(255,255,255,0.5)]">
              {countdown}
            </span>
          </motion.div>
        )}

        {/* FIGHT! */}
        {showFight && (
          <motion.div
            key="fight"
            initial={{ scale: 3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, type: 'spring', stiffness: 200 }}
            className="z-10"
          >
            <h2 className="text-[8rem] md:text-[12rem] font-bold text-[var(--color-neon-red)] uppercase leading-none glitch-text drop-shadow-[0_0_50px_rgba(255,42,42,0.8)]">
              FIGHT!
            </h2>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Poster in background during countdown */}
      {posterImage && countdown !== null && (
        <div className="absolute inset-0 opacity-30">
          <img
            src={posterImage}
            alt=""
            className="w-full h-full object-cover blur-sm"
          />
        </div>
      )}
    </motion.div>
  );
}
