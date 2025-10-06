
"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Home, MessageSquare, UserPlus } from 'lucide-react';
import { database } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import { getLevelData, LevelInfo } from '@/lib/levels';
import type { Post } from '@/lib/social';
import { useToast } from '@/hooks/use-toast';
import { sendFriendRequestAction, getFriendsAction } from '@/app/actions';


export default function UserProfilePage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const userId = params.userId as string;

    const [profileData, setProfileData] = useState<any>(null);
    const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFriend, setIsFriend] = useState(false);
    const [friendRequestSent, setFriendRequestSent] = useState(false);

    const currentUserId = typeof window !== 'undefined' ? localStorage.getItem('lettrix-id') : null;
    const currentUserNickname = typeof window !== 'undefined' ? localStorage.getItem('lettrix-nickname') : null;

    useEffect(() => {
        if (!userId) return;

        if (userId === currentUserId) {
            router.push('/profile');
            return;
        }

        const userRef = ref(database, `users/${userId}`);
        const userListener = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                setProfileData({ ...data, id: userId });
                setLevelInfo(getLevelData(data.level || 1, data.gender || 'uomo'));
            } else {
                // Handle user not found
            }
            setIsLoading(false);
        });
        
        // Check friendship status
        if(currentUserId) {
            getFriendsAction(currentUserId).then(res => {
                if(res.success && res.friends) {
                    setIsFriend(res.friends.some(f => f.id === userId));
                }
            });
        }


        const postsRef = ref(database, 'posts');
        const postsListener = onValue(postsRef, (snapshot) => {
             const postsData = snapshot.val() || {};
             const loadedPosts: Post[] = Object.entries(postsData)
                .map(([id, post]: [string, any]) => ({
                    id,
                    ...post,
                    userName: profileData?.nickname || 'Utente',
                    userAvatar: profileData?.profilePhoto,
                    likers: post.likers ? Object.keys(post.likers) : [],
                }))
                .filter(p => p.userId === userId && p.privacy === 'tutti')
                .sort((a, b) => b.timestamp - a.timestamp);
            setPosts(loadedPosts);
        });


        return () => {
            userListener();
            postsListener();
        };
    }, [userId, currentUserId, router, profileData?.nickname, profileData?.profilePhoto]);

    const handleAddFriend = async () => {
        if (!currentUserId || !currentUserNickname) {
            toast({ title: 'Effettua il login per aggiungere amici', variant: 'destructive'});
            return;
        }
        const result = await sendFriendRequestAction(currentUserId, currentUserNickname, userId);
        if (result.success) {
            toast({ title: 'Richiesta di amicizia inviata!' });
            setFriendRequestSent(true);
        } else {
            toast({ title: 'Errore', description: result.error, variant: 'destructive' });
        }
    };
    
    const handleSendMessage = () => {
        router.push(`/messages?recipientId=${userId}`);
    };


    if (isLoading) {
        return <div className="min-h-screen game-body flex items-center justify-center"><p>Caricamento profilo...</p></div>;
    }

    if (!profileData) {
        return <div className="min-h-screen game-body flex items-center justify-center"><p>Utente non trovato.</p></div>;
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
                    <Link href="/home" passHref>
                        <Button variant="outline"><Home className="mr-2"/> Torna alla Home</Button>
                    </Link>
                </div>
            </header>

            <div id="profilePage" className="pt-16 pb-6 min-h-screen">
                {/* Cover Photo */}
                <div className="h-80 bg-gradient-to-r from-primary/70 via-primary/50 to-secondary/70 relative overflow-hidden">
                    {profileData.coverPhoto && (
                        <Image 
                            src={profileData.coverPhoto} 
                            alt="Immagine di copertina" 
                            fill
                            className="object-cover"
                             style={{ objectPosition: `50% ${profileData.coverPosition || 50}%` }}
                        />
                    )}
                     <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                </div>

                {/* Profile Picture & Actions */}
                 <div className="max-w-4xl mx-auto px-4">
                    <div className="flex flex-col md:flex-row items-center md:items-end -mt-20 relative">
                        <div className="w-40 h-40 bg-primary rounded-full border-4 border-background flex items-center justify-center shadow-lg overflow-hidden flex-shrink-0">
                           {profileData.profilePhoto ? (
                                <Image src={profileData.profilePhoto} alt="Foto profilo" width={160} height={160} className="object-cover" />
                            ) : (
                                <span className="text-primary-foreground font-bold text-5xl">{profileData.nickname.charAt(0).toUpperCase()}</span>
                            )}
                        </div>
                        <div className="md:ml-6 mt-4 md:mt-0 text-center md:text-left flex-grow">
                             <h1 className="text-4xl font-bold">{profileData.nickname}</h1>
                        </div>
                        <div className="mt-4 md:mt-0 flex gap-2">
                           {isFriend ? (
                                <Button onClick={handleSendMessage}><MessageSquare className="mr-2"/> Invia Messaggio</Button>
                           ) : (
                                <Button onClick={handleAddFriend} disabled={friendRequestSent}>
                                    <UserPlus className="mr-2"/> 
                                    {friendRequestSent ? 'Richiesta inviata' : 'Aggiungi Amico'}
                                </Button>
                           )}
                        </div>
                    </div>
                 </div>

                {/* Profile Info */}
                <div className="max-w-4xl mx-auto px-4 pt-8">
                     <div className="bg-card/80 backdrop-blur-lg rounded-lg shadow-lg p-6 space-y-6 border border-border">
                        <p className="text-muted-foreground italic text-center">"{profileData.bio || 'Nessuna biografia impostata.'}"</p>
                         {levelInfo && (
                            <div className="flex items-center justify-center gap-4">
                                <img
                                    src={levelInfo.badgeUrl}
                                    alt={levelInfo.title}
                                    className="w-16 h-16"
                                    data-ai-hint={levelInfo.badgeHint}
                                />
                                 <span className="font-semibold text-primary text-lg">{`${levelInfo.title}`}</span>
                            </div>
                        )}
                        <div className="flex justify-center items-center flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                            <span>📍 {profileData.city}</span>
                            <span>🎂 {profileData.age} anni</span>
                            <span>💕 {profileData.relationship}</span>
                        </div>
                     </div>

                    <div className="mt-8">
                        <h2 className="text-2xl font-headline text-primary mb-4">Post di {profileData.nickname}</h2>
                        <div className="space-y-6">
                            {posts.length > 0 ? posts.map(post => (
                                <div key={post.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg p-4 border border-border">
                                    <p className="text-card-foreground/90 whitespace-pre-wrap">{post.postText}</p>
                                    {post.photo && <Image src={post.photo} alt="Post image" width={500} height={300} className="mt-3 rounded-lg w-full object-cover" />}
                                    {/* More post details can be added here */}
                                </div>
                            )) : (
                                <p className="text-muted-foreground text-center">Questo utente non ha ancora pubblicato nessun post pubblico.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}


    