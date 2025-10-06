"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Smile } from "lucide-react";
import type { Comment as CommentType } from '@/lib/social';


interface CommentSectionProps {
    comments: CommentType[];
    onCommentSubmit: (commentText: string) => void;
    inputRef: React.RefObject<HTMLInputElement>;
    emojis: string[];
    currentUserData: { id?: string, name?: string, avatar?: string | null, nickname?: string };
}

export default function CommentSection({ comments, onCommentSubmit, inputRef, emojis, currentUserData }: CommentSectionProps) {
    const [newComment, setNewComment] = useState("");
    const [emojiPopoverOpen, setEmojiPopoverOpen] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        onCommentSubmit(newComment);
        setNewComment("");
    };

    const handleAddEmoji = (emoji: string) => {
        setNewComment(prev => prev + emoji);
        setEmojiPopoverOpen(false);
    };

    return (
        <div className="space-y-4">
            {/* List of comments */}
            <div className="space-y-3">
                {comments.map((comment, index) => (
                    <div key={`${comment.id}-${index}`} className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                           {comment.userAvatar ? <Image src={comment.userAvatar} alt={comment.userName} width={32} height={32} className="object-cover" /> : <span>{comment.userName.charAt(0)}</span> }
                        </div>
                        <div className="flex-1 bg-accent rounded-lg p-2">
                            <p className="font-semibold text-sm text-accent-foreground">{comment.userName}</p>
                            <p className="text-sm text-accent-foreground/80 break-words">{comment.text}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Form to add a new comment */}
            <form onSubmit={handleSubmit} className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden bg-muted">
                     {currentUserData.avatar ? (
                        <Image src={currentUserData.avatar} alt={currentUserData.nickname || ''} width={32} height={32} className="object-cover" />
                     ) : (
                        <span className="text-sm font-bold text-primary-foreground">{currentUserData.nickname?.charAt(0)}</span>
                     )}
                </div>
                <Input
                    ref={inputRef}
                    type="text"
                    placeholder="Scrivi un commento..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 bg-input"
                />
                <Popover open={emojiPopoverOpen} onOpenChange={setEmojiPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                      <Smile className="h-5 w-5"/>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80">
                    <div className="max-h-48 overflow-y-auto">
                        <div className="grid grid-cols-8 gap-2">
                            {emojis.map((emoji, index) => (
                                <button key={`${emoji}-${index}`} type="button" onClick={() => handleAddEmoji(emoji)} className="text-2xl hover:bg-accent p-1 rounded transition-colors">{emoji}</button>
                            ))}
                        </div>
                    </div>
                  </PopoverContent>
                </Popover>
                <Button type="submit" size="sm">
                    Pubblica
                </Button>
            </form>
        </div>
    );
}
