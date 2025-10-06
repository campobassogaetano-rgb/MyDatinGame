"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from "next/link";
import Image from "next/image";
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlaceHolderImages, ImagePlaceholder } from "@/lib/placeholder-images";
import { useToast } from '@/hooks/use-toast';
import { getUsersAction, getOrCreateChatIdAction, sendMessageAction, deleteChatAction, markChatAsReadAction } from '@/app/actions';
import { database } from "@/lib/firebase";
import { ref, onValue, off } from "firebase/database";
import { Smile, Send, Trash2, Video, Image as PhotoIcon, Home } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';

// Types
interface UserProfile {
    id: string;
    nickname: string;
    email: string;
    [key: string]: any;
}

interface Message {
    id: string;
    senderId: string;
    senderName: string;
    text?: string;
    imageUrl?: string;
    videoUrl?: string;
    videoFileUrl?: string;
    timestamp: number;
}

interface Conversation {
    chatId: string;
    otherParticipant: UserProfile;
    lastMessage: {
        text: string;
        timestamp: number;
        senderId: string;
    };
    unread: boolean;
}

const emojis = ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😉', '😊', '😋', '😎', '😍', '😘', '🥰', '😗', '😙', '😚', '🙂', '🤗', '🤩', '🤔', '🤨', '😐', '😑', '😶', '🙄', '😏', '😣', '😥', '😮', '🤐', '😯', '😪', '😫', '😴', '😌', '😛', '😜', '😝', '🤤', '😒', '😓', '😔', '😕', '🙃', '🤑', '😲', '🙁', '😖', '😞', '😟', '😤', '😢', '😭', '😦', '😧', '😨', '😩', '🤯', '😬', '😰', '😱', '🥵', '🥶', '😳', '🤪', '😵', '😡', '😠', '🤬', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '😇', '🤠', '🤡', '🥳', '🥴', '🥺', '🤥', '🤫', '🤭', '🧐', '🤓', '👹', '👺', '💀', '👻', '👽', '🤖', '💩', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👋', '🤚', '🖐', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '🤲', '🙏', '🤝', '💪', '🧠', '❤️', '💔', '🔥', '💯', '💰', '🎉', '🎊', '🎁', '🎈'];


