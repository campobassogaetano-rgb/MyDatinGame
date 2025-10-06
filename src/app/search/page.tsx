
"use client";

import React, { useState, useEffect } from 'react';
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { getUsersAction, sendFriendRequestAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Home } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface UserProfile {
    id: string;
    name: string;
    nickname: string;
    email: string;
    gender: string;
    city: string;
    relationship: string;
    [key: string]: any;
}


export default function SearchPage() {
    const { toast } = useToast();
    const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);

    const [searchCriteria, setSearchCriteria] = useState({
        name: '',
        nickname: '',
        email: '',
        gender: 'all',
        city: '',
        relationship: 'all'
    });

    useEffect(() => {
        const currentUserId = localStorage.getItem('lettrix-id');
        const currentUserName = localStorage.getItem('lettrix-nickname');
        if (currentUserId && currentUserName) {
            setCurrentUser({ id: currentUserId, name: currentUserName });
        }

        const fetchUsers = async () => {
            const result = await getUsersAction();
            if (result.success && result.users) {
                const usersArray = Object.keys(result.users).map(key => ({
                    id: key,
                    ...result.users[key]
                })).filter(u => u.name && u.nickname && u.email); // Filtra utenti reali
                setAllUsers(usersArray);
                setFilteredUsers(usersArray.filter(u => u.id !== currentUserId)); // Initially show all users except self
            } else {
                toast({
                    title: "Errore di caricamento",
                    description: "Non è stato possibile caricare gli utenti.",
                    variant: "destructive"
                });
            }
            setIsLoading(false);
        };
        fetchUsers();
    }, [toast]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target;
        setSearchCriteria(prev => ({ ...prev, [id]: value }));
    };

    const handleSelectChange = (id: string) => (value: string) => {
        setSearchCriteria(prev => ({ ...prev, [id]: value }));
    };

    const handleSearch = () => {
        let results = [...allUsers];

        results = results.filter(user => {
            if (user.id === currentUser?.id) return false;
            
            const nameMatch = searchCriteria.name ? user.nickname.toLowerCase().includes(searchCriteria.name.toLowerCase()) : true;
            const nicknameMatch = searchCriteria.nickname && user.nickname ? user.nickname.toLowerCase().includes(searchCriteria.nickname.toLowerCase()) : true;
            const emailMatch = searchCriteria.email ? user.email.toLowerCase().includes(searchCriteria.email.toLowerCase()) : true;
            const cityMatch = searchCriteria.city ? user.city.toLowerCase().includes(searchCriteria.city.toLowerCase()) : true;
            const genderMatch = searchCriteria.gender !== 'all' ? user.gender === searchCriteria.gender : true;
            const relationshipMatch = searchCriteria.relationship !== 'all' ? user.relationship === searchCriteria.relationship : true;

            return nameMatch && nicknameMatch && emailMatch && cityMatch && genderMatch && relationshipMatch;
        });

        setFilteredUsers(results);
    };

    const handleAddFriend = async (recipientId: string) => {
        if (!currentUser) {
            toast({ title: "Errore", description: "Devi essere loggato per inviare richieste.", variant: "destructive" });
            return;
        }
        const result = await sendFriendRequestAction(currentUser.id, currentUser.name, recipientId);
        if (result.success) {
            toast({ title: "Richiesta inviata!", description: "La tua richiesta di amicizia è stata inviata con successo." });
        } else {
            toast({ title: "Errore", description: result.error || "Impossibile inviare la richiesta.", variant: "destructive" });
        }
    };

    const getPlaceholderImage = (user: UserProfile) => {
        if (user?.nickname) {
            const userKebabCase = user.nickname.toLowerCase().replace(/[.#$[\]]/g, '-');
            const placeholder = PlaceHolderImages.find(p => p.id === userKebabCase);
            if (placeholder) return placeholder;
        }

        if (user?.id) {
            // Fallback using a hash of the id
            const imageIndex = user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % PlaceHolderImages.length;
            return PlaceHolderImages[imageIndex];
        }

        return PlaceHolderImages.find(p => p.id === 'user-default');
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

      <div id="searchPage" className="pt-20 pb-6 min-h-screen">
          <div className="max-w-4xl mx-auto px-4">
              <h1 className="text-4xl font-bold font-headline text-primary mb-8 text-center">🔍 Cerca Persone</h1>
              
              <div className="bg-card/90 backdrop-blur-lg rounded-lg shadow-lg p-6 mb-6 border border-border">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input type="text" id="nickname" placeholder="Nickname" value={searchCriteria.nickname} onChange={handleInputChange} className="bg-input border-2 border-border h-12 text-lg focus:border-primary focus:ring-primary/50" />
                      <Input type="email" id="email" placeholder="Email" value={searchCriteria.email} onChange={handleInputChange} className="bg-input border-2 border-border h-12 text-lg focus:border-primary focus:ring-primary/50" />
                      
                      <Select onValueChange={handleSelectChange('gender')} value={searchCriteria.gender}>
                        <SelectTrigger className="h-12 text-lg">
                          <SelectValue placeholder="Tutti i sessi" />
                        </SelectTrigger>
                        <SelectContent>
                           <SelectItem value="all">Tutti i sessi</SelectItem>
                           <SelectItem value="uomo">Uomo</SelectItem>
                           <SelectItem value="donna">Donna</SelectItem>
                           <SelectItem value="non-specificato">Preferisco non dire</SelectItem>
                        </SelectContent>
                      </Select>

                      <Input type="text" id="city" placeholder="Città" value={searchCriteria.city} onChange={handleInputChange} className="bg-input border-2 border-border h-12 text-lg focus:border-primary focus:ring-primary/50" />

                      <Select onValueChange={handleSelectChange('relationship')} value={searchCriteria.relationship}>
                        <SelectTrigger className="h-12 text-lg">
                          <SelectValue placeholder="Tutte le relazioni" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Tutte le relazioni</SelectItem>
                            <SelectItem value="single">Single</SelectItem>
                            <SelectItem value="impegnato">Impegnato/a</SelectItem>
                            <SelectItem value="sposato">Sposato/a</SelectItem>
                            <SelectItem value="complicato">È complicato</SelectItem>
                        </SelectContent>
                      </Select>
                  </div>
                  <Button onClick={handleSearch} className="w-full mt-4 h-12 text-lg conceptual-button">
                      Cerca
                  </Button>
              </div>

              <div id="searchResults" className="space-y-4">
                  {isLoading ? (
                    <p className="text-center text-muted-foreground">Caricamento utenti...</p>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map(user => {
                        const avatar = getPlaceholderImage(user);
                        return (
                            <div key={user.id} className="bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-4 flex items-center justify-between border border-border">
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden">
                                        <Image src={avatar?.imageUrl || ''} alt={user.nickname || 'Avatar utente'} width={48} height={48} className="object-cover" data-ai-hint={avatar?.imageHint} />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-foreground">{user.nickname}</h3>
                                        <p className="text-muted-foreground text-sm">{user.city} • {user.relationship}</p>
                                        <p className="text-muted-foreground/70 text-xs">{user.bio || 'Nessuna bio'}</p>
                                    </div>
                                </div>
                                <Button onClick={() => handleAddFriend(user.id)}>
                                    Aggiungi amico
                                </Button>
                            </div>
                        );
                    })
                  ) : (
                    <div className="text-center bg-card/90 backdrop-blur-lg rounded-lg shadow-md p-6 border border-border">
                        <p className="text-muted-foreground">Nessun utente trovato con questi criteri. Prova a modificare la ricerca.</p>
                    </div>
                  )}
              </div>
          </div>
      </div>
    </div>
  );
}

    
