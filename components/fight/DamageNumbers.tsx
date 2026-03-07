'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface DamageEntry {
  id: number;
  text: string;
  color: string;
  side: 'left' | 'right';
}

interface DamageNumbersProps {
  lastEvent: Record<string, unknown> | null;
  player1Name: string;
  player2Name: string;
}

let nextId = 0;

export default function DamageNumbers({ lastEvent, player1Name, player2Name }: DamageNumbersProps) {
  const [entries, setEntries] = useState<DamageEntry[]>([]);

  useEffect(() => {
    if (!lastEvent || !lastEvent.type) return;

    const eventType = lastEvent.type as string;
    const defender = lastEvent.defender as string | undefined;
    const damage = lastEvent.damage as number | undefined;
    const isCombo = lastEvent.isCombo as boolean | undefined;
    const comboCount = lastEvent.comboCount as number | undefined;

    let text = '';
    let color = '';
    const side: 'left' | 'right' = defender === player1Name ? 'left' : 'right';

    switch (eventType) {
      case 'hit':
        text = `-${damage || 15}`;
        color = isCombo ? 'text-yellow-400' : 'text-[var(--color-neon-red)]';
        if (comboCount && comboCount >= 3) {
          text += ` COMBO x${comboCount}!`;
        }
        break;
      case 'blocked':
        text = 'BLOCKED';
        color = 'text-[var(--color-neon-blue)]';
        break;
      case 'dodged':
        text = 'DODGED';
        color = 'text-green-400';
        break;
      case 'clash':
        text = 'CLASH!';
        color = 'text-white';
        break;
      default:
        return;
    }

    const entry: DamageEntry = { id: nextId++, text, color, side };
    setEntries(prev => [...prev, entry]);

    // Remove after animation
    setTimeout(() => {
      setEntries(prev => prev.filter(e => e.id !== entry.id));
    }, 1200);
  }, [lastEvent, player1Name, player2Name]);

  return (
    <div className="absolute inset-0 pointer-events-none z-35 overflow-hidden">
      <AnimatePresence>
        {entries.map(entry => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 1, y: 0, scale: 0.8 }}
            animate={{ opacity: 0, y: -80, scale: 1.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className={`absolute top-1/3 ${entry.side === 'left' ? 'left-1/4' : 'right-1/4'} -translate-x-1/2`}
          >
            <span className={`font-bold text-3xl md:text-4xl font-mono ${entry.color} drop-shadow-[0_0_10px_rgba(0,0,0,0.8)]`}>
              {entry.text}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
