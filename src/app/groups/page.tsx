"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from "next/link";
import Image from "next/image";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PlaceHolderImages, ImagePlaceholder } from "@/lib/placeholder-images";
import { useToast } from '@/hooks/use-toast';
import { 
    getGroupsForUserAction, 
    createGroupAction, 
    searchGroupsAction, 
    sendGroupMessageAction,
    getGroupMessagesAction,
    getGroupDetailsAction,
    deleteGroupAction,
    sendGroupInvitationAction,
    getFriendsAction,
    markGroupChatAsReadAction,
    removeMemberFromGroupAction,
    getUsersAction
} from '@/app/actions';
import { database } from "@/lib/firebase";
import { ref, onValue, off } from "firebase/database";
import { Smile, Send, Trash2, Video, Image as PhotoIcon, Users, Lock, Search, PlusCircle, Settings, UserPlus, UserX, Home } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Types
interface UserProfile {
    id: string;
    nickname: string;
    email: string;
    [key: string]: any;
}

interface Group {
    id: string;
    name: string;
    description: string;
    isPrivate: boolean;
    createdBy: string;
    members: Record<string, boolean>;
    lastMessage?: {
        text: string;
        timestamp: number;
        senderName: string;
        senderId: string;
    };
    unread?: boolean;
}

interface GroupMessage {
    id: string;
    senderId: string;
    senderName: string;
    text?: string;
    imageUrl?: string;
    videoUrl?: string;
    timestamp: number;
}

