"use client";

import React, { useEffect, useState } from 'react';

const playerAvatars = ['👤', '👨', '👩', '🧑', '👦', '👧', '🧔', '👱'];

export default function GameTable({ players, finishedPlayers, currentPlayerId }) {
    const [playerName, setPlayerName] = useState<string | null>(null);

    useEffect(() => {
        setPlayerName(localStorage.getItem('lettrix-nickname') || '');
    }, []);

    return (
        <div className="game-table">
            {players.map((player, index) => {
                const isFinished = finishedPlayers.includes(player.id);
                const isCurrent = player.id === currentPlayerId;

                return (
                    <div key={player.id} className={`player-seat seat-${index + 1} ${isFinished ? 'finished' : ''} ${isCurrent ? 'current-player' : ''}`}>
                        <div className="player-avatar">{player.avatar || playerAvatars[index % playerAvatars.length]}</div>
                        <div className="player-seat-name">{player.name}</div>
                    </div>
                );
            })}
        </div>
    );
}
