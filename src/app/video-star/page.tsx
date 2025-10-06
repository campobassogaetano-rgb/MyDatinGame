
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { database } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import type { Post } from '@/lib/social';
import { Crown, Heart, MessageCircle, Eye, Info, Home } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getLastRankingPostTimestampAction, createSystemPostAndNotificationsAction, getUsersAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type RankedPost = Post & {
    score: number;
    authorNickname: string;
    authorAvatar: string;
};

export default function VideoStarPage() {
    const [rankedPhotos, setRankedPhotos] = useState<RankedPost[]>([]);
    const [rankedVideos, setRankedVideos] = useState<RankedPost[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        const postsRef = ref(database, 'posts');
        const usersRef = ref(database, 'users');

        const unsubscribe = onValue(postsRef, async (snapshot) => {
            if (!snapshot.exists()) {
                setIsLoading(false);
                return;
            }
            
            const postsData = snapshot.val();
            const usersSnapshot = await onValue(usersRef, (usersSnap) => {
              const usersData = usersSnap.val() || {};
              
              const allPosts: Post[] = Object.entries(postsData).map(([id, post]) => ({
                  id,
                  ...(post as any),
              }));

              const scoredPosts: RankedPost[] = allPosts.map(post => {
                  const likers = post.likers ? (Array.isArray(post.likers) ? post.likers : Object.keys(post.likers)) : [];
                  const commentsData = post.commentsData ? (Array.isArray(post.commentsData) ? post.commentsData : Object.values(post.commentsData)) : [];
                  
                  const likeScore = (likers.length || 0) * 2;
                  const commentScore = (commentsData.length || 0) * 3;
                  const viewScore = post.views || 0;
                  const score = likeScore + commentScore + viewScore;
                  
                  const author = usersData[post.userId] || {};

                  return {
                      ...post,
                      likers,
                      commentsData,
                      score,
                      authorNickname: author.nickname || 'Anonimo',
                      authorAvatar: author.profilePhoto
                  };
              });

              const photos = scoredPosts
                .filter(p => p.photo)
                .sort((a, b) => b.score - a.score)
                .slice(0, 50); // Top 50 photos

              const videos = scoredPosts
                .filter(p => p.videoUrl)
                .sort((a, b) => b.score - a.score)
                .slice(0, 50); // Top 50 videos

              setRankedPhotos(photos);
              setRankedVideos(videos);
              setIsLoading(false);

            }, { onlyOnce: true });
        });

        return () => unsubscribe();
    }, []);
    
    const getYouTubeEmbedUrl = (url: string) => {
        let videoId = '';
        try {
            const urlObj = new URL(url);
            if (urlObj.hostname === 'youtu.be') {
                videoId = urlObj.pathname.slice(1);
            } else if (urlObj.hostname.includes('youtube.com')) {
                videoId = urlObj.searchParams.get('v') || '';
            }
        } catch (e) { return null; }
        return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    };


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

            <main id="videoStarPage" className="max-w-6xl mx-auto pt-24 pb-6 px-4">
                <div className="text-center mb-12">
                    <h1 className="text-6xl font-extrabold font-headline text-primary animate-pulse">Video Star</h1>
                    <p className="text-muted-foreground mt-2 text-lg">La classifica settimanale dei contenuti più amati dalla community!</p>
                </div>

                <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg p-6 mb-8 border border-border flex items-start gap-4">
                    <Info className="h-8 w-8 text-secondary flex-shrink-0 mt-1" />
                    <div>
                        <h3 className="text-xl font-bold text-secondary font-headline">Conquista la Corona!</h3>
                        <p className="text-muted-foreground mt-2">
                            Benvenuto nell'arena dei creatori! Qui, ogni settimana, i tuoi post si sfidano per la gloria. Il punteggio viene calcolato con una formula segreta che premia la popolarità e l'interazione.
                            <br/>
                            <strong className="text-foreground">Punti Popolarità = (Mi piace × 2) + (Commenti × 3) + (Visualizzazioni)</strong>
                            <br/>
                            Solo i migliori raggiungono la vetta. Ma attenzione: chi manterrà la corona più a lungo entrerà nella leggenda di Video Star!
                        </p>
                    </div>
                </div>

                <Tabs defaultValue="photos" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="photos">🏆 Top Foto</TabsTrigger>
                        <TabsTrigger value="videos">🎬 Top Video</TabsTrigger>
                    </TabsList>
                    <TabsContent value="photos" className="mt-6">
                        {isLoading ? <p className="text-center text-muted-foreground">Caricamento classifica foto...</p> : (
                          <div className="space-y-4">
                            {rankedPhotos.map((post, index) => (
                                <RankedItem key={post.id} post={post} rank={index + 1} />
                            ))}
                            {rankedPhotos.length === 0 && <p className="text-center text-muted-foreground p-8">Nessuna foto in classifica questa settimana. Sii il primo!</p>}
                          </div>
                        )}
                    </TabsContent>
                    <TabsContent value="videos" className="mt-6">
                         {isLoading ? <p className="text-center text-muted-foreground">Caricamento classifica video...</p> : (
                           <div className="space-y-4">
                            {rankedVideos.map((post, index) => (
                                 <RankedItem key={post.id} post={post} rank={index + 1} embedUrl={getYouTubeEmbedUrl(post.videoUrl || '')} />
                            ))}
                             {rankedVideos.length === 0 && <p className="text-center text-muted-foreground p-8">Nessun video in classifica questa settimana. Sii il primo!</p>}
                           </div>
                         )}
                    </TabsContent>
                </Tabs>
            </main>
        </div>
    );
}


