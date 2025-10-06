"use client";

import React from "react";
import { useRouter } from 'next/navigation';
import BurracoLobby from "@/components/burraco/BurracoLobby";

export default function BurracoPage() {
  const router = useRouter();

  const handleJoinTable = (tableId: string, playerId: string, playerName: string, playerCount: number) => {
    // Navigate to the actual game page with query parameters
    const params = new URLSearchParams({
      tableId,
      playerId,
      playerName,
      playerCount: playerCount.toString()
    });
    
    // Per ora usiamo lo stesso tavolo per desktop e mobile, ma possiamo differenziarli in futuro
    const targetPage = '/burraco-play'; 
    router.push(`${targetPage}?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
        <BurracoLobby onJoinTable={handleJoinTable} />
    </div>
  );
}
