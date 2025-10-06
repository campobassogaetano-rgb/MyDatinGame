
"use client";

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MessageCircle as MessageCircleIcon, Heart, Globe, Users, Lock, Repeat, Trash2, MoreHorizontal, PlayIcon } from 'lucide-react';
import CommentSection from "@/components/features/CommentSection";
import type { Post, PrivacySetting } from '@/lib/social';
import { incrementPostViewAction } from '@/app/actions';

interface PostCardProps {
    post: Post;
    onLike: (id: string) => void;
    onCommentSubmit: (postId: string, commentText: string) => void;
    onShare: (post: Post, privacy: PrivacySetting) => void;
    onDelete: (id: string) => void;
    emojis: string[];
    currentUserData: any;
    allUsers: any;
}

const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return null;
    let videoId = '';
    try {
        const urlObj = new URL(url);
        if (urlObj.hostname === 'youtu.be') videoId = urlObj.pathname.slice(1);
        else if (urlObj.hostname.includes('youtube.com')) videoId = urlObj.searchParams.get('v') || '';
    } catch (e) { return null; }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
};

const PrivacyIcon = ({ privacy, className }: { privacy: PrivacySetting, className?: string }) => {
    switch (privacy) {
        case "amici": return <Users className={`h-4 w-4 ${className}`} />;
        case "solo io": return <Lock className={`h-4 w-4 ${className}`} />;
        default: return <Globe className={`h-4 w-4 ${className}`} />;
    }
};

const LikeIcon = () => <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd"></path></svg>;
const CommentIcon = () => <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd"></path></svg>;
const ShareIcon = () => <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z"></path></svg>;