const RankedItem = ({ post, rank, embedUrl }: { post: RankedPost; rank: number; embedUrl?: string | null }) => {
    const medal = rank === 1 ? <Crown className="w-8 h-8 text-yellow-400"/> : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    
    return (
        <Link href={`/home#post-${post.id}`} passHref>
            <div className="bg-card/80 backdrop-blur-md rounded-lg shadow-lg border border-border flex flex-col md:flex-row items-center p-4 gap-4 transition-all hover:border-primary/50 hover:shadow-primary/10 hover:scale-105 cursor-pointer">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <span className="text-4xl font-bold w-16 text-center">{medal}</span>
                    <div className="flex-shrink-0">
                        {post.photo ? (
                            <Image src={post.photo} alt={`Foto di ${post.authorNickname}`} width={128} height={128} className="rounded-lg object-cover w-32 h-32" />
                        ) : embedUrl ? (
                             <div className="w-32 h-32 bg-black rounded-lg flex items-center justify-center">
                                <Image src={`https://img.youtube.com/vi/${new URL(embedUrl).pathname.split('/').pop()}/0.jpg`} alt="Video thumbnail" width={128} height={96} className="rounded-md"/>
                             </div>
                        ) : (
                            <div className="w-32 h-32 bg-muted rounded-lg"></div>
                        )}
                    </div>
                </div>
                
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                        <Image src={post.authorAvatar || `https://picsum.photos/seed/${post.userId}/40/40`} alt={post.authorNickname} width={24} height={24} className="rounded-full" />
                        <p className="font-semibold text-foreground">{post.authorNickname}</p>
                    </div>
                    <p className="text-muted-foreground text-sm italic line-clamp-2">"{post.postText || 'Nessuna descrizione'}"</p>
                </div>
                
                <div className="flex flex-col items-end justify-center gap-2 text-right">
                    <div className="flex items-center gap-1 text-primary">
                        <Crown className="h-5 w-5" />
                        <span className="font-bold text-lg">{post.score}</span>
                    </div>
                    <div className="text-xs text-muted-foreground flex gap-3">
                        <span className="flex items-center gap-1"><Heart className="h-3 w-3"/> {post.likers?.length || 0}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3"/> {post.commentsData?.length || 0}</span>
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3"/> {post.views || 0}</span>
                    </div>
                </div>
            </div>
        </Link>
    );
};
