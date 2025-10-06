"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { database } from "@/lib/firebase";
import { ref, onValue, set, get, update, remove, runTransaction, onDisconnect } from "firebase/database";
import { Dices, Fullscreen, Hourglass, LogOut, Music, Volume2, MessageCircle, Minimize, VolumeX, Send, Play, Coins, RefreshCw } from "lucide-react";
import PlayerProfileSheet from "@/components/game/PlayerProfileSheet";
import PlayerStatsDialog from "@/components/game/PlayerStatsDialog";
import ChatSheet from "@/components/game/ChatSheet";
import FinalScoreboard from "@/components/game/FinalScoreboard";
import ChatNotification from "@/components/game/ChatNotification";
import { wordScores, GamePlayer } from "@/lib/game-data";
import { useAudio } from "@/hooks/use-audio";
import { updateUserStatsAction, validateWordAction } from "@/app/actions";
import { PlaceHolderImages, ImagePlaceholder } from "@/lib/placeholder-images";
import { useToast } from "@/hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "../ui/dialog";
import { cn } from "@/lib/utils";

type GameState = "waiting" | "playing" | "ended";

const consonants = ['B', 'C', 'D', 'F', 'G', 'L', 'M', 'N', 'P', 'R', 'S', 'T', 'V', 'Z'];
const vowels = ['A', 'E', 'I', 'O', 'U'];

const GAME_BET_AMOUNT = 50;
const GAME_WIN_PRIZE = 100;

interface GamePageProps {
  tableId: string;
  playerId: string;
  playerCount: number;
  onLeaveGame: () => void;
}

