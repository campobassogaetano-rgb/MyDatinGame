
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GamePlayer } from "@/lib/game-data";

interface FinalScoreboardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  players: (GamePlayer & { score: number, words: number })[];
  onRestart: () => void;
  onReturnToLobby: () => void;
}

export default function FinalScoreboard({ open, onOpenChange, players, onRestart, onReturnToLobby }: FinalScoreboardProps) {
  
  // Players are already sorted from GamePage
  const sortedPlayers = players;

  const handleLobbyReturn = () => {
    onReturnToLobby(); 
    onOpenChange(false);
  }

  const handleRestart = () => {
    onRestart();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) {
            handleLobbyReturn();
        }
        onOpenChange(isOpen);
    }}>
      <DialogContent className="bg-background/80 backdrop-blur-lg border-4 border-primary">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold text-primary text-center font-headline">🏆 Classifica Finale</DialogTitle>
          <DialogDescription className="text-center text-foreground/80">Risultati della partita.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 my-6">
          {sortedPlayers.map((player, index) => {
            const position = index + 1;
            const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : '🏅';
            return (
              <div key={player.id} className={`flex justify-between items-center p-3 rounded-lg ${position === 1 ? 'bg-primary/30 border border-primary/50' : 'bg-card/50 border border-border'}`}>
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{medal}</span>
                  <div>
                    <div className="font-semibold text-foreground">{player.name}</div>
                    <div className="text-sm text-foreground/70">{player.words} parole</div>
                  </div>
                </div>
                <div className="text-lg font-bold text-primary">{player.score}</div>
              </div>
            )
          })}
        </div>
        <DialogFooter className="flex flex-col gap-2 sm:flex-row">
           <Button onClick={handleLobbyReturn} className="w-full conceptual-button">
            Torna alla Lobby
          </Button>
          <Button onClick={handleRestart} className="w-full conceptual-button" style={{'--primary': 'hsl(var(--secondary))', color: 'white'} as React.CSSProperties}>
            Nuova Sfida
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
