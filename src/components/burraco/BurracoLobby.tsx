"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { database } from "@/lib/firebase";
import { ref, onValue, set, get, update, remove, runTransaction, off } from "firebase/database";
import { Users, Search, Play, Home, Coins, Gift, RefreshCw, Crown, Info, VenetianMask } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Button, buttonVariants } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "../ui/dialog";
import { grantDailyBonusAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import { permanentBurracoTables } from "@/lib/burraco-tables";

export interface TableData {
  id: string;
  name: string;
  maxPlayers: number;
  players?: Record<string, {id: string; name: string; userId: string; avatar?: string; }>;
  playerCount: number;
  isPermanent?: boolean;
  gameState?: string;
  createdAt?: number;
}

export default function BurracoLobby({ onJoinTable }: { onJoinTable: (tableId: string, playerId: string, playerName: string, playerCount: number) => void }) {
  const { toast } = useToast();
  const [tables, setTables] = useState<TableData[]>([]);
  const [isJoining, setIsJoining] = useState<string | null>(null);
  const [tableName, setTableName] = useState("");
  const [friendName, setFriendName] = useState("");
  const [activeTab, setActiveTab] = useState('all');

  const [nickname, setNickname] = useState("");
  const [userCoins, setUserCoins] = useState<number | null>(null);
  const [lastBonusGranted, setLastBonusGranted] = useState('');
  
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const savedNickname = localStorage.getItem('lettrix-nickname');
    if (savedNickname) setNickname(savedNickname);
    
    const savedUserId = localStorage.getItem('lettrix-id');
    if(savedUserId) setUserId(savedUserId);
  }, []);

  useEffect(() => {
    if (userId) {
        const userRef = ref(database, `users/${userId}`);
        const listener = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                const userData = snapshot.val();
                setUserCoins(userData.coins);
                setLastBonusGranted(userData.lastBonusGranted);
            }
        });
        return () => off(userRef, 'value', listener);
    }
  }, [userId]);

  const handleClaimBonus = async () => {
    if (!userId) return;
    const result = await grantDailyBonusAction(userId);
    if (result.success && result.bonusGranted) {
        toast({ title: "Bonus Riscattato!", description: result.message });
    } else {
        toast({ title: "Bonus non disponibile", description: result.message || result.error, variant: "destructive" });
    }
  };
  
   useEffect(() => {
    const tablesRef = ref(database, 'tables');
    
    permanentBurracoTables.forEach(async (permTable) => {
        const tableRef = ref(database, `tables/${permTable.id}`);
        const snapshot = await get(tableRef);
        if (!snapshot.exists()) {
            await set(tableRef, { ...permTable, playerCount: 0, gameState: 'waiting', createdAt: Date.now() });
        }
    });

    const unsubscribe = onValue(tablesRef, (snapshot) => {
        const tablesFromDb = snapshot.val() || {};
        const tablesList: TableData[] = Object.keys(tablesFromDb)
            .filter(tableId => tableId.startsWith('burraco_')) // Filtra solo tavoli di burraco
            .map(tableId => {
                const tableData = tablesFromDb[tableId];
                return {
                    ...tableData,
                    id: tableId,
                    playerCount: tableData.players ? Object.keys(tableData.players).length : 0,
                };
            });
        setTables(tablesList);
    });

    return () => unsubscribe();
  }, []);


  const handleJoin = async (table: TableData) => {
    const displayName = localStorage.getItem('lettrix-nickname');
    const userAvatar = localStorage.getItem('lettrix-profilePhoto');

    if (!displayName || !displayName.trim()) {
      toast({ title: "Errore", description: "Nickname non trovato. Effettua di nuovo il login.", variant: "destructive" });
      return;
    }
    const userId = localStorage.getItem('lettrix-id');
    if (!userId) {
      toast({ title: "Errore", description: "ID Utente non trovato. Effettua di nuovo il login.", variant: "destructive" });
      return;
    }

    setIsJoining(table.id);

    const tableRef = ref(database, `tables/${table.id}`);
    const newPlayerId = `player${Date.now()}`;
    
    const newPlayer = {
      id: newPlayerId,
      name: displayName.trim(),
      userId: userId,
      avatar: userAvatar || null,
      score: 0,
      wordsList: [],
    };

    try {
      const { committed, snapshot } = await runTransaction(tableRef, (currentData) => {
        if (!currentData) {
          return;
        }

        if (!currentData.players) {
          currentData.players = {};
        }

        const existingPlayerEntry = Object.entries(currentData.players).find(
          ([pId, pData]: [string, any]) => pData.userId === userId
        );

        if (existingPlayerEntry) {
          delete currentData.players[existingPlayerEntry[0]];
        }
        
        const currentPlayersCount = Object.keys(currentData.players).length;

        if (currentPlayersCount >= currentData.maxPlayers) {
          return; 
        }
        
        currentData.players[newPlayerId] = newPlayer;
        currentData.playerCount = Object.keys(currentData.players).length;
        
        return currentData;
      });

      if (committed) {
        onJoinTable(table.id, newPlayerId, displayName.trim(), table.maxPlayers);
      } else {
        const currentTableState = snapshot.val();
        const isUserAlreadyIn = Object.values(currentTableState?.players || {}).some(
            (p: any) => p.userId === userId
        );

        if (isUserAlreadyIn) {
            toast({ title: "Già nel tavolo!", description: "Stai per essere reindirizzato...", variant: "default" });
            const existingPlayer = Object.values(currentTableState.players).find((p: any) => p.userId === userId)!;
            onJoinTable(table.id, existingPlayer.id, existingPlayer.name, table.maxPlayers);
        } else {
            toast({ title: "Tavolo Pieno", description: "Il tavolo a cui stai cercando di unirti è pieno.", variant: "destructive" });
            setIsJoining(null);
        }
      }
    } catch (error) {
      console.error("Error joining table:", error);
      toast({ title: "Errore di Rete", description: "Impossibile unirsi al tavolo. Riprova.", variant: "destructive" });
      setIsJoining(null);
    }
  };

  const handleFindAndJoinTable = async () => {
    // Logica identica a LobbyPage.tsx
  };
  
  const getVisibleTables = () => {
    let filtered = tables;
    if(tableName) {
        filtered = filtered.filter(t => t.name.toLowerCase().includes(tableName.toLowerCase()));
    }
    switch (activeTab) {
      case '2p': return filtered.filter(t => t.maxPlayers === 2);
      case '4p': return filtered.filter(t => t.maxPlayers === 4);
      default: return filtered;
    }
  }

  const isBonusAvailable = userCoins === 0 && lastBonusGranted !== new Date().toISOString().split('T')[0];

  return (
    <div 
        className="fixed inset-0 p-4 text-white font-serif flex flex-col"
        style={{ background: 'radial-gradient(circle, #3a5a40 0%, #1a2a1f 100%)' }}
    >
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] opacity-10"></div>
      
      <header className="flex justify-between items-center text-center mb-6 relative z-10">
        <Link href="/home" passHref>
          <Button variant="ghost" className="text-amber-300 hover:bg-white/10 hover:text-white">
            <Home className="mr-2"/> Torna alla Home
          </Button>
        </Link>
        <div className="text-center">
            <h1 className="text-5xl font-bold text-amber-300" style={{ fontFamily: "'Cinzel', serif", textShadow: '2px 2px 5px rgba(0,0,0,0.7)'}}>Sala Burraco</h1>
            <p className="text-lg text-white/70">Il Club esclusivo del Burraco online</p>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-amber-300 font-bold bg-black/30 px-3 py-2 rounded-lg text-lg">
                <Coins className="h-6 w-6" />
                <span>{userCoins === null ? '...' : userCoins.toLocaleString('it-IT')}</span>
            </div>
             {isBonusAvailable && (
                <button onClick={handleClaimBonus} className="animate-pulse" title="Richiedi bonus 250 monete!">
                    <Gift className="h-8 w-8 text-green-400" />
                </button>
             )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0 relative z-10">
        
        {/* Pannello Sinistro - Ricerca e Info */}
        <div className="lg:col-span-1 flex flex-col gap-6 p-6 rounded-lg bg-black/30 backdrop-blur-sm border-2 border-amber-800/50 shadow-2xl">
          <div className="space-y-2 text-center">
              <h3 className="text-xl font-semibold text-amber-300">Benvenuto, {nickname || "Giocatore"}</h3>
              <p className="text-sm text-white/60">Trova un tavolo o entra in una partita veloce.</p>
          </div>
          
          <Input 
              placeholder="Cerca un tavolo per nome..." 
              className="bg-white/5 border-amber-800/50 h-12 text-lg text-white focus:border-amber-300 focus:ring-amber-300/50"
              value={tableName} 
              onChange={(e) => setTableName(e.target.value)}
          />
          
          <div className="flex justify-around items-center mt-auto">
             <Button onClick={handleFindAndJoinTable} size="lg" className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold text-lg h-14 rounded-lg shadow-lg">
                <Search className="mr-2"/> Cerca Tavolo
             </Button>
          </div>
        </div>

        {/* Pannello Destro - Lista Tavoli */}
        <div className="lg:col-span-3 flex flex-col min-h-0">
          <div className="flex justify-between items-baseline mb-4 px-2">
            <h2 className="text-3xl text-amber-200" style={{fontFamily: "'Cinzel', serif"}}>Tavoli Disponibili</h2>
             <div className="flex space-x-2 p-1 rounded-lg bg-black/30 border border-amber-900/50">
              <button onClick={() => setActiveTab('all')} className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${activeTab === 'all' ? 'bg-amber-700/80 text-white shadow-md' : 'text-amber-300/70 hover:bg-white/10'}`}>Tutti</button>
              <button onClick={() => setActiveTab('2p')} className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${activeTab === '2p' ? 'bg-amber-700/80 text-white shadow-md' : 'text-amber-300/70 hover:bg-white/10'}`}>2 Giocatori</button>
              <button onClick={() => setActiveTab('4p')} className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${activeTab === '4p' ? 'bg-amber-700/80 text-white shadow-md' : 'text-amber-300/70 hover:bg-white/10'}`}>4 Giocatori</button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 rounded-lg bg-black/20 backdrop-blur-sm border-2 border-amber-800/50 min-h-0 shadow-inner">
            <BurracoTableGrid tables={getVisibleTables()} onJoinTable={handleJoin} isJoining={isJoining} />
          </div>
        </div>
      </div>
    </div>
  );
}

function BurracoTableGrid({ tables, onJoinTable, isJoining }: { tables: TableData[], onJoinTable: (table: TableData) => void, isJoining: string | null }) {
    if (tables.length === 0) {
      return <p className="text-white/60 text-center italic mt-4">Nessun tavolo disponibile. Creane uno!</p>
    }
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tables.map(table => {
                 const isFull = table.playerCount >= table.maxPlayers;
                 return (
                  <div key={table.id} className="flex flex-col p-4 rounded-lg bg-gradient-to-br from-green-900/40 to-green-800/20 border border-green-700/30 hover:border-amber-400/50 transition-all duration-300 shadow-lg hover:shadow-amber-900/30">
                    <div className="flex-1 mb-4">
                      <h3 className="font-bold text-amber-200 text-xl truncate" style={{fontFamily: "'Cinzel', serif"}}>{table.name}</h3>
                      <div className="flex items-center gap-4 text-white/60 text-xs mt-1">
                        <span><Users className="inline-block mr-1 h-3 w-3"/>{table.maxPlayers} Giocatori</span>
                        <span><VenetianMask className="inline-block mr-1 h-3 w-3"/>{table.isPermanent ? "Pubblico" : "Privato"}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="flex -space-x-2">
                            {Array.from({ length: table.maxPlayers }).map((_, i) => {
                                const player = table.players ? Object.values(table.players)[i] : null;
                                return (
                                    <div key={i} className={`w-8 h-8 rounded-full border-2 border-amber-900/50 flex items-center justify-center ${player ? 'bg-amber-400' : 'bg-black/40'}`}>
                                        {player ? <Crown className="h-4 w-4 text-black"/> : <span className="text-xs text-white/50">{i+1}</span>}
                                    </div>
                                )
                            })}
                        </div>
                      <Button onClick={() => onJoinTable(table)} size="sm" className="bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-md shadow-md disabled:bg-gray-600" disabled={isFull || !!isJoining}>
                        {isJoining === table.id ? 'Entrando...' : (isFull ? 'Pieno' : 'Siediti')}
                      </Button>
                    </div>
                  </div>
                 );
            })}
        </div>
    );
}
