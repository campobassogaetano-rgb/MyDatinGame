"use client";

import React from "react";
import { useRouter } from 'next/navigation';
import LobbyPage from "@/components/game/LobbyPage";
import { useIsMobile } from "@/hooks/use-mobile";

export default function GameLobbyPage() {
  const router = useRouter();
  const isMobile = useIsMobile();

  const handleJoinTable = (tableId: string, playerId: string, playerName: string, playerCount: number) => {
    // Navigate to the actual game page with query parameters
    const params = new URLSearchParams({
      tableId,
      playerId,
      playerName,
      playerCount: playerCount.toString()
    });
    
    const targetPage = isMobile ? '/play-mobile' : '/play';
    router.push(`${targetPage}?${params.toString()}`);
  };

  return (
    <div className="game-body">
        <LobbyPage onJoinTable={handleJoinTable} />
    </div>
  );
}