export default function GamePageMobile({ tableId, playerId, playerCount, onLeaveGame }: GamePageProps) {
  const [letters, setLetters] = useState<string[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [timeLeft, setTimeLeft] = useState(150);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [inputError, setInputError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentWord, setCurrentWord] = useState("");
  const [playerName, setPlayerName] = useState("");
  
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);
  const [chatSheetOpen, setChatSheetOpen] = useState(false);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<GamePlayer | null>(null);
  
  const [gamePlayers, setGamePlayers] = useState<GamePlayer[]>([]);
  const [isHost, setIsHost] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const wordInputRef = useRef<HTMLInputElement>(null);
  const { playSound, speak, toggleSounds, soundsEnabled, musicState, toggleMusic, startBackgroundMusic, stopBackgroundMusic, initAudio } = useAudio();
  const { toast } = useToast();
  
  const [notification, setNotification] = useState<{ sender: string; message: string } | null>(null);
  const notificationTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

  useEffect(() => {
    const savedNickname = localStorage.getItem('lettrix-nickname');
    if (savedNickname) {
      setPlayerName(savedNickname);
    }
    initAudio();
  }, [initAudio]);

  const handleLeave = useCallback(async () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
    }
    stopBackgroundMusic();
    
    const playerRef = ref(database, `tables/${tableId}/players/${playerId}`);
    const onDisconnectHandler = onDisconnect(playerRef);
    await onDisconnectHandler.cancel(); // Cancel any pending onDisconnect actions
    
    await remove(playerRef);

    onLeaveGame();
  }, [tableId, playerId, onLeaveGame, stopBackgroundMusic]);

  // Setup presence and onDisconnect handlers
  useEffect(() => {
    if (!tableId || !playerId) return;

    const playerRef = ref(database, `tables/${tableId}/players/${playerId}`);
    const onDisconnectHandler = onDisconnect(playerRef);
    onDisconnectHandler.remove();
    
    return () => {
        onDisconnectHandler.cancel();
    };
}, [tableId, playerId]);
  
  const generateLetters = useCallback(async () => {
    const newLetters: string[] = [];
    const vowelCounts: { [key: string]: number } = {};
    const consonantCounts: { [key: string]: number } = {};
    
    const MIN_VOWELS = 5;

    while (newLetters.length < 16) {
        let letter: string;
        const currentVowelCount = newLetters.filter(l => vowels.includes(l)).length;
        const lettersRemaining = 16 - newLetters.length;

        const needsVowel = currentVowelCount < MIN_VOWELS;
        const forceVowel = needsVowel && (lettersRemaining <= (MIN_VOWELS - currentVowelCount));
        
        const isVowelTime = forceVowel || Math.random() > 0.6;

        if (isVowelTime && currentVowelCount < 8) { 
            letter = vowels[Math.floor(Math.random() * vowels.length)];
            const count = vowelCounts[letter] || 0;
            if (count < 2) { 
                newLetters.push(letter);
                vowelCounts[letter] = (vowelCounts[letter] || 0) + 1;
            }
        } else {
            letter = consonants[Math.floor(Math.random() * consonants.length)];
            if (!consonantCounts[letter]) { 
                newLetters.push(letter);
                consonantCounts[letter] = 1;
            }
        }
    }
    
    for (let i = newLetters.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newLetters[i], newLetters[j]] = [newLetters[j], newLetters[i]];
    }

    await set(ref(database, `tables/${tableId}/letters`), newLetters);
    return newLetters;
  }, [tableId]);


  const startGame = useCallback(async () => {
    const myUserId = localStorage.getItem('lettrix-id');
    const userRef = ref(database, `users/${myUserId}`);
    const userSnapshot = await get(userRef);
    if (!userSnapshot.exists() || userSnapshot.val().coins < GAME_BET_AMOUNT) {
      toast({
        title: "Monete Insufficienti",
        description: `Servono ${GAME_BET_AMOUNT} monete per avviare una partita.`,
        variant: "destructive",
      });
      return;
    }

    if (!isHost || gameState === 'playing' || gamePlayers.length < playerCount) return;
    
    speak("Partita avviata!");
    playSound('gameStart');
    
    startBackgroundMusic();

    const updates: { [key: string]: any } = {};
    updates[`tables/${tableId}/chat`] = null;

    const playersSnapshot = await get(ref(database, `tables/${tableId}/players`));
    if (playersSnapshot.exists()) {
        const players = playersSnapshot.val();
        Object.keys(players).forEach(pId => {
            updates[`tables/${tableId}/players/${pId}/score`] = 0;
            updates[`tables/${tableId}/players/${pId}/wordsList`] = null;
        });
    }
    await update(ref(database), updates);
    
    await generateLetters();
    await update(ref(database, `tables/${tableId}`), { gameState: "playing", timeLeft: 150 });
  }, [isHost, tableId, playerCount, gamePlayers, playSound, speak, startBackgroundMusic, generateLetters, gameState, toast]);

  useEffect(() => {
     if (!tableId || !playerId) return;

    const tableRef = ref(database, `tables/${tableId}`);
    const unsubscribeTable = onValue(tableRef, async (snapshot) => {
        const tableData = snapshot.val();
        if (!snapshot.exists() || !tableData) {
          onLeaveGame();
          return;
        }

        const playersListRaw: GamePlayer[] = tableData.players ? Object.values(tableData.players) : [];
        
        await runTransaction(ref(database, `tables/${tableId}/playerCount`), () => playersListRaw.length);

        if (playersListRaw.length > 0 && !playersListRaw.some(p => p.id === playerId)) {
            onLeaveGame();
            return;
        }
        
        const playersWithFullData: GamePlayer[] = await Promise.all(
          playersListRaw.map(async (p) => {
            try {
              if (!p.userId) return { ...p, level: 1, coins: 0, lp: 0 };
              
              const userSnapshot = await get(ref(database, `users/${p.userId}`));
              if(userSnapshot.exists()) {
                  const userData = userSnapshot.val();
                  return { ...p, ...userData, userId: p.userId, avatar: userData.profilePhoto };
              }
            } catch (e) {
              console.error("Error fetching user details", e);
            }
            return { ...p, level: 1, coins: 0, lp: 0, avatar: null };
          })
        );
        
        const sortedPlayers = playersWithFullData.sort((a, b) => (b.score || 0) - (a.score || 0));
        setGamePlayers(sortedPlayers);

        if (playersWithFullData.length > 0) {
            const firstPlayer = playersWithFullData.reduce((oldest, p) => {
                const oldestIdTime = parseInt(oldest.id.replace('player', ''), 10);
                const pIdTime = parseInt(p.id.replace('player', ''), 10);
                return pIdTime < oldestIdTime ? p : oldest;
            });
            const currentHost = firstPlayer.id === playerId;
            setIsHost(currentHost);
             if (currentHost && tableData.gameState === 'waiting' && (!tableData.letters || tableData.letters.length === 0)) {
                await generateLetters();
            } else if (tableData.letters) {
                setLetters(tableData.letters);
            }
        } else {
            setIsHost(false);
            if (tableData.isPermanent) {
                await update(tableRef, { gameState: 'waiting', letters: null, chat: null, timeLeft: 150 });
            } else {
                await remove(tableRef);
                onLeaveGame();
            }
        }
        
        const newGameState = tableData.gameState || 'waiting';
        if (gameState !== 'playing' && newGameState === 'playing') {
            startBackgroundMusic();
        }
        setGameState(newGameState);

        setTimeLeft(tableData.timeLeft !== undefined ? tableData.timeLeft : 150);
        
        if (newGameState === 'playing') {
          setLetters(tableData.letters || []);
        }

        if (tableData.gameState === 'ended' && !scoreboardOpen) {
            setScoreboardOpen(true);
        }

        const currentPlayer = playersWithFullData.find(p => p.id === playerId);
        if (currentPlayer) {
            setScore(currentPlayer.score || 0);
            setFoundWords(currentPlayer.wordsList || []);
        }

    });

    const chatRef = ref(database, `tables/${tableId}/chat`);
    let isInitialChatLoad = true;
    const unsubscribeChat = onValue(chatRef, (snapshot) => {
      if (isInitialChatLoad) {
        isInitialChatLoad = false;
        return;
      }
      const chatData = snapshot.val();
      if (chatData) {
        const messageKeys = Object.keys(chatData);
        const lastMessageKey = messageKeys[messageKeys.length - 1];
        const lastMessage = chatData[lastMessageKey];

        if (lastMessage && lastMessage.senderId !== playerId) {
          playSound('messageReceived');
          setNotification({ sender: lastMessage.senderName, message: lastMessage.message });
          if(notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
          notificationTimerRef.current = setTimeout(() => {
            setNotification(null);
          }, 5000);
        }
      }
    });
    
    return () => {
        unsubscribeTable();
        unsubscribeChat();
        if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
    };

  }, [tableId, playerId, onLeaveGame, scoreboardOpen, playSound, startBackgroundMusic, gameState, generateLetters]);

  useEffect(() => {
    if (wordInputRef.current) {
        wordInputRef.current.focus();
    }
  }, [isSubmitting]);

  const resetGameForRestart = useCallback(async () => {
    if (!isHost) return;
    
    const tableRef = ref(database, `tables/${tableId}`);
    const tableSnapshot = await get(tableRef);
    if (!tableSnapshot.exists()) return;

    await update(tableRef, {
      gameState: "waiting",
      letters: null,
      chat: null,
      timeLeft: 150
    });
    
    const playersRef = ref(database, `tables/${tableId}/players`);
    const playersSnapshot = await get(playersRef);
    if (playersSnapshot.exists()) {
      const updates: { [key: string]: any } = {};
      Object.keys(playersSnapshot.val()).forEach(pId => {
        updates[`${pId}/score`] = 0;
        updates[`${pId}/wordsList`] = null;
      });
      await update(playersRef, updates);
    }
     await generateLetters();

  }, [isHost, tableId, generateLetters]);
  
  const endGame = useCallback(async () => {
    if(timerRef.current) clearInterval(timerRef.current);
    stopBackgroundMusic();
    if (!isHost) return;

    const tableRef = ref(database, `tables/${tableId}`);
    const tableSnapshot = await get(tableRef);
    const tableData = tableSnapshot.val();

    if (tableData.gameState !== "playing") return;

    await set(ref(database, `tables/${tableId}/gameState`), "ended");
    playSound("gameEnd");

    const players = tableData.players ? Object.values(tableData.players) as GamePlayer[] : [];
    if (players.length > 0) {
        const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
        const topScore = sortedPlayers[0]?.score || 0;
        const winners = sortedPlayers.filter(p => (p.score || 0) === topScore && topScore > 0);
        
        if (winners.length > 1) {
            speak("Incredibile, abbiamo un pareggio!");
            toast({
                title: "Pareggio!",
                description: "Nessun punto o moneta è stato assegnato per questa partita."
            });
        } else if (winners.length === 1) {
            const winner = winners[0];
            speak(`Tempo scaduto! Il vincitore è ${winner.name} con ${winner.score} punti!`);

            for (const player of sortedPlayers) {
                if (!player.userId) continue;
                const userRef = ref(database, `users/${player.userId}`);
                const isWinner = player.id === winner.id;

                await runTransaction(userRef, (currentData) => {
                    if (currentData) {
                        currentData.coins = (currentData.coins || 0) + (isWinner ? GAME_WIN_PRIZE : -GAME_BET_AMOUNT);
                    }
                    return currentData;
                });
                
                await updateUserStatsAction(player.userId, isWinner);

                if (player.id === playerId) {
                    toast({
                        title: isWinner ? "Vittoria!" : "Sconfitta",
                        description: isWinner ? `Hai vinto ${GAME_WIN_PRIZE} monete e guadagnato 50 Punti Livello!` : `Hai perso ${GAME_BET_AMOUNT} monete e 25 Punti Livello. Riprova!`,
                        variant: isWinner ? "default" : "destructive"
                    });
                }
            }
        } else {
             speak("Tempo scaduto!");
             toast({
                title: "Partita terminata",
                description: "Nessun giocatore ha ottenuto punti. Nessuna moneta o punto è stato scambiato."
             });
        }
    } else {
        speak("Tempo scaduto!");
    }

  }, [isHost, tableId, playSound, speak, playerId, toast, stopBackgroundMusic]);

  
  useEffect(() => {
      if (!isHost || gameState !== 'playing') {
        if(timerRef.current) clearInterval(timerRef.current);
        return;
      }

      timerRef.current = setInterval(async () => {
          const tableRef = ref(database, `tables/${tableId}`);
          const snapshot = await get(tableRef);
          if (snapshot.exists()) {
              const currentTableData = snapshot.val();
              if (currentTableData.gameState !== 'playing') {
                   if(timerRef.current) clearInterval(timerRef.current);
                   return;
              }
              const currentServerTime = currentTableData.timeLeft;
              if (currentServerTime > 0) {
                  await update(tableRef, { timeLeft: currentServerTime - 1 });
              } else {
                  if(timerRef.current) clearInterval(timerRef.current);
                  endGame();
              }
          }
      }, 1000);

      return () => {
        if(timerRef.current) clearInterval(timerRef.current);
      };
  }, [gameState, isHost, tableId, endGame]);


  useEffect(() => {
    if (timeLeft === 10 && gameState === "playing") speak("Mancano dieci secondi");
    if (timeLeft <= 10 && timeLeft > 0 && gameState === "playing") playSound("tick");
  }, [timeLeft, gameState, playSound, speak]);

  const handleWordSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (isSubmitting || gameState !== 'playing') return;

    const word = currentWord.trim().toUpperCase();
    if (!word) { 
        wordInputRef.current?.focus(); 
        return; 
    }

    const showError = () => {
      setInputError(true);
      setTimeout(() => setInputError(false), 500);
      playSound("error");
    };

    if (word.length < 2) { showError(); wordInputRef.current?.focus(); return; }
    if (foundWords.includes(word)) { showError(); setCurrentWord(""); setSelectedIndices([]); wordInputRef.current?.focus(); return; }
    
    setIsSubmitting(true);
    try {
      const { isValid } = await validateWordAction({ word });

      if (!isValid) {
        showError();
      } else {
        const wordScore = wordScores[word.length as keyof typeof wordScores] || 0;
        const newFoundWords = [...foundWords, word];
        const newScore = score + wordScore;

        const playerRef = ref(database, `tables/${tableId}/players/${playerId}`);
        await update(playerRef, { score: newScore, wordsList: newFoundWords });

        playSound("wordAccepted");
      }
    } catch (error) {
      console.error("AI validation failed:", error);
    } finally {
      setCurrentWord("");
      setSelectedIndices([]);
      setIsSubmitting(false);
      wordInputRef.current?.focus();
    }
  };

  const handleRotateLetters = async () => {
    if (gameState !== 'playing') return;
    
    playSound("diceRoll");
    let temp = [...letters];
    for (let i = temp.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [temp[i], temp[j]] = [temp[j], temp[i]];
    }
    await update(ref(database, `tables/${tableId}`), { letters: temp });
  };
  
  const handlePlayerClick = (player: GamePlayer) => {
    setSelectedPlayer(player);
    setProfileSheetOpen(true);
  };

  const handleLetterClick = (letter: string, index: number) => {
    if (gameState !== 'playing' || isSubmitting) return;

    if(selectedIndices.includes(index)) {
      return;
    }
    
    playSound('click');
    setCurrentWord(currentWord + letter);
    setSelectedIndices([...selectedIndices, index]);
    wordInputRef.current?.focus();
  };
  
  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen(); setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) { document.exitFullscreen(); setIsFullScreen(false); }
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  
  const finalPlayerScores = gamePlayers.map(p => ({...p, score: p.score || 0, words: p.wordsList?.length || 0}));

  const getPlaceholderImage = useCallback((p: GamePlayer): ImagePlaceholder | undefined => {
      if (!p.avatar) { // Check if avatar URL exists
          if (!p.userId) return PlaceHolderImages.find(ph => ph.id === 'user-default');
          return PlaceHolderImages[p.userId.charCodeAt(0) % PlaceHolderImages.length];
      }
      return undefined; // If avatar URL exists, we'll use it directly.
  }, []);

  const me = gamePlayers.find(p => p.id === playerId);
  const otherPlayers = gamePlayers.filter(p => p.id !== playerId);

  const renderMusicIcon = () => {
    if (musicState === 'playing') {
      return <Music />;
    }
    if (musicState === 'paused') {
      return <VolumeX />;
    }
    return <Play />;
  };

  const PlayerDisplay = ({ player, position }: { player: GamePlayer, position: 'top' | 'left' | 'right' | 'bottom' }) => {
    const placeholder = getPlaceholderImage(player);
    const avatarUrl = player.avatar || placeholder?.imageUrl;
    
    const positionClasses = {
        top: 'col-start-2 row-start-1 justify-self-center self-start',
        left: 'col-start-1 row-start-2 justify-self-start self-center ml-8',
        right: 'col-start-3 row-start-2 justify-self-end self-center mr-8',
        bottom: 'absolute bottom-4 left-1/2 -translate-x-1/2',
    }

    return (
        <button
            className={cn("flex flex-col items-center gap-1 md:gap-2 transform cursor-pointer bg-transparent border-none p-0", positionClasses[position])}
            onClick={() => handlePlayerClick(player)}
        >
            <div className="relative w-24 h-24 p-1 rounded-full border-2 border-secondary/50 bg-black/20 shadow-lg transition-all hover:scale-110 hover:border-secondary hover:shadow-secondary/30">
                {avatarUrl && (
                    <Image
                        src={avatarUrl}
                        alt={player.name}
                        width={96}
                        height={96}
                        className="rounded-full object-cover w-full h-full"
                    />
                )}
            </div>
            <div 
                className="text-center font-headline text-sm md:text-base font-semibold text-foreground bg-black/20 px-3 py-1 rounded-lg shadow-md border border-black/30"
                style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.7)' }}
            >
                {player.name} ({player.score || 0})
            </div>
        </button>
    );
  };
  
  return (
    <>
      <div className="fixed inset-0 flex flex-col p-2 md:p-4 game-table">
          <header className="flex justify-between items-start z-10 p-4">
              <div className="flex gap-2">
                <button onClick={handleLeave} className="vintage-mini-button h-12 w-12 bg-red-800/80 hover:bg-red-700/80 border-red-900/80">
                  <LogOut className="h-5 w-5 text-white" />
                </button>
                <button onClick={toggleFullScreen} className="vintage-mini-button h-12 w-12">
                  {isFullScreen ? <Minimize className="h-5 w-5" /> : <Fullscreen className="h-5 w-5" />}
                </button>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center space-x-2 text-xl font-bold text-white bg-black/30 px-4 py-2 rounded-lg shadow-lg border-2 border-primary/50">
                  <Hourglass className={`h-6 w-6 ${gameState === 'playing' && timeLeft > 0 && timeLeft <= 10 ? 'animate-spin text-red-400' : ''}`} />
                  <span className={gameState === 'playing' && timeLeft <= 10 ? 'countdown-urgent' : ''}>
                    {minutes}:{seconds.toString().padStart(2, '0')}
                  </span>
                </div>
              </div>
          </header>
          
          <main className="flex-1 grid grid-cols-[1fr_auto_1fr] grid-rows-[1fr_auto_1fr] gap-8 items-center justify-items-center min-h-0">
                
                {/* Player Avatars */}
                {otherPlayers.length > 0 && <PlayerDisplay player={otherPlayers[0]} position="top" />}
                {otherPlayers.length > 1 && <PlayerDisplay player={otherPlayers[1]} position="left" />}
                {otherPlayers.length > 2 && <PlayerDisplay player={otherPlayers[2]} position="right" />}

                {/* Letter Grid */}
                <div id="lettersGrid" className="col-start-2 row-start-2 grid grid-cols-4 grid-rows-4 gap-3 md:gap-4 p-3 md:p-4 bg-black/20 rounded-2xl backdrop-blur-sm shadow-inner">
                {Array.from({ length: 16 }).map((_, index) => {
                    const letter = (gameState === 'playing' && letters.length > 0) ? letters[index] : '';
                    return (
                        <div 
                            key={`letter-${index}`} 
                            className={cn(
                                "letter-tile !w-20 !h-20 md:!w-24 md:!h-24",
                                selectedIndices.includes(index) && "border-2 border-primary ring-2 ring-primary",
                                !letter && "bg-card/30"
                            )}
                            onClick={() => letter && handleLetterClick(letter, index)}
                        >
                            {letter}
                        </div>
                    );
                })}
                </div>
          </main>
          
          <footer className="relative h-28 z-10 flex justify-between items-end p-4">
                <div className="w-[450px]">
                  <form onSubmit={handleWordSubmit} className="h-[220px] rounded-2xl p-4 flex flex-col"
                    style={{
                        background: `
                            radial-gradient(circle at 80% 20%, rgba(255,255,255,0.03) 0%, transparent 40%),
                            radial-gradient(circle at 20% 90%, rgba(0,0,0,0.08) 0%, transparent 40%),
                            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='500'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.6' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='500' height='500' fill='%231c1e22'/%3E%3Crect width='500' height='500' filter='url(%23noise)' opacity='0.2'/%3E%3C/svg%3E"),
                            linear-gradient(160deg, #2c2e32 0%, #1a1c20 100%)
                        `,
                        boxShadow: 'inset 0 0 15px rgba(0,0,0,0.6), 0 10px 20px rgba(0,0,0,0.4)',
                        border: '3px solid hsl(var(--border))',
                        borderTopColor: 'hsl(var(--border) / 0.8)',
                        borderLeftColor: 'hsl(var(--border) / 0.8)',
                    }}>
                      <div className="flex items-center space-x-2 w-full mb-2">
                        <Input
                            ref={wordInputRef}
                            type="text" 
                            placeholder={gameState === 'playing' ? "Scrivi..." : "In attesa..."}
                            value={currentWord}
                            onChange={(e) => setCurrentWord(e.target.value.toUpperCase())}
                            onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                    handleWordSubmit();
                                } else {
                                    playSound('typing');
                                }
                            }}
                            className={`w-full p-2 text-lg border-2 border-input rounded-md bg-background text-foreground font-semibold focus:border-primary ${inputError ? 'shake' : ''}`}
                            style={{ fontFamily: "'Cinzel', serif" }}
                            disabled={gameState !== 'playing' || isSubmitting}
                          />
                          <button type="submit" className="vintage-mini-button flex-shrink-0" disabled={gameState !== 'playing' || isSubmitting}>
                            <Send className="h-5 w-5"/>
                          </button>
                          <div className="text-2xl font-bold text-primary/80 px-3 py-2 font-serif flex-shrink-0">
                            <span>{score}</span>
                          </div>
                      </div>
                      <div id="wordsList" className="w-full flex-1 flex flex-col items-center gap-y-1 overflow-y-auto pr-2">
                          {foundWords.slice().reverse().map((word, index) => (
                            <div key={`${word}-${index}`} className="bounce-in inline-flex items-center bg-gradient-to-br from-amber-900 via-amber-800 to-amber-700 border border-amber-950/50 rounded-md px-2 py-1 text-sm font-semibold shadow-md text-amber-50">
                              <span>{word}</span>
                              <span className="ml-2 text-amber-300/70 text-xs">+{wordScores[word.length as keyof typeof wordScores] || 0}</span>
                            </div>
                          ))}
                      </div>
                  </form>
                </div>
                
                <div className="w-[450px]">
                  <div
                    className="h-[220px] rounded-2xl p-4 flex flex-col justify-between"
                    style={{
                      background: `
                          radial-gradient(circle at 80% 20%, rgba(255,255,255,0.03) 0%, transparent 40%),
                          radial-gradient(circle at 20% 90%, rgba(0,0,0,0.08) 0%, transparent 40%),
                          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='500'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.6' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='500' height='500' fill='%231c1e22'/%3E%3Crect width='500' height='500' filter='url(%23noise)' opacity='0.2'/%3E%3C/svg%3E"),
                          linear-gradient(160deg, #2c2e32 0%, #1a1c20 100%)
                      `,
                      boxShadow: 'inset 0 0 15px rgba(0,0,0,0.6), 0 10px 20px rgba(0,0,0,0.4)',
                      border: '3px solid hsl(var(--border))',
                      borderTopColor: 'hsl(var(--border) / 0.8)',
                      borderLeftColor: 'hsl(var(--border) / 0.8)',
                    }}
                  >
                    {notification && (
                      <div className="absolute bottom-full right-0 mb-4 z-50">
                          <ChatNotification
                          sender={notification.sender}
                          message={notification.message}
                          onClose={() => setNotification(null)}
                          />
                      </div>
                    )}
                    <div className="flex justify-around items-center">
                        <button onClick={startGame} disabled={!isHost || gameState !== 'waiting' || gamePlayers.length < playerCount} className="vintage-button">
                          <div className="button-face">
                            <Play />
                          </div>
                          <span className="button-label">Avvia</span>
                        </button>
                        <button onClick={handleRotateLetters} disabled={gameState !== 'playing'} className="vintage-button">
                          <div className="button-face">
                            <Dices />
                          </div>
                          <span className="button-label">Mescola</span>
                        </button>
                    </div>
                    <div className="flex justify-end space-x-3 w-full">
                      <button onClick={toggleMusic} className="vintage-mini-button">
                          {renderMusicIcon()}
                      </button>
                      <button onClick={toggleSounds} className="vintage-mini-button">
                        {soundsEnabled ? <Volume2 /> : <VolumeX />}
                      </button>
                      <button onClick={() => setChatSheetOpen(true)} className="vintage-mini-button">
                        <MessageCircle />
                      </button>
                    </div>
                  </div>
                </div>
          </footer>
      </div>

       {me && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
                <PlayerDisplay player={me} position="bottom" />
            </div>
        )}

      <PlayerProfileSheet
        open={profileSheetOpen}
        onOpenChange={setProfileSheetOpen}
        player={selectedPlayer}
      />
      <FinalScoreboard 
        open={scoreboardOpen} 
        onOpenChange={setScoreboardOpen} 
        players={finalPlayerScores} 
        onRestart={() => {
          setScoreboardOpen(false);
          resetGameForRestart();
        }} 
        onReturnToLobby={handleLeave}
      />
      <ChatSheet open={chatSheetOpen} onOpenChange={setChatSheetOpen} playerName={playerName || "Giocatore"} playerId={playerId} tableId={tableId} />
      {selectedPlayer && (
         <PlayerStatsDialog
            open={statsDialogOpen}
            onOpenChange={setStatsDialogOpen}
            player={selectedPlayer}
        />
      )}
    </>
  );
}
