"use client";

export default function Results({ allAnswers, players, categories, letter, scores, currentRound }) {
    const calculateRoundScore = (playerId) => {
        // Mock score calculation
        return Math.floor(Math.random() * 50);
    };

    return (
        <div className="results-screen">
            <h2>📊 Risultati Round {currentRound} (Lettera: {letter})</h2>
            
            <div id="resultsContent">
                <table className="results-table">
                    <thead>
                        <tr>
                            <th>Giocatore</th>
                            {categories.map(cat => <th key={cat.id}>{cat.title}</th>)}
                            <th>Punti Round</th>
                        </tr>
                    </thead>
                    <tbody>
                        {players.map(player => {
                            const answers = allAnswers[player.id] || {};
                            const roundScore = calculateRoundScore(player.id);
                            return (
                                <tr key={player.id}>
                                    <td><strong>{player.avatar} {player.name}</strong></td>
                                    {categories.map(cat => {
                                        const answer = answers[cat.id] || '';
                                        const isValid = answer && answer.toLowerCase().startsWith(letter.toLowerCase());
                                        return <td key={cat.id} style={{ color: isValid ? '#2c2c54' : '#c44569' }}>{answer || '-'}</td>;
                                    })}
                                    <td><strong>+{roundScore}</strong></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            
            <div className="score-display">
                <h3>🏆 Classifica Generale</h3>
                <div id="leaderboard">
                     {players.sort((a,b) => (scores[b.id] || 0) - (scores[a.id] || 0)).map((player, index) => (
                         <div className="player-item" key={player.id}>
                             <span>{index + 1}° {player.name}</span>
                             <span>{scores[player.id] || 0} punti</span>
                         </div>
                     ))}
                </div>
            </div>
        </div>
    );
}
