"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Button, buttonVariants } from '@/components/ui/button';
import { Camera, Edit, Smile, Image as PhotoIconLucide, Video as VideoIconLucide, Globe, Users, Lock, ChevronDown, Repeat, MessageCircle as MessageCircleIcon, Heart, Music, BookOpen, Briefcase, GraduationCap, Trash2, MoreHorizontal, Home, Shield, Upload, Coins, Send, Check, Film, Plus, PlayIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import CommentSection from "@/components/features/CommentSection";
import { Label } from '@/components/ui/label';
import { getLevelData, LevelInfo } from '@/lib/levels';
import { GamePlayer } from "@/lib/game-data";
import PlayerStatsDialog from "@/components/game/PlayerStatsDialog";
import { Switch } from '@/components/ui/switch';
import { deleteUserAccountAction, updateUserBioAction, updateUserPhotosAction } from '@/app/actions';
import { database } from '@/lib/firebase';
import { ref, onValue, off, get } from 'firebase/database';
import type { MediaItem, PrivacySetting } from '@/lib/social';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

export default function ProfilePage() {
    const router = useRouter();
    const { toast } = useToast();

    // Basic profile data
    const [profileData, setProfileData] = useState<any>({ initial: 'U' });
    const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
    
    // Editable profile fields
    const [nickname, setNickname] = useState('');
    const [bio, setBio] = useState('Aggiungi la tua biografia');
    const [interests, setInterests] = useState('');
    const [passions, setPassions] = useState('');
    const [profession, setProfession] = useState('');
    const [education, setEducation] = useState('');
    const [books, setBooks] = useState('');
    const [movies, setMovies] = useState('');
    const [musicUrls, setMusicUrls] = useState<string[]>([]);
    const [tempMusicUrl, setTempMusicUrl] = useState('');
    
    const [age, setAge] = useState('');
    const [gender, setGender] = useState('');
    const [relationship, setRelationship] = useState('');
    const [city, setCity] = useState('');


    const [coverPhoto, setCoverPhoto] = useState<string | null>(null);
    const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
    const [coverPosition, setCoverPosition] = useState(50);

    const [editingCover, setEditingCover] = useState(false);
    const [editProfileOpen, setEditProfileOpen] = useState(false);
    const [statsDialogOpen, setStatsDialogOpen] = useState(false);
    const [tempCover, setTempCover] = useState<string | null>(null);
    
    const coverInputRef = useRef<HTMLInputElement>(null);
    const profileInputRef = useRef<HTMLInputElement>(null);
    
    const [privacySettings, setPrivacySettings] = useState<any>({});
    
    const [userPhotos, setUserPhotos] = useState<MediaItem[]>([]);
    const [userVideos, setUserVideos] = useState<MediaItem[]>([]);
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
    const [uploadType, setUploadType] = useState<'photo' | 'video'>('photo');

    const [deleteConfirmation, setDeleteConfirmation] = useState('');

    useEffect(() => {
        const userId = localStorage.getItem('lettrix-id');
        if (!userId) {
            router.push('/');
            return;
        }

        const userRef = ref(database, `users/${userId}`);
        const listener = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                setProfileData({ ...data, id: userId, initial: data.nickname.charAt(0).toUpperCase() });
                setLevelInfo(getLevelData(data.level || 1, data.gender || 'uomo'));
                
                setNickname(data.nickname || '');
                setBio(data.bio || 'Aggiungi la tua biografia');
                setInterests(data.interests || '');
                setPassions(data.passions || '');
                setProfession(data.profession || '');
                setEducation(data.education || '');
                setBooks(data.books || '');
                setMovies(data.movies || '');
                setMusicUrls(data.musicUrls || []);
                setCoverPhoto(data.coverPhoto || null);
                setProfilePhoto(data.profilePhoto || null);
                setCoverPosition(data.coverPosition || 50);
                setPrivacySettings(data.privacySettings || { profilePublic: true, postsVisibleTo: 'tutti', mediaVisibleTo: 'tutti' });
                
                setAge(data.age || '');
                setGender(data.gender || '');
                setRelationship(data.relationship || '');
                setCity(data.city || '');

                const media = data.media || {};
                const mediaArray: MediaItem[] = Object.values(media);
                setUserPhotos(mediaArray.filter((m: any) => m.type === 'image'));
                setUserVideos(mediaArray.filter((m: any) => m.type === 'video'));
            }
        });

        return () => {
            off(userRef, 'value', listener);
        };
    }, [router]);
    
     const handlePrivacyChange = async (key: string, value: any) => {
        if (!profileData.id) return;
        const newSettings = { ...privacySettings, [key]: value };
        setPrivacySettings(newSettings);
        await updateUserBioAction(profileData.id, { privacySettings: newSettings });
        toast({ title: "Privacy aggiornata!", description: "Le tue nuove impostazioni di privacy sono state salvate." });
    };

    const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
    
    const handleProfileImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && profileData.id) {
            const base64String = await fileToBase64(e.target.files[0]);
            setProfilePhoto(base64String);
            localStorage.setItem('lettrix-profilePhoto', base64String);
            await updateUserBioAction(profileData.id, { profilePhoto: base64String });
        }
    };

    const handleCoverImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const base64String = await fileToBase64(e.target.files[0]);
            setTempCover(base64String);
            setEditingCover(true);
        }
    };

    const handleSaveCover = async () => {
        if (tempCover && profileData.id) {
            setCoverPhoto(tempCover);
            localStorage.setItem('lettrix-coverPhoto', tempCover);
            localStorage.setItem('lettrix-coverPosition', coverPosition.toString());
            await updateUserBioAction(profileData.id, { coverPhoto: tempCover, coverPosition });
        }
        setEditingCover(false);
        setTempCover(null);
    };

    const handleEditCoverClick = () => {
        setTempCover(coverPhoto);
        setEditingCover(true);
    };

    const handleSaveProfile = async () => {
        if (!profileData.id) return;
        const dataToUpdate = { nickname, bio, interests, passions, profession, education, books, movies, musicUrls, age, gender, relationship, city };
        await updateUserBioAction(profileData.id, dataToUpdate);
        localStorage.setItem('lettrix-nickname', nickname);
        setEditProfileOpen(false);
        toast({ title: 'Profilo Aggiornato!', description: 'Le tue informazioni sono state salvate.' });
    };
    
    const handleDeleteMedia = async (mediaId: string) => {
        if (!profileData.id) return;
        
        let existingMedia = (await get(ref(database, `users/${profileData.id}/media`))).val() || {};
        delete existingMedia[mediaId];

        await updateUserBioAction(profileData.id, { media: existingMedia });
        toast({ title: 'Elemento rimosso', variant: 'destructive'});
    };
    
    const handleAddMusicUrl = () => {
        if (tempMusicUrl && getYouTubeEmbedUrl(tempMusicUrl)) {
            setMusicUrls(prev => [...prev, tempMusicUrl]);
            setTempMusicUrl('');
        } else {
            toast({ title: 'URL non valido', variant: 'destructive' });
        }
    };

    const handleRemoveMusicUrl = (indexToRemove: number) => {
        setMusicUrls(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleFileSelect = async (files: FileList | null, type: 'photo' | 'video') => {
        if (!files || !profileData.id) return;
        
        let existingMedia = (await get(ref(database, `users/${profileData.id}/media`))).val() || {};

        for (const file of Array.from(files)) {
            const dataUrl = await fileToBase64(file);
            const mediaId = `${Date.now()}-${file.name.replace(/[.#$[\]]/g, '')}`;
            existingMedia[mediaId] = {
                id: mediaId,
                type: type === 'photo' ? 'image' : 'video',
                url: dataUrl,
                isYouTube: false,
                timestamp: Date.now(),
            };
        }
        await updateUserBioAction(profileData.id, { media: existingMedia });
        setUploadDialogOpen(false);
        toast({ title: 'Caricamento completato!' });
    };

    const handleAddYoutubeVideo = async () => {
        if (!tempYoutubeUrl || !getYouTubeEmbedUrl(tempYoutubeUrl) || !profileData.id) {
            toast({ title: 'URL non valido', variant: 'destructive' });
            return;
        }

        let existingMedia = (await get(ref(database, `users/${profileData.id}/media`))).val() || {};
        const mediaId = `${Date.now()}-youtube`;
        existingMedia[mediaId] = {
            id: mediaId,
            type: 'video',
            url: tempYoutubeUrl,
            isYouTube: true,
            timestamp: Date.now()
        };
        
        await updateUserBioAction(profileData.id, { media: existingMedia });
        setTempYoutubeUrl('');
        setUploadDialogOpen(false);
        toast({ title: 'Video aggiunto!' });
    };

    const handleDeleteAccount = async () => {
        if (profileData.id && deleteConfirmation === 'ELIMINA') {
            const result = await deleteUserAccountAction(profileData.id);
            if (result.success) {
                toast({ title: "Account Eliminato", description: "Il tuo account è stato eliminato con successo." });
                Object.keys(localStorage).forEach(key => {
                    if (key.startsWith('lettrix-')) localStorage.removeItem(key);
                });
                router.push('/');
            } else {
                toast({ title: "Errore", description: result.error, variant: "destructive" });
            }
        }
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
                <div className="flex items-center gap-6">
                    <Dialog>
                        <DialogTrigger asChild>
                            <div className="flex flex-col items-center text-primary/80 hover:text-primary transition-colors cursor-pointer transform hover:scale-110">
                                <Shield className="h-6 w-6"/>
                                <span className="text-xs mt-1">Privacy</span>
                            </div>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Impostazioni Privacy</DialogTitle>
                                <DialogDescription>
                                    Controlla chi può vedere le tue informazioni e i tuoi contenuti.
                                </DialogDescription>
                            </DialogHeader>
                             <div className="space-y-6 py-4">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="profilePublic" className="flex flex-col space-y-1">
                                      <span>Profilo Pubblico</span>
                                      <span className="font-normal leading-snug text-muted-foreground">
                                        Se disattivo, il tuo profilo non sarà visibile nella ricerca.
                                      </span>
                                    </Label>
                                    <Switch
                                      id="profilePublic"
                                      checked={privacySettings.profilePublic}
                                      onCheckedChange={(checked) => handlePrivacyChange('profilePublic', checked)}
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                     <Label htmlFor="postsVisibleTo" className="flex flex-col space-y-1">
                                      <span>Visibilità Post</span>
                                      <span className="font-normal leading-snug text-muted-foreground">
                                        Chi può vedere i tuoi post?
                                      </span>
                                    </Label>
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" className="w-[120px]">
                                                {privacySettings.postsVisibleTo} <ChevronDown className="ml-2 h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('postsVisibleTo', 'tutti')}>Tutti</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('postsVisibleTo', 'amici')}>Amici</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('postsVisibleTo', 'solo io')}>Solo io</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="mediaVisibleTo" className="flex flex-col space-y-1">
                                      <span>Album (Foto/Video)</span>
                                      <span className="font-normal leading-snug text-muted-foreground">
                                        Chi può vedere i tuoi media?
                                      </span>
                                    </Label>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" className="w-[120px]">
                                                {privacySettings.mediaVisibleTo} <ChevronDown className="ml-2 h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('mediaVisibleTo', 'tutti')}>Tutti</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('mediaVisibleTo', 'amici')}>Amici</DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => handlePrivacyChange('mediaVisibleTo', 'solo io')}>Solo io</DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                            <DialogFooter className="pt-4 mt-4 flex flex-col sm:flex-row sm:justify-between gap-2">
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" className="w-full sm:w-auto">
                                            <Trash2 className="mr-2 h-4 w-4"/>
                                            Elimina Profilo
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Sei assolutamente sicuro?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Questa azione è irreversibile. Tutti i tuoi dati, inclusi amici, chat, gruppi e progressi verranno eliminati per sempre. Per confermare, digita "ELIMINA" nel campo sottostante.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <div className="py-4">
                                            <Input
                                                type="text"
                                                placeholder='Scrivi "ELIMINA" per confermare'
                                                value={deleteConfirmation}
                                                onChange={(e) => setDeleteConfirmation(e.target.value)}
                                                className="mt-4"
                                            />
                                        </div>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel onClick={() => setDeleteConfirmation('')}>Annulla</AlertDialogCancel>
                                            <AlertDialogAction 
                                                disabled={deleteConfirmation !== 'ELIMINA'}
                                                onClick={handleDeleteAccount}
                                                className={cn(buttonVariants({ variant: "destructive" }))}
                                            >
                                                Elimina il mio account
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                                 <Button variant="outline" onClick={() => {
                                    handlePrivacyChange('profilePublic', true);
                                    handlePrivacyChange('postsVisibleTo', 'tutti');
                                    handlePrivacyChange('mediaVisibleTo', 'tutti');
                                }}>Condividi Tutto</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
                        <DialogTrigger asChild>
                             <div className="flex flex-col items-center text-primary/80 hover:text-primary transition-colors cursor-pointer transform hover:scale-110">
                                <Edit className="h-6 w-6"/>
                                <span className="text-xs mt-1">Modifica</span>
                            </div>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Modifica il tuo profilo</DialogTitle>
                                <DialogDescription>
                                    Rendi il tuo profilo unico. Queste informazioni saranno visibili agli altri utenti.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-2">
                                <div className="space-y-2">
                                    <Label htmlFor="nickname" className="text-foreground">Nickname</Label>
                                    <Input id="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="age" className="text-foreground">Età</Label>
                                    <Input id="age" type="number" value={age} onChange={(e) => setAge(e.target.value)} min="18" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="city" className="text-foreground">Città</Label>
                                    <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="gender" className="text-foreground">Sesso</Label>
                                    <Select onValueChange={setGender} value={gender}>
                                        <SelectTrigger><SelectValue placeholder="Seleziona Sesso..." /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="uomo">Uomo</SelectItem>
                                            <SelectItem value="donna">Donna</SelectItem>
                                            <SelectItem value="non-specificato">Preferisco non dire</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="relationship" className="text-foreground">Stato Relazione</Label>
                                    <Select onValueChange={setRelationship} value={relationship}>
                                        <SelectTrigger><SelectValue placeholder="Seleziona Stato Relazione..." /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="single">Single</SelectItem>
                                            <SelectItem value="impegnato">Impegnato/a</SelectItem>
                                            <SelectItem value="sposato">Sposato/a</SelectItem>
                                            <SelectItem value="complicato">È complicato</SelectItem>
                                            <SelectItem value="non-specificato">Preferisco non dire</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="bio" className="text-foreground">Biografia</Label>
                                    <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="interests" className="text-foreground">Interessi</Label>
                                    <Input id="interests" value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="Es. Lettura, Cinema, Viaggi" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="passions" className="text-foreground">Passioni</Label>
                                    <Input id="passions" value={passions} onChange={(e) => setPassions(e.target.value)} placeholder="Es. Scrittura, Fotografia"/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="profession" className="text-foreground">Professione</Label>
                                    <Input id="profession" value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="Es. Sviluppatore, Designer"/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="education" className="text-foreground">Titolo di Studio</Label>
                                    <Input id="education" value={education} onChange={(e) => setEducation(e.target.value)} placeholder="Es. Laurea in Informatica"/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="books" className="text-foreground">Libri Letti</Label>
                                    <Textarea id="books" value={books} onChange={(e) => setBooks(e.target.value)} placeholder="Elenca i tuoi libri preferiti"/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="movies" className="text-foreground">Film Preferiti</Label>
                                    <Textarea id="movies" value={movies} onChange={(e) => setMovies(e.target.value)} placeholder="Elenca i tuoi film preferiti"/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="musicUrl" className="text-foreground">Musica (YouTube)</Label>
                                    <div className="flex gap-2">
                                      <Input id="musicUrl" value={tempMusicUrl} onChange={(e) => setTempMusicUrl(e.target.value)} placeholder="Incolla link YouTube"/>
                                      <Button type="button" onClick={handleAddMusicUrl} size="icon"><Plus /></Button>
                                    </div>
                                </div>
                                {musicUrls.length > 0 && (
                                    <div className="space-y-4">
                                        <Label className="text-foreground">La tua playlist</Label>
                                        {musicUrls.map((url, index) => {
                                            const embedUrl = getYouTubeEmbedUrl(url);
                                            if (!embedUrl) return null;
                                            return (
                                                <div key={index} className="space-y-2">
                                                    <div className="aspect-video relative">
                                                        <iframe
                                                            src={embedUrl}
                                                            title={`YouTube video player ${index}`}
                                                            frameBorder="0"
                                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                            allowFullScreen
                                                            className="w-full h-full rounded-lg"
                                                        ></iframe>
                                                    </div>
                                                    <Button variant="destructive" size="sm" onClick={() => handleRemoveMusicUrl(index)}>
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Rimuovi
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                <Button type="button" onClick={handleSaveProfile} className="conceptual-button" size="icon"><Check /></Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <Link href="/home" passHref>
                        <div className="flex flex-col items-center text-primary/80 hover:text-primary transition-colors cursor-pointer transform hover:scale-110">
                            <Home className="h-6 w-6"/>
                            <span className="text-xs mt-1">Home</span>
                        </div>
                    </Link>
                </div>
            </div>
        </header>

        <div id="profilePage" className="pt-16 pb-6 min-h-screen">
            {/* Cover Photo */}
            <div className="relative group">
                <input type="file" ref={coverInputRef} onChange={handleCoverImageChange} accept="image/*" className="hidden" />
                <div className="h-80 bg-gradient-to-r from-primary/70 via-primary/50 to-secondary/70 relative overflow-hidden">
                    {coverPhoto ? (
                        <Image 
                            src={coverPhoto} 
                            alt="Immagine di copertina" 
                            fill
                            className="object-cover"
                            style={{ objectPosition: `50% ${coverPosition}%` }}
                        />
                    ) : (
                        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                    )}
                </div>
                 <div 
                    className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    onClick={() => coverInputRef.current?.click()}
                >
                    <div className="flex flex-col items-center text-white">
                        <Camera className="w-10 h-10" />
                        <span>Cambia Copertina</span>
                    </div>
                </div>
                {coverPhoto && (
                    <Button onClick={handleEditCoverClick} variant="outline" className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Edit className="w-4 h-4 mr-2"/>
                        Modifica
                    </Button>
                )}
                
                {/* Profile Picture */}
                <div className="absolute -bottom-16 left-1/2 transform -translate-x-1/2">
                    <div className="relative group/avatar">
                        <input type="file" ref={profileInputRef} onChange={handleProfileImageChange} accept="image/*" className="hidden" />
                        <div className="w-32 h-32 bg-primary rounded-full border-4 border-background flex items-center justify-center shadow-lg overflow-hidden">
                            {profilePhoto ? (
                                <Image src={profilePhoto} alt="Foto profilo" width={128} height={128} className="object-cover" />
                            ) : (
                                <span className="text-primary-foreground font-bold text-4xl">{profileData.initial}</span>
                            )}
                        </div>
                        <div 
                            className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer"
                            onClick={() => profileInputRef.current?.click()}
                        >
                            <Camera className="w-8 h-8 text-white" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Profile Info */}
            <div className="max-w-4xl mx-auto px-4 pt-20">
                <div className="text-center mb-6">
                    <h1 className="text-3xl font-bold mb-1">{profileData.nickname}</h1>
                    <p className="text-muted-foreground italic mb-4">"{bio}"</p>
                    
                    {levelInfo && (
                        <div className="flex flex-col items-center gap-2 mb-4">
                            <div className="cursor-pointer transition-transform hover:scale-110" onClick={() => setStatsDialogOpen(true)}>
                                <img
                                    src={levelInfo.badgeUrl}
                                    alt={levelInfo.title}
                                    className="w-20 h-20 rounded-full border-4 border-secondary shadow-lg bg-background/50 object-contain"
                                    data-ai-hint={levelInfo.badgeHint}
                                />
                            </div>
                            <span className="font-semibold text-primary">{`${levelInfo.title}`}</span>
                        </div>
                    )}

                    <div className="flex justify-center items-center flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <span>📍 {profileData.city}</span>
                        <span>🎂 {profileData.age} anni</span>
                        <span>💕 {profileData.relationship}</span>
                    </div>
                </div>
                
                 <Tabs defaultValue="photos" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="photos" disabled={privacySettings.mediaVisibleTo !== 'tutti'}>Foto</TabsTrigger>
                        <TabsTrigger value="videos" disabled={privacySettings.mediaVisibleTo !== 'tutti'}>Video</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="photos" className="mt-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-2xl font-headline text-primary">Le mie Foto</h3>
                            <Button onClick={() => { setUploadType('photo'); setUploadDialogOpen(true); }}>
                                <Upload className="mr-2 h-4 w-4" /> Carica Foto
                            </Button>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {userPhotos.map((photo) => (
                                <div key={photo.id} className="relative group aspect-square">
                                    <Image src={photo.url} alt="Foto utente" fill className="object-cover rounded-lg"/>
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild><Button variant="destructive" size="icon"><Trash2 /></Button></AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Rimuovere questa foto?</AlertDialogTitle><AlertDialogDescription>Questa azione è irreversibile.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Annulla</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteMedia(photo.id)} className="bg-destructive hover:bg-destructive/90">Rimuovi</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {userPhotos.length === 0 && <p className="text-muted-foreground text-center mt-8">Nessuna foto nel tuo album.</p>}
                    </TabsContent>

                    <TabsContent value="videos" className="mt-6">
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="text-2xl font-headline text-primary">I miei Video</h3>
                            <Button onClick={() => { setUploadType('video'); setUploadDialogOpen(true); }}>
                                <Upload className="mr-2 h-4 w-4" /> Aggiungi Video
                            </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {userVideos.map((video) => {
                                const embedUrl = video.isYouTube ? getYouTubeEmbedUrl(video.url) : null;
                                return (
                                    <div key={video.id} className="relative group aspect-video">
                                        {embedUrl ? (
                                            <iframe src={embedUrl} title="YouTube video" allowFullScreen className="w-full h-full rounded-lg" />
                                        ) : (
                                            <video src={video.url} controls className="w-full h-full rounded-lg" />
                                        )}
                                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><Button variant="destructive" size="icon"><Trash2 /></Button></AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader><AlertDialogTitle>Rimuovere questo video?</AlertDialogTitle><AlertDialogDescription>Questa azione è irreversibile.</AlertDialogDescription></AlertDialogHeader>
                                                    <AlertDialogFooter><AlertDialogCancel>Annulla</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteMedia(video.id)} className="bg-destructive hover:bg-destructive/90">Rimuovi</AlertDialogAction></AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        {userVideos.length === 0 && <p className="text-muted-foreground text-center mt-8">Nessun video nel tuo album.</p>}
                    </TabsContent>
                </Tabs>


                {/* Extended Profile Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
                    <div className="bg-card/90 backdrop-blur-lg p-4 rounded-lg border border-border">
                        <h3 className="font-headline text-lg text-primary mb-2">Informazioni</h3>
                        {profession && <div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-primary/70"/><span>{profession}</span></div>}
                        {education && <div className="flex items-center gap-2"><GraduationCap className="w-4 h-4 text-primary/70"/><span>{education}</span></div>}
                    </div>
                    <div className="bg-card/90 backdrop-blur-lg p-4 rounded-lg border border-border">
                        <h3 className="font-headline text-lg text-secondary mb-2">Interessi e Passioni</h3>
                        {interests && <p className="text-sm"><b>Interessi:</b> {interests}</p>}
                        {passions && <p className="text-sm"><b>Passioni:</b> {passions}</p>}
                    </div>
                    {books && (
                        <div className="md:col-span-2 bg-card/90 backdrop-blur-lg p-4 rounded-lg border border-border">
                            <h3 className="font-headline text-lg text-primary mb-2 flex items-center gap-2"><BookOpen/>Libri Preferiti</h3>
                            <p className="text-sm whitespace-pre-wrap">{books}</p>
                        </div>
                    )}
                    {movies && (
                        <div className="md:col-span-2 bg-card/90 backdrop-blur-lg p-4 rounded-lg border border-border">
                            <h3 className="font-headline text-lg text-primary mb-2 flex items-center gap-2"><Film/>Film Preferiti</h3>
                            <p className="text-sm whitespace-pre-wrap">{movies}</p>
                        </div>
                    )}
                    {musicUrls.length > 0 && (
                        <div className="md:col-span-2 bg-card/90 backdrop-blur-lg p-4 rounded-lg border border-border">
                            <h3 className="font-headline text-lg text-secondary mb-2 flex items-center gap-2"><Music/>La mia musica</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {musicUrls.map((url, index) => {
                                const embedUrl = getYouTubeEmbedUrl(url);
                                if (!embedUrl) return null;
                                return (
                                <div key={index} className="aspect-video">
                                    <iframe
                                        src={embedUrl}
                                        title={`YouTube video player ${index}`}
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                        className="w-full h-full rounded-lg"
                                    ></iframe>
                                </div>
                                );
                            })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        <Dialog open={editingCover} onOpenChange={setEditingCover}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Modifica immagine di copertina</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        Trascina lo slider per posizionare l'immagine.
                    </p>
                    <div className="w-full h-48 rounded-md overflow-hidden relative bg-muted">
                        {tempCover && (
                            <Image 
                                src={tempCover} 
                                alt="Anteprima copertina"
                                fill
                                className="object-cover"
                                style={{ objectPosition: `50% ${coverPosition}%` }}
                            />
                        )}
                    </div>
                    <div className="flex items-center gap-4">
                        <span>Basso</span>
                        <Slider 
                            defaultValue={[coverPosition]} 
                            max={100} 
                            step={1} 
                            onValueChange={(value) => setCoverPosition(value[0])}
                        />
                        <span>Alto</span>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingCover(false)}>Annulla</Button>
                    <Button onClick={handleSaveCover}>Salva Posizione</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        
        <PlayerStatsDialog
            open={statsDialogOpen}
            onOpenChange={setStatsDialogOpen}
            player={profileData as GamePlayer}
        />
        
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Carica {uploadType === 'photo' ? 'Foto' : 'Video'}</DialogTitle>
                </DialogHeader>
                {uploadType === 'photo' ? (
                    <div className="py-4">
                        <Label htmlFor="photo-upload" className="text-foreground">Seleziona una o più foto da caricare.</Label>
                        <Button onClick={() => document.getElementById('photo-upload-input')?.click()} className="w-full mt-2">Scegli Foto</Button>
                        <input id="photo-upload-input" type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files, 'photo')} />
                    </div>
                ) : (
                    <Tabs defaultValue="upload" className="w-full py-4">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="upload">Carica File</TabsTrigger>
                            <TabsTrigger value="youtube">Da YouTube</TabsTrigger>
                        </TabsList>
                        <TabsContent value="upload" className="pt-4">
                            <Label htmlFor="video-upload" className="text-foreground">Seleziona un file video da caricare.</Label>
                            <Button onClick={() => document.getElementById('video-upload-input')?.click()} className="w-full mt-2">Scegli Video</Button>
                            <input id="video-upload-input" type="file" accept="video/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files, 'video')} />
                        </TabsContent>
                        <TabsContent value="youtube" className="pt-4 space-y-2">
                             <Label htmlFor="youtube-url" className="text-foreground">Incolla un link da YouTube.</Label>
                             <Input id="youtube-url" type="url" placeholder="https://www.youtube.com/watch?v=..." value={tempYoutubeUrl} onChange={e => setTempYoutubeUrl(e.target.value)} />
                             <Button onClick={handleAddYoutubeVideo} className="w-full">Aggiungi Video</Button>
                        </TabsContent>
                    </Tabs>
                )}
            </DialogContent>
        </Dialog>
    </div>
  );
}