const emojis = ['😀', '😁', '😂', '🤣', '😃', '😄', '😅', '😆', '😉', '😊', '😋', '😎', '😍', '😘', '🥰', '😗', '😙', '😚', '🙂', '🤗', '🤩', '🤔', '🤨', '😐', '😑', '😶', '🙄', '😏', '😣', '😥', '😮', '🤐', '😯', '😪', '😫', '😴', '😌', '😛', '😜', '😝', '🤤', '😒', '😓', '😔', '😕', '🙃', '🤑', '😲', '🙁', '😖', '😞', '😟', '😤', '😢', '😭', '😦', '😧', '😨', '😩', '🤯', '😬', '😰', '😱', '🥵', '🥶', '😳', '🤪', '😵', '😡', '😠', '🤬', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '😇', '🤠', '🤡', '🥳', '🥴', '🥺', '🤥', '🤫', '🤭', '🧐', '🤓', '👹', '👺', '💀', '👻', '👽', '🤖', '💩', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👋', '🤚', '🖐', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '🤲', '🙏', '🤝', '💪', '🧠', '❤️', '💔', '🔥', '💯', '💰', '🎉', '🎊', '🎁', '🎈'];


export default function GroupsPage() {
    const router = useRouter();
    const { toast } = useToast();

    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
    const [myGroups, setMyGroups] = useState<Group[]>([]);
    const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
    const [activeGroupDetails, setActiveGroupDetails] = useState<Group | null>(null);
    const [activeGroupMessages, setActiveGroupMessages] = useState<GroupMessage[]>([]);
    
    const [newMessage, setNewMessage] = useState("");
    const [newMsgPhoto, setNewMsgPhoto] = useState<string | null>(null); // Base64
    const [newMsgVideoUrl, setNewMsgVideoUrl] = useState("");
    const [videoModalOpen, setVideoModalOpen] = useState(false);
    const [tempYoutubeUrl, setTempYoutubeUrl] = useState("");
    
    const [isInviteOpen, setInviteOpen] = useState(false);
    const [isMembersOpen, setMembersOpen] = useState(false);

    const photoInputRef = useRef<HTMLInputElement>(null);

    const messageListenersRef = useRef<Record<string, () => void>>({});

    useEffect(() => {
        const savedUserId = localStorage.getItem('lettrix-id');
        const savedNickname = localStorage.getItem('lettrix-nickname');
        const savedEmail = localStorage.getItem('lettrix-email');
        if (!savedUserId || !savedNickname) {
            router.push('/');
            return;
        }
        setCurrentUser({ id: savedUserId, nickname: savedNickname, email: savedEmail || '' });
    }, [router]);

    useEffect(() => {
        if (!currentUser) return;

        const groupsRef = ref(database, 'groups');
        const userGroupsRef = ref(database, `user_groups/${currentUser.id}`);

        const listener = onValue(groupsRef, async () => {
            const result = await getGroupsForUserAction(currentUser.id);
            if (result.success && result.groups) {
                const sortedGroups = result.groups.sort((a,b) => (b.lastMessage?.timestamp || 0) - (a.lastMessage?.timestamp || 0));
                setMyGroups(sortedGroups);
            }
        });
        
        return () => off(groupsRef, 'value', listener);

    }, [currentUser]);

    useEffect(() => {
        Object.values(messageListenersRef.current).forEach(offFunc => offFunc());
        messageListenersRef.current = {};

        const fetchGroupDetails = async () => {
            if (!activeGroupId) return;
            const result = await getGroupDetailsAction(activeGroupId);
            if (result.success && result.group) {
                setActiveGroupDetails(result.group);
            } else {
                setActiveGroupId(null);
            }
        };
        fetchGroupDetails();

        const groupDetailsRef = ref(database, `groups/${activeGroupId}`);
        const groupListener = onValue(groupDetailsRef, (snapshot) => {
             if (snapshot.exists()) {
                setActiveGroupDetails(snapshot.val());
            }
        });


        if (activeGroupId && currentUser) {
            markGroupChatAsReadAction(activeGroupId, currentUser.id);

            const messagesRef = ref(database, `group_messages/${activeGroupId}`);
            const listener = onValue(messagesRef, (snapshot) => {
                const messagesData = snapshot.val() || {};
                const loadedMessages: GroupMessage[] = Object.entries(messagesData).map(([id, msg]: [string, any]) => ({ id, ...msg }));
                loadedMessages.sort((a, b) => a.timestamp - b.timestamp);
                setActiveGroupMessages(loadedMessages);
            });
            messageListenersRef.current[activeGroupId] = () => off(messagesRef, 'value', listener);
        } else {
            setActiveGroupMessages([]);
            setActiveGroupDetails(null);
        }

        return () => {
            Object.values(messageListenersRef.current).forEach(offFunc => offFunc());
            off(groupDetailsRef, 'value', groupListener);
        };
    }, [activeGroupId, currentUser]);

    const handleSelectGroup = (groupId: string) => {
        setActiveGroupId(groupId);
    };

    const handleSendMessage = async () => {
        if ((!newMessage.trim() && !newMsgPhoto && !newMsgVideoUrl) || !activeGroupId || !currentUser) return;
        
        const content: { text?: string; imageUrl?: string; videoUrl?: string; } = { text: newMessage.trim() };
        if (newMsgPhoto) content.imageUrl = newMsgPhoto;
        if (newMsgVideoUrl) content.videoUrl = newMsgVideoUrl;

        await sendGroupMessageAction(activeGroupId, currentUser.id, currentUser.nickname, content);
        
        setNewMessage("");
        setNewMsgPhoto(null);
        setNewMsgVideoUrl("");
        setTempYoutubeUrl("");
        if (photoInputRef.current) photoInputRef.current.value = "";
    };

    const getGroupIcon = (group: Group) => {
        const hash = group.id.split('').reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0);
        const colorIndex = Math.abs(hash) % 5; // 5 vibrant colors
        const colors = ['bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500'];
        return (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colors[colorIndex]}`}>
                <span className="text-white font-bold text-lg">{group.name.charAt(0).toUpperCase()}</span>
            </div>
        );
    }
    
    const handleDeleteGroup = async (groupId: string) => {
        if (!currentUser) return;
        const result = await deleteGroupAction(groupId, currentUser.id);

        if (result.success) {
            toast({ title: 'Gruppo Eliminato', description: 'Il gruppo è stato rimosso con successo.' });
            setActiveGroupId(null); // Deselect the group
        } else {
            toast({ title: 'Errore', description: result.error, variant: 'destructive' });
        }
    };

    return (
        <div className="min-h-screen game-body">
            <header className="bg-transparent fixed top-0 left-0 right-0 z-50 w-full">
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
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

            <main id="groupsPage" className="pt-20 pb-6 min-h-screen">
                <div className="max-w-7xl mx-auto px-4 flex" style={{ height: 'calc(100vh - 80px)' }}>
                    <GroupList 
                        groups={myGroups}
                        activeGroupId={activeGroupId}
                        currentUser={currentUser}
                        onSelectGroup={handleSelectGroup}
                        getGroupIcon={getGroupIcon}
                    />
                    
                    {activeGroupId && activeGroupDetails ? (
                        <GroupChatArea
                            key={activeGroupId}
                            group={activeGroupDetails}
                            messages={activeGroupMessages}
                            currentUser={currentUser!}
                            newMessage={newMessage}
                            onNewMessageChange={setNewMessage}
                            onSendMessage={handleSendMessage}
                            onDeleteGroup={handleDeleteGroup}
                            onInviteMembers={() => setInviteOpen(true)}
                            onViewMembers={() => setMembersOpen(true)}
                            newMsgPhoto={newMsgPhoto}
                            setNewMsgPhoto={setNewMsgPhoto}
                            newMsgVideoUrl={newMsgVideoUrl}
                            setNewMsgVideoUrl={setNewMsgVideoUrl}
                            tempYoutubeUrl={tempYoutubeUrl}
                            setTempYoutubeUrl={setTempYoutubeUrl}
                            videoModalOpen={videoModalOpen}
                            setVideoModalOpen={setVideoModalOpen}
                            photoInputRef={photoInputRef}
                        />
                    ) : (
                        <div className="w-2/3 bg-card/90 backdrop-blur-lg rounded-r-lg shadow-lg flex flex-col items-center justify-center text-center p-8">
                            <Users className="w-16 h-16 text-primary mb-4" />
                            <h2 className="text-2xl font-bold text-primary font-headline">Benvenuto nei Gruppi</h2>
                            <p className="text-muted-foreground mt-2">Seleziona un gruppo a sinistra, creane uno nuovo o cercane uno per iniziare a chattare.</p>
                        </div>
                    )}
                </div>
            </main>
            {activeGroupDetails && currentUser && (
              <>
                <InviteMembersDialog 
                    open={isInviteOpen}
                    onOpenChange={setInviteOpen}
                    group={activeGroupDetails}
                    currentUser={currentUser}
                />
                <GroupMembersDialog
                    open={isMembersOpen}
                    onOpenChange={setMembersOpen}
                    group={activeGroupDetails}
                    currentUser={currentUser}
                />
              </>
            )}
        </div>
    );
}

// Sub-components

const GroupList = ({ groups, activeGroupId, onSelectGroup, getGroupIcon, currentUser }: any) => {
    const [isCreateOpen, setCreateOpen] = useState(false);
    const [isSearchOpen, setSearchOpen] = useState(false);

    return (
        <div className="w-1/3 bg-card/90 backdrop-blur-lg rounded-l-lg shadow-lg flex flex-col border-r border-border">
            <div className="p-4 border-b">
                <h2 className="text-xl font-bold text-primary font-headline">Gruppi</h2>
                <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button onClick={() => setCreateOpen(true)}><PlusCircle className="mr-2 h-4 w-4"/>Crea</Button>
                    <Button onClick={() => setSearchOpen(true)} variant="outline"><Search className="mr-2 h-4 w-4"/>Cerca</Button>
                </div>
            </div>
            <div className="overflow-y-auto flex-1">
                {groups.map((group: Group) => {
                    return (
                        <div 
                            key={group.id} 
                            className={cn(
                                "p-4 border-b hover:bg-accent cursor-pointer group relative",
                                activeGroupId === group.id && "bg-accent/80"
                            )}
                            onClick={() => onSelectGroup(group.id)}
                        >
                            <div className="flex items-center space-x-3">
                                {getGroupIcon(group)}
                                <div className="flex-1 overflow-hidden">
                                    <h3 className="font-semibold truncate">{group.name}</h3>
                                    <p className="text-muted-foreground text-sm truncate">{group.lastMessage?.text || 'Nessun messaggio recente'}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {group.unread && <div className="w-3 h-3 bg-red-500 rounded-full notification-badge"></div>}
                                  {group.isPrivate ? <Lock className="h-4 w-4 text-muted-foreground"/> : <Users className="h-4 w-4 text-muted-foreground"/>}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            <CreateGroupDialog open={isCreateOpen} onOpenChange={setCreateOpen} currentUser={currentUser} />
            <SearchGroupDialog open={isSearchOpen} onOpenChange={setSearchOpen} />
        </div>
    );
};

const GroupChatArea = ({ group, messages, currentUser, newMessage, onNewMessageChange, onSendMessage, onDeleteGroup, onInviteMembers, onViewMembers, newMsgPhoto, setNewMsgPhoto, newMsgVideoUrl, setNewMsgVideoUrl, tempYoutubeUrl, setTempYoutubeUrl, videoModalOpen, setVideoModalOpen, photoInputRef }: any) => {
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
            if (urlObj.hostname === 'youtu.be') videoId = urlObj.pathname.slice(1);
            else if (urlObj.hostname.includes('youtube.com')) videoId = urlObj.searchParams.get('v') || '';
        } catch (e) { return null; }
        return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
    };

    const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });

    const onPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const base64 = await fileToBase64(e.target.files[0]);
            setNewMsgPhoto(base64);
            setNewMsgVideoUrl("");
        }
    };
    
    const handleAddVideo = () => {
        if (tempYoutubeUrl) {
            setNewMsgVideoUrl(tempYoutubeUrl);
            setNewMsgPhoto(null);
        }
        setVideoModalOpen(false);
    };
    
    const participantCount = group.members ? Object.keys(group.members).length : 0;
    const isCreator = currentUser.id === group.createdBy;

    return (
        <div className="w-2/3 bg-card/90 backdrop-blur-lg rounded-r-lg shadow-lg flex flex-col">
            <div id="chatHeader" className="p-4 border-b bg-background/80 flex justify-between items-center">
                <div>
                    <h3 className="font-semibold text-lg">{group.name}</h3>
                    <p className="text-sm text-muted-foreground">{participantCount} membr{participantCount === 1 ? 'o' : 'i'}</p>
                </div>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon"><Settings/></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onSelect={onInviteMembers} disabled={!isCreator}>
                            <UserPlus className="mr-2 h-4 w-4" /> Invita Membri
                        </DropdownMenuItem>
                         <DropdownMenuItem onSelect={onViewMembers}>
                            <Users className="mr-2 h-4 w-4" /> Visualizza Membri
                        </DropdownMenuItem>
                        {isCreator && (
                            <>
                                <DropdownMenuSeparator />
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" /> Rimuovi Gruppo
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Questa azione eliminerà definitivamente il gruppo per tutti i membri.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Annulla</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => onDeleteGroup(group.id)} className="bg-destructive hover:bg-destructive/90">
                                                Elimina
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <div id="chatMessages" ref={scrollAreaRef} className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg: GroupMessage) => {
                    const isYou = msg.senderId === currentUser.id;
                    const embedUrl = msg.videoUrl ? getYouTubeEmbedUrl(msg.videoUrl) : null;
                    return (
                        <div key={msg.id} className={cn("flex gap-2.5", isYou ? "justify-end" : "justify-start")}>
                             {!isYou && <div className="w-8 h-8 bg-muted rounded-full flex-shrink-0"></div>}
                            <div className="flex flex-col gap-1">
                                <div className={cn("flex items-center space-x-2 rtl:space-x-reverse", isYou ? "justify-end" : "justify-start")}>
                                     {!isYou && <span className="text-sm font-semibold text-foreground">{msg.senderName}</span>}
                                     <span className="text-xs font-normal text-muted-foreground">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                </div>
                                <div className={cn(
                                    "rounded-lg p-3 max-w-xs md:max-w-md",
                                    isYou ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-accent rounded-tl-none"
                                )}>
                                    {msg.text && <p className="text-base font-normal">{msg.text}</p>}
                                    {msg.imageUrl && <Image src={msg.imageUrl} alt="Immagine inviata" width={300} height={200} className="rounded-md mt-2 max-w-full h-auto" />}
                                    {embedUrl && (
                                        <div className="aspect-video mt-2">
                                            <iframe src={embedUrl} title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full rounded-lg"></iframe>
                                        </div>
                                    )}
                                </div>
                           </div>
                        </div>
                    );
                })}
            </div>
            
            {(newMsgPhoto || newMsgVideoUrl) && (
                <div className="p-2 border-t">
                     <div className="relative w-32 bg-accent p-2 rounded">
                        {newMsgPhoto && <Image src={newMsgPhoto} alt="Anteprima" width={100} height={100} className="rounded-md object-cover" />}
                        {newMsgVideoUrl && <p className="text-xs text-blue-400 truncate">{newMsgVideoUrl}</p>}
                        <button onClick={() => { setNewMsgPhoto(null); setNewMsgVideoUrl(''); }} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 leading-none">&times;</button>
                    </div>
                </div>
            )}

            <div className="p-4 border-t">
                <div className="flex items-center space-x-2">
                     <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
                        <DialogTrigger asChild><Button variant="ghost" size="icon"><Video className="text-primary"/></Button></DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Aggiungi video da YouTube</DialogTitle>
                            </DialogHeader>
                            <Input type="url" placeholder="https://www.youtube.com/watch?v=..." value={tempYoutubeUrl} onChange={(e) => setTempYoutubeUrl(e.target.value)} />
                            <Button onClick={handleAddVideo} className="w-full">Aggiungi</Button>
                        </DialogContent>
                    </Dialog>
                    <Button variant="ghost" size="icon" onClick={() => photoInputRef.current?.click()}><PhotoIcon className="text-primary"/></Button>
                    <input type="file" ref={photoInputRef} onChange={onPhotoSelect} accept="image/*" className="hidden" />
                    <Input type="text" id="messageInput" placeholder="Messaggio di gruppo..." className="flex-1 px-4 py-2 bg-input rounded-full" value={newMessage} onChange={(e) => onNewMessageChange(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && onSendMessage()} />
                    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild><Button variant="ghost" size="icon"><Smile className="text-primary"/></Button></PopoverTrigger>
                        <PopoverContent className="w-80"><div className="max-h-48 overflow-y-auto"><div className="grid grid-cols-8 gap-2">{emojis.map((emoji, index) => (<button key={index} onClick={() => handleAddEmoji(emoji)} className="text-2xl hover:bg-accent p-1 rounded transition-colors">{emoji}</button>))}</div></div></PopoverContent>
                    </Popover>
                    <Button id="sendMessageBtn" onClick={onSendMessage}><Send className="w-5 h-5"/></Button>
                </div>
            </div>
        </div>
    );
};

const CreateGroupDialog = ({ open, onOpenChange, currentUser }: any) => {
    const { toast } = useToast();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isPrivate, setIsPrivate] = useState(false);

    const handleCreate = async () => {
        if (!name.trim()) {
            toast({ title: 'Nome richiesto', description: 'Dai un nome al tuo gruppo.', variant: 'destructive'});
            return;
        }
        if (!currentUser) return;

        const result = await createGroupAction({
            name, description, isPrivate, createdBy: currentUser.id
        });

        if (result.success) {
            toast({ title: 'Gruppo Creato!', description: `Il gruppo "${name}" è stato creato con successo.`});
            onOpenChange(false);
            setName(''); setDescription(''); setIsPrivate(false);
        } else {
            toast({ title: 'Errore', description: result.error, variant: 'destructive'});
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Crea un Nuovo Gruppo</DialogTitle>
                    <DialogDescription>
                        Dai vita a una nuova community. Scegli un nome, aggiungi una descrizione e decidi la privacy.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right text-foreground">Nome</Label>
                        <Input id="name" value={name} onChange={e => setName(e.target.value)} className="col-span-3 text-foreground" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="description" className="text-right text-foreground">Descrizione</Label>
                        <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} className="col-span-3 text-foreground" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="privacy" className="text-right text-foreground">Privacy</Label>
                        <Select onValueChange={(v) => setIsPrivate(v === 'private')} defaultValue={isPrivate ? 'private' : 'public'}>
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Seleziona privacy..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="public">Pubblico (chiunque può unirsi)</SelectItem>
                                <SelectItem value="private">Privato (solo su invito)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleCreate}>Crea Gruppo</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const SearchGroupDialog = ({ open, onOpenChange }: any) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<Group[]>([]);

    useEffect(() => {
        if (!open) {
            setSearchTerm('');
            setResults([]);
            return;
        }

        const handler = setTimeout(async () => {
            if (searchTerm.trim().length > 1) {
                const res = await searchGroupsAction(searchTerm);
                if (res.success && res.groups) {
                    setResults(res.groups);
                }
            } else {
                setResults([]);
            }
        }, 300);

        return () => clearTimeout(handler);
    }, [searchTerm, open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cerca un Gruppo</DialogTitle>
                    <DialogDescription>
                        Trova nuove community a cui unirti.
                    </DialogDescription>
                </DialogHeader>
                <Input 
                    placeholder="Scrivi il nome di un gruppo..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="my-4 text-foreground"
                />
                <div className="max-h-[300px] overflow-y-auto space-y-2">
                    {results.map(group => (
                        <div key={group.id} className="flex justify-between items-center p-2 rounded-md hover:bg-accent">
                            <div>
                                <p className="font-semibold">{group.name}</p>
                                <p className="text-sm text-muted-foreground">{group.description}</p>
                            </div>
                            <Button size="sm" disabled={group.isPrivate}>Unisciti</Button>
                        </div>
                    ))}
                    {searchTerm.length > 1 && results.length === 0 && (
                        <p className="text-center text-muted-foreground p-4">Nessun gruppo trovato.</p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};


const InviteMembersDialog = ({ open, onOpenChange, group, currentUser }: { open: boolean, onOpenChange: (open: boolean) => void, group: Group, currentUser: UserProfile }) => {
    const { toast } = useToast();
    const [friends, setFriends] = useState<UserProfile[]>([]);
    const [invited, setInvited] = useState<string[]>([]);

    useEffect(() => {
        if (open) {
            const fetchFriends = async () => {
                const res = await getFriendsAction(currentUser.id);
                if (res.success && res.friends) {
                    // Filter out friends who are already members
                    const nonMemberFriends = res.friends.filter(friend => !group.members[friend.id]);
                    setFriends(nonMemberFriends);
                }
            };
            fetchFriends();
            setInvited([]);
        }
    }, [open, currentUser.id, group.members]);

    const handleInvite = async (recipientId: string) => {
        const res = await sendGroupInvitationAction(currentUser.id, recipientId, group.id, group.name);
        if (res.success) {
            setInvited(prev => [...prev, recipientId]);
            toast({ title: 'Invito Inviato!', description: `Un invito è stato inviato all'utente.` });
        } else {
            toast({ title: 'Errore', description: res.error, variant: 'destructive' });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Invita Amici in "{group.name}"</DialogTitle>
                    <DialogDescription>
                        Seleziona gli amici che vuoi invitare a unirsi al gruppo.
                    </DialogDescription>
                </DialogHeader>
                <div className="max-h-[300px] overflow-y-auto space-y-2 py-4">
                    {friends.map(friend => (
                        <div key={friend.id} className="flex justify-between items-center p-2 rounded-md hover:bg-accent">
                            <div>
                                <p className="font-semibold text-foreground">{friend.nickname}</p>
                                <p className="text-sm text-muted-foreground">{friend.email}</p>
                            </div>
                            <Button size="sm" onClick={() => handleInvite(friend.id)} disabled={invited.includes(friend.id)}>
                                {invited.includes(friend.id) ? 'Invitato' : 'Invita'}
                            </Button>
                        </div>
                    ))}
                    {friends.length === 0 && (
                        <p className="text-center text-muted-foreground p-4">Tutti i tuoi amici sono già nel gruppo o non hai amici da invitare.</p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

const GroupMembersDialog = ({ open, onOpenChange, group, currentUser }: { open: boolean, onOpenChange: (open: boolean) => void, group: Group, currentUser: UserProfile }) => {
    const { toast } = useToast();
    const [members, setMembers] = useState<UserProfile[]>([]);
    const isCreator = currentUser.id === group.createdBy;

    useEffect(() => {
        if (open) {
            const fetchMembers = async () => {
                const usersResult = await getUsersAction();
                if (usersResult.success && usersResult.users) {
                    const memberIds = Object.keys(group.members);
                    const memberProfiles = memberIds.map(id => ({ id, ...usersResult.users[id] })).filter(u => u.nickname);
                    setMembers(memberProfiles);
                }
            };
            fetchMembers();
        }
    }, [open, group.members]);
    
    const handleRemoveMember = async (memberId: string) => {
        const res = await removeMemberFromGroupAction(group.id, memberId, currentUser.id);
        if (res.success) {
            setMembers(prev => prev.filter(m => m.id !== memberId));
            toast({ title: 'Membro Rimosso', description: `L'utente è stato rimosso dal gruppo.` });
        } else {
            toast({ title: 'Errore', description: res.error, variant: 'destructive' });
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Membri di "{group.name}"</DialogTitle>
                </DialogHeader>
                <div className="max-h-[400px] overflow-y-auto space-y-2 py-4">
                    {members.map(member => (
                        <div key={member.id} className="flex justify-between items-center p-2 rounded-md hover:bg-accent">
                            <p className="font-semibold text-foreground">{member.nickname} {member.id === group.createdBy && <span className="text-xs text-primary">(Creatore)</span>}</p>
                            {isCreator && member.id !== currentUser.id && (
                                <Button variant="destructive" size="sm" onClick={() => handleRemoveMember(member.id)}>
                                    <UserX className="mr-2 h-4 w-4" /> Rimuovi
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    )
}
    

    

    
