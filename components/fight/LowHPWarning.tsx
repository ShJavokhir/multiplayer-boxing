'use client';

import { motion } from 'motion/react';

interface LowHPWarningProps {
  side: 'left' | 'right';
  active: boolean;
}

export default function LowHPWarning({ side, active }: LowHPWarningProps) {
  if (!active) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0.3, 0.6, 0.3] }}
      transition={{ duration: 1.5, repeat: Infinity }}
      className={`absolute inset-0 pointer-events-none z-15 ${
        side === 'left'
          ? 'bg-gradient-to-r from-red-900/40 via-transparent to-transparent'
          : 'bg-gradient-to-l from-red-900/40 via-transparent to-transparent'
      }`}
      style={{
        left: side === 'left' ? 0 : '50%',
        width: '50%',
      }}
    />
  );
}
