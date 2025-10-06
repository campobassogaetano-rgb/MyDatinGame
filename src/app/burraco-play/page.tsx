"use client";

import React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import BurracoGame from '@/components/burraco/BurracoGame';
import Loading from '@/app/loading';
import '@/components/burraco/BurracoGame.css';

export default function PlayBurracoPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tableId = searchParams.get('tableId');
  const playerId = searchParams.get('playerId');
  const playerCountStr = searchParams.get('playerCount');
  const playerCount = playerCountStr ? parseInt(playerCountStr, 10) : 0;

  const handleLeaveGame = () => {
    router.push('/burraco');
  };

  if (!tableId || !playerId || !playerCount) {
    return <Loading />;
  }

  return (
    <BurracoGame
      tableId={tableId}
      playerId={playerId}
      playerCount={playerCount}
      onLeaveGame={handleLeaveGame}
    />
  );
}