export default function MessagesPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();

    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
    const [allUsers, setAllUsers] = useState<Record<string, UserProfile>>({});
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeChatId, setActiveChatId] = useState<string | null>(null);
    const [activeChatMessages, setActiveChatMessages] = useState<Message[]>([]);
    
    const [newMessage, setNewMessage] = useState("");
    const [newMsgModalOpen, setNewMsgModalOpen] = useState(false);
    
    const [newMsgPhoto, setNewMsgPhoto] = useState<string | null>(null); // Stored as base64
    const [newMsgVideoFile, setNewMsgVideoFile] = useState<string | null>(null); // Stored as base64
    const [tempYoutubeUrl, setTempYoutubeUrl] = useState("");
    const [newMsgVideoUrl, setNewMsgVideoUrl] = useState("");
    const [videoModalOpen, setVideoModalOpen] = useState(false);

    const photoInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

    const messageListenersRef = useRef<Record<string, () => void>>({});

    // Fetch current user and all other users
    useEffect(() => {
        const savedUserId = localStorage.getItem('lettrix-id');
        if (!savedUserId) {
            router.push('/');
            return;
        }
        
        const fetchUsers = async () => {
            const result = await getUsersAction();
            if (result.success && result.users) {
                const usersObject: Record<string, UserProfile> = result.users;
                setAllUsers(usersObject);
                
                const currentUserData = usersObject[savedUserId];
                setCurrentUser(currentUserData ? { ...currentUserData, id: savedUserId } : null);
            }
        };
        fetchUsers();
    }, [router]);

    // Fetch conversations for the current user
    useEffect(() => {
        if (!currentUser || Object.keys(allUsers).length === 0) return;

        const chatsRef = ref(database, 'chats');
        const listener = onValue(chatsRef, (snapshot) => {
            const chatsData = snapshot.val();
            if (chatsData) {
                const userChats: Conversation[] = Object.entries(chatsData)
                    .map(([chatId, chatData]: [string, any]) => {
                        if (chatData.participants && chatData.participants[currentUser.id]) {
                            const otherParticipantId = Object.keys(chatData.participants).find(id => id !== currentUser.id);
                            if (otherParticipantId) {
                                const otherParticipant = allUsers[otherParticipantId];
                                if (otherParticipant) {
                                    const lastMessage = chatData.lastMessage || { text: 'Nessun messaggio', timestamp: 0 };
                                    const lastReadTimestamp = chatData.readBy?.[currentUser.id] || 0;
                                    
                                    return {
                                        chatId,
                                        otherParticipant,
                                        lastMessage: lastMessage,
                                        unread: lastMessage.senderId !== currentUser.id && lastMessage.timestamp > lastReadTimestamp
                                    };
                                }
                            }
                        }
                        return null;
                    })
                    .filter((chat): chat is Conversation => chat !== null)
                    .sort((a, b) => b.lastMessage.timestamp - a.lastMessage.timestamp);
                
                setConversations(userChats);
            } else {
                setConversations([]);
            }
        });
        
        return () => off(chatsRef, 'value', listener);

    }, [currentUser, allUsers]);

    // Set active chat from URL param
    useEffect(() => {
        const recipientId = searchParams.get('recipientId');
        if (recipientId && currentUser) {
            const handleRecipient = async () => {
                const res = await getOrCreateChatIdAction(currentUser.id, recipientId);
                if (res.success && res.chatId) {
                    setActiveChatId(res.chatId);
                } else {
                    toast({ title: "Errore", description: "Impossibile avviare la chat.", variant: "destructive" });
                }
            };
            handleRecipient();
        }
    }, [searchParams, currentUser, toast]);
    
    // Listen to messages for the active chat
    useEffect(() => {
        // Cleanup previous listeners
        Object.values(messageListenersRef.current).forEach(offFunc => offFunc());
        messageListenersRef.current = {};

        if (activeChatId && currentUser) {
            // Mark chat as read when it becomes active
            markChatAsReadAction(activeChatId, currentUser.id);
            
            const messagesRef = ref(database, `chats/${activeChatId}/messages`);
            const listener = onValue(messagesRef, (snapshot) => {
                const messagesData = snapshot.val();
                const loadedMessages: Message[] = messagesData ? Object.entries(messagesData).map(([id, msg]: [string, any]) => ({ id, ...msg })) : [];
                loadedMessages.sort((a, b) => a.timestamp - b.timestamp);
                setActiveChatMessages(loadedMessages);
            });
            messageListenersRef.current[activeChatId] = () => off(messagesRef, 'value', listener);
        } else {
            setActiveChatMessages([]);
        }

        return () => {
            Object.values(messageListenersRef.current).forEach(offFunc => offFunc());
        };
    }, [activeChatId, currentUser]);

    const handleSelectConversation = (chatId: string) => {
        setActiveChatId(chatId);
        router.replace('/messages', undefined); // Clear URL params
    };
    
    const handleStartNewConversation = async (otherUserId: string) => {
        if (!currentUser) return;
        setNewMsgModalOpen(false);
        const res = await getOrCreateChatIdAction(currentUser.id, otherUserId);
        if (res.success && res.chatId) {
            setActiveChatId(res.chatId);
        } else {
            toast({ title: "Errore", description: "Impossibile avviare la chat.", variant: "destructive" });
        }
    };
    
    const handleDeleteConversation = async (chatId: string) => {
        if (activeChatId === chatId) {
            setActiveChatId(null);
        }
        await deleteChatAction(chatId);
        toast({ title: "Conversazione eliminata", variant: "destructive"});
    };

    const handleSendMessage = async () => {
        if ((!newMessage.trim() && !newMsgPhoto && !newMsgVideoFile && !newMsgVideoUrl) || !activeChatId || !currentUser) return;
        
        let content: { text?: string; imageUrl?: string; videoUrl?: string; videoFileUrl?: string } = { text: newMessage.trim() };
        
        if (newMsgPhoto) content.imageUrl = newMsgPhoto;
        if (newMsgVideoFile) content.videoFileUrl = newMsgVideoFile;
        if (newMsgVideoUrl) content.videoUrl = newMsgVideoUrl;

        await sendMessageAction(activeChatId, currentUser.id, currentUser.nickname, content);
        
        setNewMessage("");
        setNewMsgPhoto(null);
        setNewMsgVideoFile(null);
        setNewMsgVideoUrl("");
        setTempYoutubeUrl("");
        if (photoInputRef.current) photoInputRef.current.value = "";
        if (videoInputRef.current) videoInputRef.current.value = "";
    };

    const getPlaceholderImage = (user?: UserProfile): ImagePlaceholder | undefined => {
        if (!user) return PlaceHolderImages.find(p => p.id === 'user-default');
        
        if (user.nickname) {
            const userKebabCase = user.nickname.toLowerCase().replace(/[.#$[\]]/g, '-');
            const placeholder = PlaceHolderImages.find(p => p.id === userKebabCase);
            if (placeholder) return placeholder;
        }
        
        if (user.id) {
             return PlaceHolderImages[user.id.charCodeAt(0) % PlaceHolderImages.length];
        }

        return PlaceHolderImages.find(p => p.id === 'user-default');
    };
    
    const activeChatParticipant = activeChatId ? conversations.find(c => c.chatId === activeChatId)?.otherParticipant : null;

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

      <div id="messagesPage" className="pt-20 pb-6 min-h-screen">
            <div className="max-w-6xl mx-auto px-4 flex" style={{ height: 'calc(100vh - 80px)'}}>
                <ConversationList 
                    conversations={conversations}
                    activeChatId={activeChatId}
                    currentUser={currentUser}
                    onSelectConversation={handleSelectConversation}
                    onDeleteConversation={handleDeleteConversation}
                    onNewMessage={() => setNewMsgModalOpen(true)}
                    getPlaceholderImage={getPlaceholderImage}
                />
                
                {activeChatId && activeChatParticipant ? (
                    <ChatArea
                        key={activeChatId} // Re-mount when chat changes
                        chatParticipant={activeChatParticipant}
                        messages={activeChatMessages}
                        currentUser={currentUser!}
                        newMessage={newMessage}
                        onNewMessageChange={setNewMessage}
                        onSendMessage={handleSendMessage}
                        getPlaceholderImage={getPlaceholderImage}
                        newMsgPhoto={newMsgPhoto}
                        setNewMsgPhoto={setNewMsgPhoto}
                        newMsgVideoFile={newMsgVideoFile}
                        setNewMsgVideoFile={setNewMsgVideoFile}
                        newMsgVideoUrl={newMsgVideoUrl}
                        setNewMsgVideoUrl={setNewMsgVideoUrl}
                        tempYoutubeUrl={tempYoutubeUrl}
                        setTempYoutubeUrl={setTempYoutubeUrl}
                        videoModalOpen={videoModalOpen}
                        setVideoModalOpen={setVideoModalOpen}
                        photoInputRef={photoInputRef}
                        videoInputRef={videoInputRef}
                    />
                ) : (
                    <div className="w-2/3 bg-card/90 backdrop-blur-lg rounded-r-lg shadow-lg flex flex-col items-center justify-center text-center p-8">
                        <h2 className="text-2xl font-bold text-primary font-headline">Benvenuto nei messaggi</h2>
                        <p className="text-muted-foreground mt-2">Seleziona una conversazione a sinistra o avviane una nuova per iniziare a chattare.</p>
                    </div>
                )}
            </div>
      </div>
      
       <NewMessageDialog
            open={newMsgModalOpen}
            onOpenChange={setNewMsgModalOpen}
            currentUser={currentUser}
            allUsers={allUsers}
            onStartConversation={handleStartNewConversation}
            getPlaceholderImage={getPlaceholderImage}
        />
    </div>
  );
}

