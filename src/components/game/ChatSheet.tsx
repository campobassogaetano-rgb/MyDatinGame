"use client";

import { useState, useEffect, useRef } from 'react';
import { database } from "@/lib/firebase";
import { ref, onValue, set, push } from "firebase/database";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Smile } from "lucide-react";
import { useAudio } from "@/hooks/use-audio";

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  timestamp: number;
}

const emojis = ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😉', '😊', '😋', '😎', '😍', '😘', '🥰', '😗', '😙', '😚', '🙂', '🤗', '🤩', '🤔', '🤨', '😐', '😑', '😶', '🙄', '😏', '😣', '😥', '😮', '🤐', '😯', '😪', '😫', '😴', '😌', '😛', '😜', '😝', '🤤', '😒', '😓', '😔', '😕', '🙃', '🤑', '😲', '🙁', '😖', '😞', '😟', '😤', '😢', '😭', '😦', '😧', '😨', '😩', '🤯', '😬', '😰', '😱', '🥵', '🥶', '😳', '🤪', '😵', '😡', '😠', '🤬', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '😇', '🤠', '🤡', '🥳', '🥴', '🥺', '🤥', '🤫', '🤭', '🧐', '🤓', '👹', '👺', '💀', '👻', '👽', '🤖', '💩', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👋', '🤚', '🖐', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '🤲', '🙏', '🤝', '💪', '🧠', '❤️', '💔', '🔥', '💯', '💰', '🎉', '🎊', '🎁', '🎈'];

function EmojiSheet({ onEmojiSelect }: { onEmojiSelect: (emoji: string) => void }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="vintage-mini-button">
          <Smile />
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-1/3 bg-background/90 backdrop-blur-md">
        <SheetHeader>
          <SheetTitle className="text-primary font-headline">Seleziona un Emoji</SheetTitle>
        </SheetHeader>
        <div className="py-4 overflow-y-auto h-full">
          <div className="grid grid-cols-8 gap-2">
            {emojis.map((emoji, index) => (
              <button key={`${emoji}-${index}`} onClick={() => onEmojiSelect(emoji)} className="text-3xl hover:bg-accent/30 p-1 rounded transition-all duration-200 hover:scale-125">
                {emoji}
              </button>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function ChatSheet({ 
  open, 
  onOpenChange, 
  playerName, 
  playerId, 
  tableId 
}: { 
  open: boolean, 
  onOpenChange: (open: boolean) => void, 
  playerName: string, 
  playerId: string,
  tableId: string 
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const { playSound } = useAudio();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  
  const prevMessagesCount = useRef(0);
  const isInitialLoad = useRef(true);


  useEffect(() => {
    if (!open || !tableId) return;
    
    isInitialLoad.current = true;
    const chatRef = ref(database, `tables/${tableId}/chat`);
    
    const unsubscribe = onValue(chatRef, (snapshot) => {
      const data = snapshot.val();
      const loadedMessages: ChatMessage[] = data ? Object.entries(data).map(([id, msg]: [string, any]) => ({ id, ...msg })) : [];
      loadedMessages.sort((a, b) => a.timestamp - b.timestamp);
      
      const lastMessage = loadedMessages.length > 0 ? loadedMessages[loadedMessages.length - 1] : null;

      if (!isInitialLoad.current && loadedMessages.length > prevMessagesCount.current && lastMessage && lastMessage.senderId !== playerId) {
        playSound('messageReceived');
      }
      
      setMessages(loadedMessages);
      prevMessagesCount.current = loadedMessages.length;
      if (loadedMessages.length > 0) {
        isInitialLoad.current = false;
      }
    });

    return () => {
        unsubscribe();
        setMessages([]); // Clear messages on close
    };

  }, [open, tableId, playerId, playSound]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (message: string) => {
    if (!message.trim() || !tableId) return;

    const chatRef = ref(database, `tables/${tableId}/chat`);
    const newMessageRef = push(chatRef); 
    
    await set(newMessageRef, {
      senderId: playerId,
      senderName: playerName,
      message: message.trim(),
      timestamp: Date.now()
    });

    playSound('messageSent');
  };

  const handleSendMessage = async () => {
    await sendMessage(newMessage);
    setNewMessage("");
  };

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-background/80 backdrop-blur-md border-l-4 border-primary p-0">
        <div className="h-full flex flex-col">
          <div className="p-6">
            <SheetHeader>
              <SheetTitle className="text-2xl font-bold text-primary font-headline">💬 Chat Tavolo</SheetTitle>
            </SheetHeader>
          </div>
          <div className="flex-1 py-4 min-h-0 px-6">
            <div ref={scrollAreaRef} className="h-full overflow-y-auto space-y-4 pr-2">
              {messages.map((msg) => {
                const isYou = msg.senderId === playerId;
                return (
                  <div key={msg.id} className={`flex flex-col ${isYou ? 'items-end' : 'items-start'}`}>
                    <div className={`rounded-lg p-3 max-w-[80%] ${isYou ? 'bg-primary/20 text-foreground' : 'bg-card/50 text-foreground'}`}>
                      <div className="font-bold text-base text-secondary">{msg.senderName}</div>
                      <p className={`text-lg ${msg.message.length <= 2 ? 'text-3xl' : ''}`}>{msg.message}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="p-4 border-t-2 border-primary/20">
              <div className="flex gap-2">
                  <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => {
                        if(e.key === 'Enter') {
                          handleSendMessage();
                        } else {
                          playSound('typing');
                        }
                      }}
                      placeholder="Scrivi un messaggio..."
                      className="bg-input border-primary/40 focus:border-primary text-foreground"
                  />
                  <EmojiSheet onEmojiSelect={handleEmojiSelect} />
                  <Button onClick={handleSendMessage} className="conceptual-button !p-0 w-12 h-12 flex-shrink-0">
                      <Send className="h-5 w-5" />
                  </Button>
              </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
