"use client";

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Layers, Link2, Trash2, ArrowDownUp, MessageSquare, LogOut, Info, Users, Crown, Circle, HelpCircle } from 'lucide-react';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import BurracoChat from './BurracoChat';
import './BurracoGame.css';

// --- TIPI E DATI DI ESEMPIO ---

interface Card {
  value: string;
  suit: 'S' | 'H' | 'D' | 'C' | 'J'; // Spades, Hearts, Diamonds, Clubs, Joker
}

interface Player {
  id: string;
  name: string;
  avatar: string;
  cardCount: number;
  score: number;
  isSpectator?: boolean;
}

const getSuitSymbol = (suit: Card['suit']) => {
  const symbols: Record<Card['suit'], string> = { S: '♠', H: '♥', D: '♦', C: '♣', J: '🃏' };
  return symbols[suit];
};

const suitColors: Record<string, string> = {
    S: 'text-black',
    C: 'text-black',
    H: 'text-red-600',
    D: 'text-red-600',
    J: 'text-purple-600'
};

const cardOrder: Record<string, number> = {
    'K': 13, 'Q': 12, 'J': 11, '10': 10, '9': 9, '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2, 'A': 1
};


// --- COMPONENTI INTERNI ---

const CardComponent = ({ card, faceUp = true, className = '', style = {} }: { card: Card | null, faceUp?: boolean, className?: string, style?: React.CSSProperties }) => {
  if (!faceUp || !card) {
    return (
      <div className={cn("card card-back", className)} style={style}>
        <div className="card-back-design"></div>
      </div>
    );
  }
  
  return (
    <div className={cn("card", suitColors[card.suit], className)} style={style}>
      <div className="card-top-left">
        <span className="card-value">{card.value}</span>
        <span className="card-suit">{getSuitSymbol(card.suit)}</span>
      </div>
      <div className="card-center-suit">{getSuitSymbol(card.suit)}</div>
      <div className="card-bottom-right">
        <span className="card-value">{card.value}</span>
        <span className="card-suit">{getSuitSymbol(card.suit)}</span>
      </div>
    </div>
  );
};

const PlayerPanel = ({ player, position, isTurn, className }: { player: Player, position: string, isTurn: boolean, className?: string }) => (
    <div className={cn("player-panel", `player-panel-${position}`, isTurn && 'is-turn', className)}>
        <div className="player-avatar-container">
            <img src={player.avatar || '/placeholder-avatar.png'} alt={player.name} className="player-avatar" />
        </div>
        <div className="player-info">
            <div className="player-name">{player.name}</div>
            <div className="player-score">Punti: {player.score.toLocaleString('it-IT')}</div>
        </div>
    </div>
);

// --- COMPONENTE PRINCIPALE ---

interface BurracoGameProps {
  tableId: string;
  playerId: string;
  playerCount: number;
  onLeaveGame: () => void;
}

