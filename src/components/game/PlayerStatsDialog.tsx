
"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { GamePlayer } from "@/lib/game-data";
import { getLevelData } from "@/lib/levels";
import { Coins, Star } from "lucide-react";

interface PlayerStatsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: GamePlayer | null;
}

export default function PlayerStatsDialog({ open, onOpenChange, player }: PlayerStatsDialogProps) {
  if (!player) return null;

  const level = player.level || 1;
  const levelInfo = getLevelData(level, player.gender);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card/90 backdrop-blur-lg border-primary">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-primary font-headline text-center">{player.name}</DialogTitle>
        </DialogHeader>
        <div className="py-4 flex flex-col items-center gap-6">
          <div className="w-48 h-48 relative">
            <img
              src={levelInfo.badgeUrl}
              alt={levelInfo.title}
              className="object-contain w-full h-full"
              data-ai-hint={levelInfo.badgeHint}
            />
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">{levelInfo.title}</p>
          </div>
          <div className="w-full space-y-3">
            <div className="flex justify-between items-center bg-accent p-3 rounded-lg">
              <div className="flex items-center gap-2 font-semibold text-accent-foreground">
                <Star className="text-yellow-400" />
                <span>Punti Livello (LP)</span>
              </div>
              <span className="font-bold text-lg text-foreground">{player.lp ?? 0} / 100</span>
            </div>
            <div className="flex justify-between items-center bg-accent p-3 rounded-lg">
              <div className="flex items-center gap-2 font-semibold text-accent-foreground">
                <Coins className="text-yellow-400" />
                <span>Monete</span>
              </div>
              <span className="font-bold text-lg text-foreground">{(player.coins ?? 0).toLocaleString('it-IT')}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