export default function PostCard({ post, onLike, onCommentSubmit, onShare, onDelete, emojis, currentUserData, allUsers }: PostCardProps) {
    const [showComments, setShowComments] = useState(false);
    const commentInputRef = useRef<HTMLInputElement>(null);
    const [isMediaOpen, setIsMediaOpen] = useState(false);
    const [showVideo, setShowVideo] = useState(false);
    
    const handleCommentClick = () => {
        setShowComments(prev => !prev);
        setTimeout(() => {
            if (!showComments) commentInputRef.current?.focus();
        }, 100);
    };
    
    const handleMediaClick = () => {
      if (post.photo) {
        incrementPostViewAction(post.id);
        setIsMediaOpen(true);
      }
    };
    
    const handleVideoPlay = () => {
        incrementPostViewAction(post.id);
        setShowVideo(true);
    };

    const uniqueCommenters = Array.from(new Set(post.commentsData?.map(c => c.userId) || []))
        .map(userId => {
            const comment = post.commentsData!.find(c => c.userId === userId);
            return { userId, userName: comment!.userName };
        });

    const currentUserId = currentUserData?.id || '';
    
    const videoId = post.videoUrl ? getYouTubeEmbedUrl(post.videoUrl)?.split('/').pop() : null;

    return (
    <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg border border-border">
        <div className="p-4">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                    <Link href={`/profile/${post.userId}`}>
                      <div className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer hover:brightness-110 transition-all overflow-hidden bg-muted">
                         {post.userAvatar ? <Image src={post.userAvatar} alt={post.userName} width={40} height={40} className="object-cover" /> : <span className="font-bold">{post.userName.charAt(0)}</span>}
                      </div>
                    </Link>
                    <div>
                        <h3 className="font-semibold text-card-foreground">{post.userName}</h3>
                        <div className="flex items-center space-x-1 text-muted-foreground">
                          <p className="text-sm">{new Date(post.timestamp).toLocaleString('it-IT')}</p>
                          <PrivacyIcon privacy={post.privacy} className="text-muted-foreground/70" />
                        </div>
                    </div>
                </div>
                {post.userId === currentUserId && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onSelect={() => onShare(post, 'tutti')}>
                                <Repeat className="mr-2 h-4 w-4" /> Pubblica di nuovo
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                                        <Trash2 className="mr-2 h-4 w-4" /> Rimuovi Post
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Questa azione è irreversibile. Il post verrà eliminato definitivamente.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => onDelete(post.id)} className="bg-destructive hover:bg-destructive/90">
                                            Elimina
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
            <p className="px-4 text-card-foreground/90 mb-3 whitespace-pre-wrap">{post.postText}</p>
            <div className="mt-3">
                {post.photo && <div onClick={handleMediaClick} className="cursor-pointer"><Image src={post.photo} alt="Post image" width={500} height={300} className="rounded-lg w-full aspect-video object-cover" /></div>}
                {post.videoFile && <div className="aspect-video"><video src={post.videoFile} controls className="w-full h-full rounded-lg object-cover" onPlay={() => incrementPostViewAction(post.id)}></video></div>}
                {videoId && !showVideo && (
                    <div onClick={handleVideoPlay} className="relative aspect-video cursor-pointer group">
                        <Image src={`https://img.youtube.com/vi/${videoId}/0.jpg`} alt="Video thumbnail" fill className="object-cover rounded-lg" />
                         <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <PlayIcon className="h-16 w-16 text-white/80 group-hover:scale-110 transition-transform" />
                        </div>
                    </div>
                )}
                {videoId && showVideo && (
                    <div className="aspect-video">
                        <iframe src={`https://www.youtube.com/embed/${videoId}?autoplay=1`} title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full rounded-lg"></iframe>
                    </div>
                )}
            </div>
        </div>
        
        <div className="flex justify-between items-center text-sm text-muted-foreground px-4 pb-3">
            <Popover>
                <PopoverTrigger asChild>
                    <button className="hover:underline">{post.likers?.length || 0} Mi piace</button>
                </PopoverTrigger>
                {post.likers?.length > 0 && (
                    <PopoverContent className="w-auto p-2">
                         <div className="space-y-1">
                               {post.likers.map(likerId => {
                                   const liker = allUsers[likerId];
                                   if (!liker) return null;
                                   return (
                                        <Link key={likerId} href={`/profile/${likerId}`} passHref>
                                            <div className="flex items-center gap-2 text-sm hover:bg-accent p-1 rounded-md cursor-pointer">
                                                {liker.profilePhoto ? (
                                                    <Image src={liker.profilePhoto} alt={liker.nickname} width={24} height={24} className="rounded-full" />
                                                ) : (
                                                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs text-primary-foreground">{liker.nickname.charAt(0)}</div>
                                                )}
                                                <span className="hover:underline">{liker.nickname}</span>
                                            </div>
                                        </Link>
                                   )
                               })}
                          </div>
                    </PopoverContent>
                )}
            </Popover>
            <Popover>
                <PopoverTrigger asChild>
                    <button className="hover:underline">{post.commentsData?.length || 0} Commenti</button>
                </PopoverTrigger>
                 {uniqueCommenters.length > 0 && (
                    <PopoverContent className="w-auto p-2">
                         <div className="space-y-1">
                            {uniqueCommenters.map(({ userId, userName }) => (
                                <div key={userId} className="flex items-center gap-2 text-sm">
                                    <MessageCircleIcon className="h-4 w-4 text-blue-500" />
                                     <Link href={`/profile/${userId}`} passHref>
                                        <span className="hover:underline cursor-pointer">{userName}</span>
                                      </Link>
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                 )}
            </Popover>
        </div>

        <div className="border-t border-border px-4 py-2">
            <div className="flex justify-around items-center">
                <button onClick={() => onLike(post.id)} className={`flex items-center space-x-2 text-muted-foreground hover:text-red-500 transition-colors ${post.likers?.includes(currentUserId) ? 'text-red-500' : ''}`}>
                    <LikeIcon />
                    <span>Mi piace</span>
                </button>
                <button onClick={handleCommentClick} className="flex items-center space-x-2 text-muted-foreground hover:text-blue-500 transition-colors">
                    <CommentIcon />
                    <span>Commenta</span>
                </button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button className="flex items-center space-x-2 text-muted-foreground hover:text-green-500 transition-colors">
                            <ShareIcon />
                            <span>Condividi</span>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onSelect={() => onShare(post, 'tutti')}>
                            <Globe className="mr-2 h-4 w-4" /> Condividi con tutti
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onShare(post, 'amici')}>
                            <Users className="mr-2 h-4 w-4" /> Condividi con amici
                        </DropdownMenuItem>
                         <DropdownMenuItem onSelect={() => onShare(post, 'solo io')}>
                            <Lock className="mr-2 h-4 w-4" /> Condividi solo con me
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
        {showComments && (
            <div className="p-4 border-t border-border">
                <CommentSection
                    comments={post.commentsData || []}
                    onCommentSubmit={(commentText) => onCommentSubmit(post.id, commentText)}
                    inputRef={commentInputRef}
                    emojis={emojis}
                    currentUserData={currentUserData}
                />
            </div>
        )}
        <Dialog open={isMediaOpen} onOpenChange={setIsMediaOpen}>
          <DialogContent className="max-w-4xl p-0">
             <DialogHeader className="p-4">
                <DialogTitle>Post di {post.userName}</DialogTitle>
                <DialogDescription className="line-clamp-2">{post.postText}</DialogDescription>
             </DialogHeader>
             {post.photo && <Image src={post.photo} alt="Post image" width={1000} height={800} className="rounded-b-lg w-full h-auto object-contain" />}
          </DialogContent>
        </Dialog>
    </div>
);
}
