"use client";

import { useState, useCallback, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { GamePlayer } from "@/lib/game-data";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Send, Smile, UserCheck } from "lucide-react";
import { PlaceHolderImages, ImagePlaceholder } from '@/lib/placeholder-images';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getLevelData } from '@/lib/levels';
import PlayerStatsDialog from './PlayerStatsDialog';
import Image from 'next/image';
import { sendFriendRequestAction, getOrCreateChatIdAction, sendMessageAction, getFriendsAction, getNotificationsAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

interface PlayerProfileSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  player: GamePlayer | null;
}

const emojis = ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😉', '😊', '😋', '😎', '😍', '😘', '🥰', '😗', '😙', '😚', '🙂', '🤗', '🤩', '🤔', '🤨', '😐', '😑', '😶', '🙄', '😏', '😣', '😥', '😮', '🤐', '😯', '😪', '😫', '😴', '😌', '😛', '😜', '😝', '🤤', '😒', '😓', '😔', '😕', '🙃', '🤑', '😲', '🙁', '😖', '😞', '😟', '😤', '😢', '😭', '😦', '😧', '😨', '😩', '🤯', '😬', '😰', '😱', '🥵', '🥶', '😳', '🤪', '😵', '😡', '😠', '🤬', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '😇', '🤠', '🤡', '🥳', '🥴', '🥺', '🤥', '🤫', '🤭', '🧐', '🤓', '😈', '💀', '👻', '👽', '🤖', '💩', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👋', '🤚', '🖐', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '🤲', '🙏', '🤝', '💪', '🧠', '❤️', '💔', '🔥', '💯', '💰', '🎉', '🎊', '🎁', '🎈'];


