"use client";

import { useSearchParams } from 'next/navigation';
import GameTable from '@/components/nomi-cose-citta/GameTable';
import Categories from '@/components/nomi-cose-citta/Categories';
import Results from '@/components/nomi-cose-citta/Results';
import Loading from '@/app/loading';
import { useState, useEffect } from 'react';
import { database } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import "@/components/nomi-cose-citta/NomiCoseCitta.css";

type GameState = 'waiting' | 'playing' | 'scoring' | 'finished';

export default function NomiCoseCittaPlayPage() {
    const searchParams = useSearchParams();
    const roomCode = searchParams.get('room');
    const playerId = localStorage.getItem('lettrix-id');

    const [gameState, setGameState] = useState<GameState>('waiting');
    const [players, setPlayers] = useState([]);
    const [currentLetter, setCurrentLetter] = useState('');
    const [timeLeft, setTimeLeft] = useState(180);
    const [isHost, setIsHost] = useState(false);
    const [allAnswers, setAllAnswers] = useState({});
    const [scores, setScores] = useState({});
    const [currentRound, setCurrentRound] = useState(1);

    useEffect(() => {
        if (!roomCode) return;

        const roomRef = ref(database, `nomi-cose-citta/${roomCode}`);
        const unsubscribe = onValue(roomRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setGameState(data.gameState || 'waiting');
                setPlayers(data.players ? Object.values(data.players) : []);
                setCurrentLetter(data.currentLetter || '');
                setTimeLeft(data.timeLeft !== undefined ? data.timeLeft : 180);
                setIsHost(Object.values(data.players || {})[0]?.id === playerId);
                setAllAnswers(data.allAnswers || {});
                setScores(data.scores || {});
                setCurrentRound(data.currentRound || 1);
            }
        });

        return () => unsubscribe();
    }, [roomCode, playerId]);


    if (!roomCode || !playerId) {
        return <Loading />;
    }

    return (
        <div className="container">
            <div className="header">
                <h1 className="title">NOMI, COSE E CITTÀ</h1>
                <p className="subtitle">Retro Edition • Multiplayer 2-8 Giocatori</p>
            </div>
            
            {gameState === 'playing' && (
                 <>
                    <GameTable players={players} finishedPlayers={[]} currentPlayerId={playerId} />
                    <Categories letter={currentLetter} />
                </>
            )}

            {gameState === 'scoring' && (
                <Results 
                    allAnswers={allAnswers} 
                    players={players} 
                    categories={[]} 
                    letter={currentLetter}
                    scores={scores}
                    currentRound={currentRound}
                />
            )}

            { (gameState === 'waiting' || gameState === 'finished') && (
                 <GameTable players={players} finishedPlayers={[]} currentPlayerId={playerId} />
            )}

        </div>
    );
}
