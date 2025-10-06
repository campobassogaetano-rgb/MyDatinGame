
"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages, ImagePlaceholder } from "@/lib/placeholder-images";
import { getNotificationsAction, handleFriendRequestAction, handleGroupInvitationAction, getUsersAction, markNotificationAsReadAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Users, UserCheck, Home } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface Notification {
    id: string;
    type: 'friend_request' | 'post_like' | 'post_comment' | 'challenge' | 'group_invitation' | 'friend_request_accepted';
    senderId: string;
    senderName?: string;
    timestamp: number;
    status: 'pending' | 'accepted' | 'rejected' | 'read';
    groupId?: string;
    groupName?: string;
    commentText?: string;
    challengeDetails?: string;
}


interface User {
    id: string;
    [key: string]: any;
}

export default function NotificationsPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [users, setUsers] = useState<Record<string, User>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
        const userId = localStorage.getItem('lettrix-id');
        if (!userId) {
            router.push('/');
            return;
        }
        setCurrentUserId(userId);

        const fetchData = async () => {
            setIsLoading(true);
            const [notificationsResult, usersResult] = await Promise.all([
                getNotificationsAction(userId),
                getUsersAction()
            ]);

            if (notificationsResult.success && notificationsResult.notifications) {
                const notifsArray = Object.entries(notificationsResult.notifications)
                    .map(([id, data]) => ({ id, ...data } as Notification))
                    .sort((a, b) => b.timestamp - a.timestamp);
                setNotifications(notifsArray);
            }

            if (usersResult.success && usersResult.users) {
                setUsers(usersResult.users);
                setCurrentUser({id: userId, ...usersResult.users[userId]});
            }

            setIsLoading(false);
        };

        fetchData();
    }, [router]);

    const getPlaceholderImage = (userId: string): ImagePlaceholder | undefined => {
        const user = users[userId];
        if (user?.nickname) {
            const userKebabCase = user.nickname.toLowerCase().replace(/[.#$[\]]/g, '-');
            const placeholder = PlaceHolderImages.find(p => p.id === userKebabCase);
            if (placeholder) return placeholder;
        }
        return PlaceHolderImages[userId.charCodeAt(0) % PlaceHolderImages.length];
    };

    const handleFriendReq = async (notification: Notification, action: 'accept' | 'reject') => {
        if (!currentUserId || !currentUser?.nickname || !notification.senderName) return;

        const result = await handleFriendRequestAction(notification.id, currentUserId, currentUser.nickname, notification.senderId, action);

        if (result.success) {
            setNotifications(prev => prev.filter(n => n.id !== notification.id));
            toast({
                title: `Richiesta ${action === 'accept' ? 'accettata' : 'rifiutata'}!`,
                description: action === 'accept' ? `Ora sei amico di ${notification.senderName}.` : undefined,
            });
        } else {
            toast({
                title: "Errore",
                description: "Non è stato possibile elaborare la richiesta.",
                variant: "destructive",
            });
        }
    };
    
    const handleGroupInvite = async (notification: Notification, action: 'accept' | 'reject') => {
        if (!currentUserId || !notification.groupId) return;

        const result = await handleGroupInvitationAction(notification.id, currentUserId, notification.groupId, action);

        if (result.success) {
            setNotifications(prev => prev.filter(n => n.id !== notification.id));
            toast({
                title: `Invito ${action === 'accept' ? 'accettato' : 'rifiutato'}!`,
                description: action === 'accept' ? `Ti sei unito al gruppo ${notification.groupName}.` : undefined,
            });
        } else {
            toast({
                title: "Errore",
                description: "Non è stato possibile elaborare l'invito.",
                variant: "destructive",
            });
        }
    };
    
    const handleMarkAsRead = async (notificationId: string) => {
        if (!currentUserId) return;
        const result = await markNotificationAsReadAction(currentUserId, notificationId);
        if (result.success) {
            setNotifications(prev => prev.filter(n => n.id !== notificationId));
        }
    }

    const renderNotification = (notification: Notification) => {
        const avatar = getPlaceholderImage(notification.senderId);
        const timeAgo = new Date(notification.timestamp).toLocaleString('it-IT');
        const sender = users[notification.senderId];

        switch(notification.type) {
            case 'friend_request':
                return (
                    <div key={notification.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 border-l-4 border-secondary">
                        <div className="flex items-center space-x-4">
                             <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                                 {avatar && <Image src={avatar.imageUrl} alt={notification.senderName || ''} width={40} height={40} className="object-cover" />}
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-foreground">{notification.senderName} vuole essere tuo amico</p>
                                <p className="text-muted-foreground text-sm">{timeAgo}</p>
                            </div>
                            {notification.status === 'pending' ? (
                                <div className="flex space-x-2">
                                    <Button onClick={() => handleFriendReq(notification, 'accept')} className="bg-green-600 hover:bg-green-700">Accetta</Button>
                                    <Button onClick={() => handleFriendReq(notification, 'reject')} variant="outline">Rifiuta</Button>
                                </div>
                            ) : (
                                <p className="text-muted-foreground">{notification.status === 'accepted' ? 'Accettata' : 'Rifiutata'}</p>
                            )}
                        </div>
                    </div>
                );
             case 'group_invitation':
                return (
                    <div key={notification.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 border-l-4 border-blue-500">
                        <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-500 text-white">
                                 <Users />
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-foreground">{sender?.nickname} ti ha invitato al gruppo "{notification.groupName}"</p>
                                <p className="text-muted-foreground text-sm">{timeAgo}</p>
                            </div>
                            {notification.status === 'pending' ? (
                                <div className="flex space-x-2">
                                    <Button onClick={() => handleGroupInvite(notification, 'accept')} className="bg-green-600 hover:bg-green-700">Accetta</Button>
                                    <Button onClick={() => handleGroupInvite(notification, 'reject')} variant="outline">Rifiuta</Button>
                                </div>
                            ) : (
                                <p className="text-muted-foreground">{notification.status === 'accepted' ? 'Accettato' : 'Rifiutato'}</p>
                            )}
                        </div>
                    </div>
                );
            case 'friend_request_accepted':
                 return (
                     <div key={notification.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 border-l-4 border-green-500">
                         <div className="flex items-center space-x-4">
                             <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                                {avatar && <Image src={avatar.imageUrl} alt={notification.senderName || ''} width={40} height={40} className="object-cover" />}
                             </div>
                             <div className="flex-1">
                                 <p className="font-semibold text-foreground">{notification.senderName} ha accettato la tua richiesta di amicizia.</p>
                                 <p className="text-muted-foreground text-sm">{timeAgo}</p>
                             </div>
                             <Button onClick={() => handleMarkAsRead(notification.id)} variant="ghost" size="sm">Ok</Button>
                         </div>
                     </div>
                 );
            default:
                 return (
                     <div key={notification.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 border-l-4 border-primary">
                         <div className="flex items-center space-x-4">
                             <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                                {avatar && <Image src={avatar.imageUrl} alt={notification.senderName || ''} width={40} height={40} className="object-cover" />}
                             </div>
                             <div className="flex-1">
                                 <p className="font-semibold text-foreground">Notifica da {notification.senderName}</p>
                                 <p className="text-muted-foreground text-sm">{timeAgo}</p>
                             </div>
                         </div>
                     </div>
                 );
        }
    }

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

      <div id="notificationsPage" className="pt-20 pb-6 min-h-screen">
          <div className="max-w-4xl mx-auto px-4">
              <h1 className="text-4xl font-bold font-headline text-primary mb-8 text-center">🔔 Notifiche</h1>
              
              <div className="space-y-4">
                  {isLoading ? (
                      <p className="text-center text-muted-foreground">Caricamento notifiche...</p>
                  ) : notifications.length > 0 ? (
                      notifications.map(renderNotification)
                  ) : (
                      <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-6 text-center">
                          <p className="text-muted-foreground">Non ci sono nuove notifiche.</p>
                      </div>
                  )}
              </div>
          </div>
      </div>
    </div>
  );
}

    

    
