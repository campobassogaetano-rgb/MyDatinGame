
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { getUsersAction } from '@/app/actions';
import { Trophy, Star, Shield, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getLevelData } from '@/lib/levels';
import { GamePlayer } from '@/lib/game-data';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type RankedPlayer = GamePlayer & {
    rank: number;
};

export default function LeaderboardPage() {
    const [rankedPlayers, setRankedPlayers] = useState<RankedPlayer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        const fetchAndRankUsers = async () => {
            setIsLoading(true);
            const usersResult = await getUsersAction();
            if (usersResult.success && usersResult.users) {
                const usersArray: GamePlayer[] = Object.values(usersResult.users);

                const sortedPlayers = usersArray
                    .filter(u => u.level || u.lp) // Only rank players with game stats
                    .sort((a, b) => {
                        const levelA = a.level || 0;
                        const levelB = b.level || 0;
                        if (levelB !== levelA) return levelB - levelA;
                        return (b.lp || 0) - (a.lp || 0);
                    });

                const ranked: RankedPlayer[] = sortedPlayers.map((player, index) => ({
                    ...player,
                    rank: index + 1
                }));
                
                setRankedPlayers(ranked);
            }
            setIsLoading(false);
        };
        fetchAndRankUsers();
    }, []);

    return (
        <div className="min-h-screen game-body">
            <header className="bg-transparent fixed top-0 left-0 right-0 z-50 w-full">
                <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
                    <Link href="/home" className="flex items-center gap-2 lettrix-pulse">
                        <Image
                            src="https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/11zon_cropped.png?alt=media&token=5d8bee00-f0b3-4cd5-bf27-cffb5d7c2000"
                            alt="Lettrix Logo"
                            width={52}
                            height={17}
                            priority
                        />
                    </Link>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Link href="/home" passHref>
                                    <Button variant="outline" size="icon">
                                        <Home className="h-4 w-4" />
                                    </Button>
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Torna alla Home</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </header>

            <main className="max-w-4xl mx-auto pt-24 pb-6 px-4">
                <div className="text-center mb-12">
                    <h1 className="text-6xl font-extrabold font-headline text-primary animate-pulse">Classifica LettriX</h1>
                    <p className="text-muted-foreground mt-2 text-lg">Chi domina il regno delle parole?</p>
                </div>

                <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg p-4 border border-border">
                    <div className="space-y-3">
                        {isLoading ? (
                            <p className="text-center text-muted-foreground p-8">Caricamento classifica...</p>
                        ) : rankedPlayers.length > 0 ? (
                            rankedPlayers.map((player, index) => {
                                const levelInfo = getLevelData(player.level, player.gender);
                                const rank = index + 1;
                                let rankDisplay;
                                if (rank === 1) rankDisplay = <Trophy className="w-8 h-8 text-yellow-400" />;
                                else if (rank === 2) rankDisplay = <Trophy className="w-8 h-8 text-gray-400" />;
                                else if (rank === 3) rankDisplay = <Trophy className="w-8 h-8 text-yellow-600" />;
                                else rankDisplay = <span className="text-2xl font-bold w-12 text-center">{rank}</span>;

                                return (
                                    <div key={`${player.id}-${index}`} className="flex items-center p-3 bg-accent/50 rounded-md border border-border hover:bg-accent transition-colors">
                                        <div className="w-12 text-center">{rankDisplay}</div>
                                        <div className="flex items-center gap-3 flex-1 ml-4">
                                            <Image
                                                src={player.profilePhoto || `https://picsum.photos/seed/${player.id}/40/40`}
                                                alt={player.name || 'Avatar utente'}
                                                width={40}
                                                height={40}
                                                className="rounded-full"
                                            />
                                            <span className="font-semibold text-foreground">{player.name}</span>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            <div className="flex items-center gap-1 text-primary">
                                                <Shield className="h-4 w-4" />
                                                <span>Lv. {player.level}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-secondary">
                                                <Star className="h-4 w-4" />
                                                <span>{player.lp} LP</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-center text-muted-foreground p-8">Nessun giocatore in classifica. Inizia a giocare!</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
