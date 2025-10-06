"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { database } from '@/lib/firebase';
import { ref, set, get, push, update } from 'firebase/database';
import { useToast } from '@/hooks/use-toast';

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function Lobby() {
    const router = useRouter();
    const { toast } = useToast();
    const [playerName, setPlayerName] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [isJoining, setIsJoining] = useState(false);

    useEffect(() => {
        setPlayerName(localStorage.getItem('lettrix-nickname') || '');
    }, []);

    const handleCreateRoom = async () => {
        const userId = localStorage.getItem('lettrix-id');
        if (!playerName.trim() || !userId) {
            toast({ title: 'Nome richiesto', description: 'Per favore, inserisci il tuo nome.', variant: 'destructive'});
            return;
        }

        const newRoomCode = generateRoomCode();
        const roomRef = ref(database, `nomi-cose-citta/${newRoomCode}`);
        
        const newPlayer = {
            id: userId,
            name: playerName,
            score: 0,
            isHost: true,
            avatar: localStorage.getItem('lettrix-profilePhoto') || '',
        };

        await set(roomRef, {
            players: { [userId]: newPlayer },
            gameState: 'waiting',
            createdAt: Date.now(),
        });
        
        router.push(`/nomi-cose-citta-play?room=${newRoomCode}`);
    };
    
    const handleJoinRoom = async () => {
        const userId = localStorage.getItem('lettrix-id');
        if (!playerName.trim() || !roomCode.trim() || !userId) {
             toast({ title: 'Campi richiesti', description: 'Inserisci nome e codice stanza.', variant: 'destructive'});
            return;
        }

        const roomRef = ref(database, `nomi-cose-citta/${roomCode.toUpperCase()}`);
        const snapshot = await get(roomRef);

        if (snapshot.exists()) {
            const roomData = snapshot.val();
            if (Object.keys(roomData.players || {}).length >= 8) {
                toast({ title: 'Stanza Piena', variant: 'destructive' });
                return;
            }
            
            const newPlayer = {
                id: userId,
                name: playerName,
                score: 0,
                isHost: false,
                 avatar: localStorage.getItem('lettrix-profilePhoto') || '',
            };
            
            await update(ref(database, `nomi-cose-citta/${roomCode.toUpperCase()}/players`), {
                [userId]: newPlayer
            });

            router.push(`/nomi-cose-citta-play?room=${roomCode.toUpperCase()}`);

        } else {
            toast({ title: 'Stanza non trovata', variant: 'destructive' });
        }
    };


    return (
        <div className="container">
            <div className="header">
                <h1 className="title">NOMI, COSE E CITTÀ</h1>
                <p className="subtitle">Retro Edition • Multiplayer 2-8 Giocatori</p>
            </div>

            <div className="game-screen active">
                <div className="lobby-screen">
                    <h2>🎮 Entra nel Gioco</h2>
                    
                    <div className="player-input">
                        <input type="text" value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Il tuo nome" maxLength={15} />
                    </div>
                    
                    <button className="retro-button" onClick={handleCreateRoom}>Crea Stanza</button>
                    <button className="retro-button" onClick={() => setIsJoining(true)}>Unisciti a Stanza</button>
                    
                    {isJoining && (
                        <div style={{ marginTop: '20px' }}>
                            <input type="text" value={roomCode} onChange={(e) => setRoomCode(e.target.value)} placeholder="Codice Stanza" maxLength={6} style={{marginRight: '10px'}}/>
                            <button className="retro-button" onClick={handleJoinRoom}>Entra</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
