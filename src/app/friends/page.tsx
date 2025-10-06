
"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import Image from "next/image";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { getFriendsAction, removeFriendAction, getNotificationsAction } from '@/app/actions';
import { PlaceHolderImages, ImagePlaceholder } from "@/lib/placeholder-images";
import { getLevelData } from '@/lib/levels';
import { Home } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


interface UserProfile {
    id: string;
    name: string;
    nickname: string;
    email: string;
    gender: string;
    city: string;
    relationship: string;
    level: number;
    lp: number;
    bio?: string;
    [key: string]: any;
}

interface Friend extends UserProfile {
  online: boolean;
}

export default function FriendsPage() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [friends, setFriends] = useState<Friend[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  useEffect(() => {
    const fetchFriendsAndData = async () => {
      const savedUserId = localStorage.getItem('lettrix-id');
      if (!savedUserId) {
        router.push('/');
        return;
      }
      
      const savedUserData: UserProfile = {
          id: savedUserId,
          name: localStorage.getItem('lettrix-nickname') || '',
          nickname: localStorage.getItem('lettrix-nickname') || '',
          email: localStorage.getItem('lettrix-email') || '',
          gender: localStorage.getItem('lettrix-gender') || 'uomo',
          city: localStorage.getItem('lettrix-city') || '',
          relationship: localStorage.getItem('lettrix-relationship') || '',
          level: parseInt(localStorage.getItem('lettrix-level') || '1', 10),
          lp: parseInt(localStorage.getItem('lettrix-lp') || '0', 10)
      };
      setCurrentUser(savedUserData);

      const [friendsResult, notificationsResult] = await Promise.all([
          getFriendsAction(savedUserId),
          getNotificationsAction(savedUserId)
      ]);
      
      if (friendsResult.success && friendsResult.friends) {
        const friendsWithStatus: Friend[] = friendsResult.friends.map(user => ({
          ...user,
          online: Math.random() > 0.7, // Randomly assign online status for demo
        }));
        setFriends(friendsWithStatus);
      } else {
        toast({
            title: "Errore di caricamento amici",
            description: friendsResult.error || "Non è stato possibile caricare gli amici.",
            variant: "destructive"
        });
      }

      if (notificationsResult.success && notificationsResult.notifications) {
          const pending = Object.values(notificationsResult.notifications).filter(n => n.type === 'friend_request' && n.status === 'pending');
          setPendingRequestsCount(pending.length);
      }

      setIsLoading(false);
    };

    fetchFriendsAndData();
  }, [router, toast]);
  
  const handleRemoveFriend = async (friendId: string, friendName: string) => {
    if (!currentUser) return;
    const result = await removeFriendAction(currentUser.id, friendId);

    if (result.success) {
      setFriends(prevFriends => prevFriends.filter(f => f.id !== friendId));
      toast({
          title: "Amico Rimosso",
          description: `${friendName} è stato rimosso dalla tua lista amici.`,
          variant: "destructive"
      });
    } else {
       toast({
          title: "Errore",
          description: result.error || "Impossibile rimuovere l'amico.",
          variant: "destructive"
      });
    }
  };

  const handleSendMessage = (friendId: string) => {
    router.push(`/messages?recipientId=${encodeURIComponent(friendId)}`);
  };

  const getPlaceholderImage = (user: UserProfile): ImagePlaceholder | undefined => {
    if (user?.nickname) {
        const userKebabCase = user.nickname.toLowerCase().replace(/[.#$[\]]/g, '-');
        const placeholder = PlaceHolderImages.find(p => p.id === userKebabCase);
        if (placeholder) return placeholder;
    }
    if (user?.id) {
        const imageIndex = user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % PlaceHolderImages.length;
        return PlaceHolderImages[imageIndex];
    }
    return PlaceHolderImages.find(p => p.id === 'user-default');
  };

  const onlineFriendsCount = friends.filter(f => f.online).length;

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

      <div id="friendsPage" className="pt-20 pb-6 min-h-screen">
          <div className="max-w-4xl mx-auto px-4">
              <h1 className="text-4xl font-bold font-headline text-primary mb-8 text-center">👥 I Tuoi Amici</h1>
              
              <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg p-6 mb-6 border border-border">
                  <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                          <p className="text-2xl font-bold text-primary">{friends.length}</p>
                          <p className="text-muted-foreground">Amici</p>
                      </div>
                      <div>
                        <Link href="/notifications" className="relative block">
                            <p className="text-2xl font-bold text-blue-400">{pendingRequestsCount}</p>
                            <p className="text-muted-foreground">Richieste in sospeso</p>
                            {pendingRequestsCount > 0 && <div className="absolute top-0 right-1/2 translate-x-12 w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>}
                        </Link>
                      </div>
                      <div>
                          <p className="text-2xl font-bold text-green-400">{onlineFriendsCount}</p>
                          <p className="text-muted-foreground">Amici online</p>
                      </div>
                  </div>
              </div>

              {isLoading ? (
                <p className="text-center text-muted-foreground">Caricamento amici...</p>
              ) : friends.length > 0 ? (
                <div className="space-y-4">
                    {friends.map(friend => {
                      const avatar = getPlaceholderImage(friend);
                      const levelInfo = getLevelData(friend.level || 1, friend.gender);
                      return (
                        <div key={friend.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 flex items-center justify-between border border-border">
                            <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 rounded-full flex items-center justify-center relative overflow-hidden">
                                    <Image src={avatar?.imageUrl || ''} alt={friend.nickname} fill={true} style={{objectFit: "cover"}} data-ai-hint={avatar?.imageHint} />
                                    {friend.online && (
                                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-card"></div>
                                    )}
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <h3 className="font-semibold text-foreground">{friend.nickname}</h3>
                                      {levelInfo && (
                                        <img src={levelInfo.badgeUrl} alt={levelInfo.title} className="w-5 h-5" data-ai-hint={levelInfo.badgeHint}/>
                                      )}
                                    </div>
                                    <p className={`text-muted-foreground text-sm ${friend.online ? 'text-green-400' : ''}`}>
                                        {friend.online ? 'Online' : 'Offline'} • Livello {friend.level || 1} ({levelInfo.title})
                                    </p>
                                </div>
                            </div>
                            <div className="flex space-x-2">
                                <Button variant="outline" onClick={() => handleSendMessage(friend.id)}>
                                    Messaggio
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive">Rimuovi</Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Questa azione rimuoverà definitivamente {friend.nickname} dalla tua lista di amici.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Annulla</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleRemoveFriend(friend.id, friend.nickname)} className="bg-destructive hover:bg-destructive/90">
                                                Rimuovi
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                      )
                    })}
                </div>
              ) : (
                <div className="text-center bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-6 border border-border">
                    <p className="text-muted-foreground">Non hai ancora nessun amico. Cerca persone da aggiungere!</p>
                </div>
              )}
          </div>
      </div>
    </div>
  );
}

    
