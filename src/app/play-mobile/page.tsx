"use client";

import React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import GamePageMobile from '@/components/game/GamePageMobile';
import Loading from '@/app/loading';

export default function PlayMobilePage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tableId = searchParams.get('tableId');
  const playerId = searchParams.get('playerId');
  const playerCountStr = searchParams.get('playerCount');
  const playerCount = playerCountStr ? parseInt(playerCountStr, 10) : 0;

  const handleLeaveGame = () => {
    router.push('/game');
  };

  if (!tableId || !playerId || !playerCount) {
    return <Loading />;
  }

  return (
    <div className="game-body">
      <GamePageMobile
        tableId={tableId}
        playerId={playerId}
        playerCount={playerCount}
        onLeaveGame={handleLeaveGame}
      />
    </div>
  );
}