// Sub-components

const ConversationList = ({ conversations, activeChatId, onSelectConversation, onDeleteConversation, onNewMessage, getPlaceholderImage }: any) => {
    return (
        <div className="w-1/3 bg-card/90 backdrop-blur-lg rounded-l-lg shadow-lg flex flex-col border-r border-border">
            <div className="p-4 border-b">
                <h2 className="text-xl font-bold text-primary font-headline">Messaggi</h2>
                <Button id="newMessageBtn" className="mt-2 w-full" onClick={onNewMessage}>
                    Nuovo messaggio
                </Button>
            </div>
            <div className="overflow-y-auto flex-1">
                {conversations.map((convo: Conversation) => {
                    const avatar = getPlaceholderImage(convo.otherParticipant);
                    return (
                        <div 
                            key={convo.chatId} 
                            className={cn(
                                "conversation-item p-4 border-b hover:bg-accent cursor-pointer group relative",
                                activeChatId === convo.chatId && "bg-accent/80"
                            )}
                            onClick={() => onSelectConversation(convo.chatId)}
                        >
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center relative overflow-hidden">
                                     <Image src={avatar?.imageUrl || ''} alt={convo.otherParticipant.nickname} layout="fill" objectFit="cover" />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                    <h3 className="font-semibold truncate">{convo.otherParticipant.nickname}</h3>
                                    <p className="text-muted-foreground text-sm truncate">{convo.lastMessage.text}</p>
                                    <p className="text-muted-foreground/70 text-xs">{new Date(convo.lastMessage.timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                                {convo.unread && <div className="w-2 h-2 bg-primary rounded-full"></div>}
                            </div>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                     <Button variant="ghost" size="icon" className="absolute top-1/2 right-2 -translate-y-1/2 h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-destructive/20 hover:text-destructive">
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Sei sicuro?</AlertDialogTitle><AlertDialogDescription>Questa azione eliminerà la conversazione per sempre.</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                                        <AlertDialogAction onClick={(e) => { e.stopPropagation(); onDeleteConversation(convo.chatId) }} className="bg-destructive hover:bg-destructive/80">Elimina</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const ChatArea = ({ chatParticipant, messages, currentUser, newMessage, onNewMessageChange, onSendMessage, getPlaceholderImage, newMsgPhoto, setNewMsgPhoto, newMsgVideoFile, setNewMsgVideoFile, newMsgVideoUrl, setNewMsgVideoUrl, tempYoutubeUrl, setTempYoutubeUrl, videoModalOpen, setVideoModalOpen, photoInputRef, videoInputRef }: any) => {
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const [popoverOpen, setPopoverOpen] = useState(false);

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
        }
    }, [messages]);
    
    const handleAddEmoji = (emoji: string) => {
        onNewMessageChange(newMessage + emoji);
        setPopoverOpen(false);
    };

    const getYouTubeEmbedUrl = (url: string) => {
        if (!url) return null;
        let videoId = '';
        try {
            const urlObj = new URL(url);
            if (urlObj.hostname === 'youtu.be') {
                videoId = urlObj.pathname.slice(1);
            } else if (urlObj.hostname.includes('youtube.com')) {
                videoId = urlObj.searchParams.get('v') || '';
            }
        } catch (e) {
            return null;
        }
        return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    };

    const fileToBase64 = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
      });
    };

    const onPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const base64 = await fileToBase64(file);
            setNewMsgPhoto(base64);
            setNewMsgVideoUrl("");
            setNewMsgVideoFile(null);
        }
    };
    
    const onVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const base64 = await fileToBase64(file);
            setNewMsgVideoFile(base64);
            setNewMsgPhoto(null);
            setNewMsgVideoUrl("");
            setVideoModalOpen(false);
        }
    };

    const handleAddVideo = () => {
        if (tempYoutubeUrl) {
            setNewMsgVideoUrl(tempYoutubeUrl);
            setNewMsgPhoto(null);
            setNewMsgVideoFile(null);
        }
        setVideoModalOpen(false);
    };

    const participantAvatar = getPlaceholderImage(chatParticipant);

    return (
        <div className="w-2/3 bg-card/90 backdrop-blur-lg rounded-r-lg shadow-lg flex flex-col">
            <div id="chatHeader" className="p-4 border-b bg-background/80">
                <div className="flex items-center space-x-3">
                     <div className="w-10 h-10 rounded-full flex items-center justify-center relative overflow-hidden">
                       <Image src={participantAvatar?.imageUrl || ''} alt={chatParticipant.nickname} layout="fill" objectFit="cover" />
                    </div>
                    <div>
                        <h3 className="font-semibold">{chatParticipant.nickname}</h3>
                    </div>
                </div>
            </div>

            <div id="chatMessages" ref={scrollAreaRef} className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg: Message) => {
                    const embedUrl = msg.videoUrl ? getYouTubeEmbedUrl(msg.videoUrl) : null;
                    return (
                        <div key={msg.id} className={cn("flex", msg.senderId === currentUser.id ? "justify-end" : "justify-start")}>
                            <div className={cn(
                                "rounded-lg p-3 max-w-xs md:max-w-md",
                                msg.senderId === currentUser.id ? "bg-primary text-primary-foreground" : "bg-accent"
                            )}>
                                {msg.text && <p>{msg.text}</p>}
                                {msg.imageUrl && <Image src={msg.imageUrl} alt="Immagine inviata" width={300} height={200} className="rounded-md mt-2 max-w-full h-auto" />}
                                {msg.videoFileUrl && <video src={msg.videoFileUrl} controls className="rounded-md mt-2 max-w-full h-auto" />}
                                {embedUrl && (
                                    <div className="aspect-video mt-2">
                                        <iframe
                                            src={embedUrl}
                                            title="YouTube video player"
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                            className="w-full h-full rounded-lg"
                                        ></iframe>
                                    </div>
                                )}
                                <p className={cn("text-xs mt-1", msg.senderId === currentUser.id ? "text-primary-foreground/70" : "text-muted-foreground")}>
                                    {new Date(msg.timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                    )
                })}
            </div>
            
            {(newMsgPhoto || newMsgVideoFile || newMsgVideoUrl) && (
                <div className="p-4 border-t">
                    <p className="text-sm text-muted-foreground mb-2">Allegato:</p>
                    {newMsgPhoto && (
                        <div className="relative w-32">
                            <Image src={newMsgPhoto} alt="Anteprima" width={100} height={100} className="rounded-md object-cover" />
                            <button onClick={() => setNewMsgPhoto(null)} className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 text-xs">&times;</button>
                        </div>
                    )}
                     {newMsgVideoFile && (
                        <div className="relative w-48">
                            <video src={newMsgVideoFile} className="rounded-md w-full" />
                            <button onClick={() => setNewMsgVideoFile(null)} className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 text-xs">&times;</button>
                        </div>
                    )}
                    {newMsgVideoUrl && (
                        <div className="text-xs text-blue-400 truncate w-48 relative">
                           <span>{newMsgVideoUrl}</span>
                            <button onClick={() => setNewMsgVideoUrl("")} className="absolute -top-1 -right-1 bg-black/70 text-white rounded-full p-0.5 text-xs">&times;</button>
                        </div>
                    )}
                </div>
            )}

            <div className="p-4 border-t">
                <div className="flex items-center space-x-2">
                     <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon"><Video className="text-primary"/></Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Aggiungi un video</DialogTitle>
                                <DialogDescription>Carica un video o incolla un link da YouTube.</DialogDescription>
                            </DialogHeader>
                            <Tabs defaultValue="youtube" className="w-full">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="youtube">YouTube</TabsTrigger>
                                    <TabsTrigger value="upload">Carica</TabsTrigger>
                                </TabsList>
                                <TabsContent value="youtube" className="space-y-4 pt-4">
                                    <Input type="url" placeholder="https://www.youtube.com/watch?v=..." value={tempYoutubeUrl} onChange={(e) => setTempYoutubeUrl(e.target.value)} />
                                    <Button onClick={handleAddVideo} className="w-full">Aggiungi da YouTube</Button>
                                </TabsContent>
                                <TabsContent value="upload" className="space-y-4 pt-4 text-center">
                                    <p className="text-sm text-muted-foreground">Carica un file video dal tuo dispositivo.</p>
                                    <Button onClick={() => videoInputRef.current?.click()} className="w-full">Scegli file video</Button>
                                </TabsContent>
                            </Tabs>
                        </DialogContent>
                    </Dialog>

                    <Button variant="ghost" size="icon" onClick={() => photoInputRef.current?.click()}><PhotoIcon className="text-primary"/></Button>

                    <input type="file" ref={photoInputRef} onChange={onPhotoSelect} accept="image/*" className="hidden" />
                    <input type="file" ref={videoInputRef} onChange={onVideoFileSelect} accept="video/*" className="hidden" />
                    
                    <Input 
                        type="text" 
                        id="messageInput" 
                        placeholder="Scrivi un messaggio..." 
                        className="flex-1 px-4 py-2 bg-input rounded-full focus:ring-2 focus:ring-primary focus:border-transparent"
                        value={newMessage}
                        onChange={(e) => onNewMessageChange(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && onSendMessage()}
                    />
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon"><Smile className="text-primary"/></Button>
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
                    <Button id="sendMessageBtn" onClick={onSendMessage}><Send className="w-5 h-5"/></Button>
                </div>
            </div>
        </div>
    );
};

const NewMessageDialog = ({ open, onOpenChange, currentUser, allUsers, onStartConversation, getPlaceholderImage }: any) => {
    const [searchTerm, setSearchTerm] = useState("");
    
    if (!currentUser) return null;

    const friends = Object.values(allUsers).filter((user: UserProfile) => 
        user.id !== currentUser.id && 
        user.nickname && 
        user.nickname.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Inizia una nuova conversazione</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                    <Input 
                        placeholder="Cerca un amico..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="mb-4"
                    />
                    <div className="max-h-[400px] overflow-y-auto space-y-2">
                        {friends.map((friend: UserProfile, index: number) => {
                            const avatar = getPlaceholderImage(friend);
                            return (
                                <div key={friend.id || index} onClick={() => onStartConversation(friend.id)} className="flex items-center p-2 rounded-md hover:bg-accent cursor-pointer">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center relative overflow-hidden mr-3">
                                         <Image src={avatar?.imageUrl || ''} alt={friend.nickname} layout="fill" objectFit="cover" />
                                    </div>
                                    <span className="font-semibold text-foreground">{friend.nickname}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
