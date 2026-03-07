'use client';

import { useState } from 'react';
import Landing from '@/components/Landing';
import Lobby from '@/components/Lobby';
import FightScreen from '@/components/FightScreen';

type GameState = 'landing' | 'lobby' | 'fight';

export default function Home() {
  const [gameState, setGameState] = useState<GameState>('landing');
  const [playerName, setPlayerName] = useState('');

  const handleStart = () => {
    setGameState('lobby');
  };

  const handleJoinMatch = (name: string) => {
    setPlayerName(name);
    setGameState('fight');
  };

  const handleLeaveMatch = () => {
    setGameState('landing');
    setPlayerName('');
  };

  return (
    <main className="min-h-screen bg-black text-white relative font-sans">
      <div className="scanline" />
      
      {gameState === 'landing' && <Landing onStart={handleStart} />}
      {gameState === 'lobby' && <Lobby onJoin={handleJoinMatch} />}
      {gameState === 'fight' && <FightScreen playerName={playerName} onLeave={handleLeaveMatch} />}
    </main>
  );
}