export default function PlayerProfileSheet({ open, onOpenChange, player }: PlayerProfileSheetProps) {
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);
  const [friendshipStatus, setFriendshipStatus] = useState<'none' | 'friends' | 'pending_sent' | 'pending_received'>('none');
  const [isSelf, setIsSelf] = useState(false);

  // Clear message when sheet is closed or player changes
  useEffect(() => {
    if (!open) {
      setMessage("");
      setFriendshipStatus('none');
      setIsSelf(false);
    } else if (player) {
        const currentUserId = localStorage.getItem('lettrix-id');
        if (currentUserId === player.userId) {
            setIsSelf(true);
            return;
        }
        setIsSelf(false);

        const checkFriendshipStatus = async () => {
            if (!currentUserId || !player.userId) return;

            // Check if they are already friends
            const friendsResult = await getFriendsAction(currentUserId);
            if (friendsResult.success && friendsResult.friends?.some(f => f.id === player.userId)) {
                setFriendshipStatus('friends');
                return;
            }

            // Check for pending requests
            const notificationsResult = await getNotificationsAction(currentUserId);
            if (notificationsResult.success && notificationsResult.notifications) {
                const pendingRequest = Object.values(notificationsResult.notifications).find((n: any) =>
                    n.type === 'friend_request' && n.status === 'pending' && n.senderId === player.userId
                );
                if (pendingRequest) {
                    setFriendshipStatus('pending_received');
                    return;
                }
            }

            const sentNotificationsResult = await getNotificationsAction(player.userId);
            if(sentNotificationsResult.success && sentNotificationsResult.notifications) {
                const sentRequest = Object.values(sentNotificationsResult.notifications).find((n: any) =>
                    n.type === 'friend_request' && n.status === 'pending' && n.senderId === currentUserId
                );
                if (sentRequest) {
                    setFriendshipStatus('pending_sent');
                    return;
                }
            }
            
            setFriendshipStatus('none');
        };
        checkFriendshipStatus();
    }
  }, [open, player]);

  const getPlaceholderImage = useCallback((player: GamePlayer | null): ImagePlaceholder | undefined => {
    if (!player || !player.userId) return PlaceHolderImages.find(p => p.id === 'user-default');
    
    // Check if there is a specific placeholder for this user by nickname
    const user = player;
    if (user.name) {
      const userKebabCase = user.name.toLowerCase().replace(/[.#$[\]]/g, '-');
      const placeholder = PlaceHolderImages.find(p => p.id === userKebabCase);
      if (placeholder) return placeholder;
    }
    
    // Fallback using a hash of the userId
    return PlaceHolderImages[player.userId.charCodeAt(0) % PlaceHolderImages.length];
  }, []);

  if (!player) return null;
  
  const placeholder = getPlaceholderImage(player);
  const imageUrl = player.avatar || placeholder?.imageUrl;
  
  const level = player.level || 1;
  const levelInfo = getLevelData(level, player.gender);

  const handleSendRequest = async () => {
    const senderId = localStorage.getItem('lettrix-id');
    const senderName = localStorage.getItem('lettrix-nickname');
    if (!senderId || !senderName || !player.userId) {
        toast({ title: "Errore", description: "Impossibile inviare la richiesta. Dati mancanti.", variant: "destructive" });
        return;
    }
    const result = await sendFriendRequestAction(senderId, senderName, player.userId);
    if(result.success) {
      toast({ title: "Successo", description: `Richiesta di amicizia inviata a ${player.name}` });
      setFriendshipStatus('pending_sent');
    } else {
      toast({ title: "Errore", description: result.error || "Impossibile inviare la richiesta.", variant: "destructive" });
    }
  };
  
  const handleSendMessage = async () => {
    if (!message.trim() || !player.userId) return;

    const senderId = localStorage.getItem('lettrix-id');
    const senderName = localStorage.getItem('lettrix-nickname');

    if (!senderId || !senderName) {
      toast({ title: "Errore", description: "Devi essere loggato per inviare un messaggio.", variant: "destructive" });
      return;
    }
    
    const chatIdRes = await getOrCreateChatIdAction(senderId, player.userId);
    if (!chatIdRes.success || !chatIdRes.chatId) {
      toast({ title: "Errore", description: chatIdRes.error || "Impossibile avviare la chat.", variant: "destructive" });
      return;
    }

    const messageRes = await sendMessageAction(chatIdRes.chatId, senderId, senderName, { text: message });
    if (messageRes.success) {
      toast({ title: "Messaggio Inviato!", description: `Il tuo messaggio a ${player.name} è stato inviato.` });
      setMessage("");
      onOpenChange(false);
    } else {
      toast({ title: "Errore", description: messageRes.error || "Impossibile inviare il messaggio.", variant: "destructive" });
    }
  };

  const handleAddEmoji = (emoji: string) => {
    setMessage(m => m + emoji);
    setPopoverOpen(false);
  }

  const renderFriendshipButton = () => {
    switch (friendshipStatus) {
      case 'friends':
        return <Button disabled className="w-full bg-green-600"><UserCheck className="mr-2 h-4 w-4"/> Già amici</Button>;
      case 'pending_sent':
        return <Button disabled className="w-full">Richiesta in sospeso</Button>;
      case 'pending_received':
        return <Button disabled className="w-full">Richiesta ricevuta</Button>;
      case 'none':
        return (
          <Button onClick={handleSendRequest} className="w-full">
            <UserPlus className="mr-2 h-4 w-4"/> Invia richiesta di amicizia
          </Button>
        );
      default:
        return <Button disabled className="w-full">Caricamento...</Button>;
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="bg-card/90 backdrop-blur-lg border-l-4 border-primary overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-2xl font-bold text-primary font-headline">Profilo Giocatore</SheetTitle>
            <SheetDescription className="text-foreground/80">Informazioni e azioni per {player.name}</SheetDescription>
          </SheetHeader>
          <div className="py-6 space-y-6">
            <div className="flex flex-col items-center gap-4">
                <div className="flex items-center justify-center gap-4">
                    {imageUrl && (
                      <div className="relative w-24 h-24 rounded-full border-4 border-primary shadow-lg overflow-hidden">
                        <Image
                          src={imageUrl}
                          alt={`Avatar di ${player.name}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <img
                        src={levelInfo.badgeUrl}
                        alt={levelInfo.title}
                        width={100}
                        height={100}
                        className="rounded-full border-4 border-secondary shadow-lg bg-background/50 object-contain cursor-pointer transition-transform hover:scale-110"
                        data-ai-hint={levelInfo.badgeHint}
                        onClick={() => setStatsDialogOpen(true)}
                    />
                </div>
              <div className="text-center">
                <div className="text-lg font-bold text-primary font-headline">{levelInfo.title}</div>
                <div className="text-sm text-muted-foreground">Punti Livello: {player.lp ?? 0} / 100</div>
              </div>
            </div>

            <div className="space-y-2 text-foreground bg-accent p-4 rounded-lg">
              <div><strong>Nome:</strong> {player.name}</div>
              <div><strong>Età:</strong> {player.age || 'Non specificato'}</div>
              <div><strong>Sesso:</strong> {player.gender || 'Non specificato'}</div>
              <div><strong>Città:</strong> {player.city || 'Non specificato'}</div>
              <div><strong>Stato:</strong> <Badge variant="secondary" className="bg-secondary text-secondary-foreground">{player.relationship || 'Non specificato'}</Badge></div>
              <div><strong>Interessi:</strong> <span className="text-sm italic">{player.interests || 'Non specificato'}</span></div>
              <div><strong>Bio:</strong> <span className="text-sm italic">{player.bio || 'Non specificato'}</span></div>
               <div><strong>Lavoro/Studio:</strong> <span className="text-sm italic">{player.work || 'Non specificato'}</span></div>
            </div>

            {!isSelf && (
                <div className="space-y-4">
                <div className="bg-accent/50 p-4 rounded-lg border border-border">
                    <h4 className="font-semibold text-foreground mb-2 font-headline">💌 Invia messaggio privato</h4>
                    <div className="flex items-start space-x-2">
                        <Textarea 
                            placeholder={`Scrivi a ${player.name}...`}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            className="flex-1 bg-input text-foreground"
                        />
                        <div className="flex flex-col gap-2">
                            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                                <PopoverTrigger asChild>
                                    <Button variant="ghost" size="icon"><Smile className="text-primary" /></Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-80">
                                  <div className="max-h-48 overflow-y-auto">
                                    <div className="grid grid-cols-8 gap-2">
                                        {emojis.map((emoji, index) => (
                                        <button key={index} onClick={() => handleAddEmoji(emoji)} className="text-2xl hover:bg-accent p-1 rounded transition-colors">{emoji}</button>
                                        ))}
                                    </div>
                                  </div>
                                </PopoverContent>
                            </Popover>
                            <Button onClick={handleSendMessage} size="icon">
                                <Send/>
                            </Button>
                        </div>
                    </div>
                </div>
                {renderFriendshipButton()}
                </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
      <PlayerStatsDialog
        open={statsDialogOpen}
        onOpenChange={setStatsDialogOpen}
        player={player}
      />
    </>
  );
}