export default function BurracoGame({ tableId, playerId, playerCount, onLeaveGame }: BurracoGameProps) {
    const [isChatOpen, setIsChatOpen] = useState(false);
    
    // Dati Statici di Esempio per 4 giocatori
    const playersData: Player[] = [
        { id: playerId, name: 'NiclaMary', avatar: 'https://i.pravatar.cc/150?img=32', cardCount: 11, score: 1150 },
        { id: 'p2', name: 'Marco_87', avatar: 'https://i.pravatar.cc/150?img=52', cardCount: 11, score: 1150 },
        { id: 'p3', name: 'Sofia_K', avatar: 'https://i.pravatar.cc/150?img=31', cardCount: 11, score: 980 },
        { id: 'p4', name: 'Luca_99', avatar: 'https://i.pravatar.cc/150?img=60', cardCount: 11, score: 980 },
    ];

    const yourHand: Card[] = [
        { suit: "H", value: "3" }, { suit: "D", value: "8" }, { suit: "D", value: "9" }, { suit: "C", value: "8" }, { suit: "S", value: "K" },
        { suit: "S", value: "Q" }, { suit: "H", value: "J" }, { suit: "C", value: "10" }, { suit: "D", value: "A" }, { suit: "S", value: "7" }, { suit: "C", value: "7" }
    ];
    
    const meldsTeamNS = [
      [{value: 'A', suit: 'S'}, {value: '3', suit: 'S'}, {value: '2', suit: 'S'}],
      [{value: '9', suit: 'D'}, {value: '7', suit: 'D'}, {value: '8', suit: 'D'}]
    ];
    const meldsTeamEW = [
        [{value: 'K', suit: 'H'}, {value: 'K', suit: 'D'}, {value: 'K', suit: 'C'}]
    ];

    const currentTurnPlayerId = 'p4';

    // Assegnazione delle posizioni
    const me = playersData.find(p => p.id === playerId)!;
    const partner = playersData[1]; // Nord
    const opponentLeft = playersData[2]; // Ovest
    const opponentRight = playersData[3]; // Est

    const sortMeld = (meld: Card[]) => {
      const isRun = meld.every(c => c.suit === meld[0].suit);
      if (isRun) {
        return [...meld].sort((a, b) => (cardOrder[b.value] || 0) - (cardOrder[a.value] || 0));
      }
      return meld;
    };

    return (
        <div className="burraco-container">
            <PlayerPanel player={me} position="south" isTurn={me.id === currentTurnPlayerId} />
            <PlayerPanel player={partner} position="north" isTurn={partner.id === currentTurnPlayerId} className="player-panel-vertical" />
            
            <div className="top-area">
                <div className="opponent-hand-top" style={{ transform: 'translateX(5rem)' }}>
                    {Array.from({ length: partner.cardCount }).map((_, i) => (
                        <CardComponent key={i} faceUp={false} style={{ marginLeft: i > 0 ? '-55px' : '0' }}/>
                    ))}
                </div>
                 <div className={cn("flex items-center gap-1 p-2.5 player-panel-west", opponentLeft.id === currentTurnPlayerId && 'is-turn')}>
                    <div className="player-avatar-container">
                        <img src={opponentLeft.avatar || '/placeholder-avatar.png'} alt={opponentLeft.name} className="player-avatar" />
                    </div>
                    <div className="player-info">
                        <div className="player-name">{opponentLeft.name}</div>
                        <div className="player-score">Punti: {opponentLeft.score.toLocaleString('it-IT')}</div>
                    </div>
                </div>
                 <div className={cn("flex items-center gap-1 p-2.5 player-panel-east", opponentRight.id === currentTurnPlayerId && 'is-turn')}>
                    <div className="player-avatar-container">
                        <img src={opponentRight.avatar || '/placeholder-avatar.png'} alt={opponentRight.name} className="player-avatar" />
                    </div>
                    <div className="player-info">
                        <div className="player-name">{opponentRight.name}</div>
                        <div className="player-score">Punti: {opponentRight.score.toLocaleString('it-IT')}</div>
                    </div>
                </div>
            </div>

            <div className="left-area">
                 <div className="opponent-hand-top">
                    {Array.from({ length: opponentLeft.cardCount }).map((_, i) => (
                        <CardComponent key={i} faceUp={false} style={{ marginLeft: i > 0 ? '-50px' : '0' }}/>
                    ))}
                </div>
            </div>

            <div className="right-area">
                 <div className="opponent-hand-top">
                    {Array.from({ length: opponentRight.cardCount }).map((_, i) => (
                        <CardComponent key={i} faceUp={false} style={{ marginLeft: i > 0 ? '-50px' : '0' }}/>
                    ))}
                </div>
            </div>
            
            <div className="game-table">
                <div className="melds-area melds-left">
                    {meldsTeamNS.map((pile, i) => (
                        <div key={i} className="meld-pile">
                            {sortMeld(pile).map((card, j) => <CardComponent key={j} card={card} />)}
                        </div>
                    ))}
                </div>

                <div className="center-deck-area">
                    <div className="deck-stack">
                        <div className="deck-label">MAZZO (40)</div>
                        <CardComponent faceUp={false} />
                    </div>
                     <div className="deck-stack">
                        <div className="deck-label">SCARTI</div>
                        <CardComponent card={{ value: '7', suit: 'H' }} />
                    </div>
                </div>

                <div className="melds-area melds-right">
                     {meldsTeamEW.map((pile, i) => (
                        <div key={i} className="meld-pile">
                            {sortMeld(pile).map((card, j) => <CardComponent key={j} card={card} />)}
                        </div>
                    ))}
                </div>
            </div>

            <div className="your-hand-container">
                <div className="your-hand-rail">
                    {yourHand.map((card, i) => (
                        <div key={i} className="your-hand-card-wrapper" style={{ transform: `translateX(${i * 45}px)` }}>
                            <CardComponent card={card} />
                        </div>
                    ))}
                </div>
            </div>

             <div className="game-actions-panel">
                <TooltipProvider>
                    <Tooltip><TooltipTrigger asChild><Button variant="gameAction"><Layers /></Button></TooltipTrigger><TooltipContent><p>Cala Carte</p></TooltipContent></Tooltip>
                    <Tooltip><TooltipTrigger asChild><Button variant="gameAction"><Link2 /></Button></TooltipTrigger><TooltipContent><p>Attacca</p></TooltipContent></Tooltip>
                    <Tooltip><TooltipTrigger asChild><Button variant="gameAction"><Trash2 /></Button></TooltipTrigger><TooltipContent><p>Scarta</p></TooltipContent></Tooltip>
                    <Tooltip><TooltipTrigger asChild><Button variant="gameAction"><ArrowDownUp /></Button></TooltipTrigger><TooltipContent><p>Ordina</p></TooltipContent></Tooltip>
                </TooltipProvider>
            </div>

            <div className="bottom-right-panel">
                <div className="pozzetti-info">
                    <div className="pozzetto-status"><Crown className="text-yellow-400" /> N-S: Preso</div>
                    <div className="pozzetto-status"><Circle /> E-O: Disponibile</div>
                </div>
                <div className="utility-buttons">
                    <TooltipProvider>
                         <Tooltip><TooltipTrigger asChild><Button variant="utility" onClick={() => setIsChatOpen(true)}><MessageSquare /></Button></TooltipTrigger><TooltipContent><p>Chat</p></TooltipContent></Tooltip>
                         <Tooltip><TooltipTrigger asChild><Button variant="utility"><HelpCircle /></Button></TooltipTrigger><TooltipContent><p>Regole</p></TooltipContent></Tooltip>
                         <Tooltip><TooltipTrigger asChild><Button variant="utility" onClick={onLeaveGame}><LogOut /></Button></TooltipTrigger><TooltipContent><p>Abbandona</p></TooltipContent></Tooltip>
                    </TooltipProvider>
                </div>
            </div>
            
            <BurracoChat
                open={isChatOpen}
                onOpenChange={setIsChatOpen}
                tableId={tableId}
                playerId={playerId}
                playerName={me.name}
            />
        </div>
    );
}
