"use client";

import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

interface BurracoChatProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tableId: string;
    playerId: string;
    playerName: string;
}

export default function BurracoChat({ open, onOpenChange, tableId, playerId, playerName }: BurracoChatProps) {
    const [messages, setMessages] = useState([
        { id: '1', senderName: 'SISTEMA', text: 'Partita iniziata! Buona fortuna.'},
        { id: '2', senderName: 'Marco_87', text: 'Benvenuti!'},
    ]);
    const [newMessage, setNewMessage] = useState("");

    const handleSendMessage = () => {
        if (newMessage.trim()) {
            // Qui andrebbe la logica per inviare il messaggio al DB
            console.log("Sending:", newMessage);
            setNewMessage("");
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="bg-gradient-to-br from-green-900/80 to-black/80 text-amber-100 border-l-4 border-amber-400/50 backdrop-blur-md">
                <SheetHeader>
                    <SheetTitle className="text-2xl text-amber-300 font-serif" style={{fontFamily: "'Cinzel', serif"}}>Chat del Tavolo</SheetTitle>
                </SheetHeader>
                <div className="h-full flex flex-col pt-4">
                    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                        {messages.map(msg => (
                            <div key={msg.id}>
                                <span className="font-bold text-amber-400">{msg.senderName}: </span>
                                <span className="text-white/90">{msg.text}</span>
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-2 mt-4">
                        <Input 
                            placeholder="Scrivi un messaggio..." 
                            className="bg-black/40 border-amber-600/50 text-white"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        />
                        <Button onClick={handleSendMessage} className="bg-amber-600 hover:bg-amber-500 text-black">
                            <Send size={18} />
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
