"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { auth, database } from '@/lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, applyActionCode } from "firebase/auth";
import { ref, get, set, update } from "firebase/database";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';

export default function AuthTestPage() {
  const { toast } = useToast();
  const router = useRouter();

  const [isRegistering, setIsRegistering] = useState(false);

  const [profile, setProfile] = useState({
    nickname: '',
    email: '',
    password: '',
    age: '',
    gender: '',
    city: '',
    relationship: '',
  });

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  
  useEffect(() => {
    // This is a client-side only effect
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(registration => {
          console.log('SW registered: ', registration);
        }).catch(registrationError => {
          console.log('SW registration failed: ', registrationError);
        });
      });
    }
  }, []);

  useEffect(() => {
    const handleVerifyEmail = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const mode = urlParams.get('mode');
      const actionCode = urlParams.get('oobCode');

      if (mode === 'verifyEmail' && actionCode) {
        try {
          await applyActionCode(auth, actionCode);
          toast({
            title: "Email Verificata con Successo!",
            description: "Ora puoi effettuare l'accesso con le tue credenziali.",
            duration: 8000,
          });
          // Pulisce l'URL per evitare che il codice venga riutilizzato
          router.replace('/auth-test');
        } catch (error) {
          toast({
            title: "Errore di Verifica",
            description: "Il link di verifica non è valido o è scaduto. Prova a richiederne uno nuovo.",
            variant: "destructive",
            duration: 8000,
          });
           router.replace('/auth-test');
        }
      }
    };
    if (auth) { // Ensure auth is initialized
        handleVerifyEmail();
    }
  }, [router, toast]);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setProfile(prev => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (id: string) => (value: string) => {
    setProfile(prev => ({ ...prev, [id]: value }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed || !termsAccepted) {
        toast({
            title: "Consenso Richiesto",
            description: "Devi confermare di essere maggiorenne e accettare i termini.",
            variant: "destructive",
        });
        return;
    }

    const requiredFields: (keyof typeof profile)[] = ['nickname', 'email', 'password', 'age', 'city'];
    for (const field of requiredFields) {
        if (!profile[field]) {
            toast({
                title: "Campi obbligatori mancanti!",
                description: `Per favore, compila il campo ${field}.`,
                variant: "destructive",
            });
            return;
        }
    }
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, profile.email, profile.password);
      const user = userCredential.user;

      const actionCodeSettings = {
        url: `${window.location.origin}/auth-test`,
        handleCodeInApp: true
      };

      await sendEmailVerification(user, actionCodeSettings);

      const userDataForDb = {
        nickname: profile.nickname,
        email: profile.email,
        age: profile.age,
        gender: profile.gender || 'non-specificato',
        city: profile.city,
        relationship: profile.relationship || 'non-specificato',
        createdAt: Date.now(),
        coins: 1000,
        level: 1,
        lp: 0,
        lastBonusGranted: new Date(0).toISOString().split('T')[0]
      };

      await set(ref(database, `users/${user.uid}`), userDataForDb);
      
      toast({
        title: "Registrazione quasi completata!",
        description: "Ti abbiamo inviato un'email di verifica. Clicca sul link per completare la registrazione e poter accedere.",
        duration: 8000,
      });

      await auth.signOut();
      
      setIsRegistering(false);


    } catch (error: any) {
        let errorMessage = "Non è stato possibile creare l'account.";
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = 'Questo indirizzo email è già in uso.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'La password deve essere di almeno 6 caratteri.';
        }
        toast({
            title: "Errore di Registrazione",
            description: errorMessage,
            variant: "destructive",
        });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!loginEmail || !loginPassword) {
        toast({ title: "Campi vuoti", description: "Inserisci email e password.", variant: "destructive" });
        return;
    }
    
    try {
        const userCredential = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
        const user = userCredential.user;

        await user.reload();
        
        if (!user.emailVerified) {
            toast({
                title: "Email non verificata",
                description: "Per favore, controlla la tua casella di posta e verifica il tuo indirizzo email prima di accedere. Se non la trovi, controlla la cartella spam.",
                variant: "destructive",
                duration: 8000
            });
            await auth.signOut();
            return;
        }
        
        const userRef = ref(database, `users/${user.uid}`);
        const snapshot = await get(userRef);

        if (snapshot.exists()) {
            const userData = snapshot.val();
            let finalUserdata = { ...userData, id: user.uid };

            if (finalUserdata.coins === undefined || finalUserdata.coins < 0) {
                finalUserdata.coins = 0;
                await update(userRef, { coins: 0 });
            }

            toast({ title: "Accesso Effettuato!", description: `Bentornato, ${finalUserdata.nickname}!` });

            Object.entries(finalUserdata).forEach(([key, value]) => {
                if(typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
                    localStorage.setItem(`lettrix-${key}`, String(value));
                }
            });
            
            router.push('/social');
        } else {
             toast({ title: "Profilo non trovato", description: "Non abbiamo trovato i dati del tuo profilo. Prova a registrarti di nuovo.", variant: "destructive" });
             await auth.signOut();
        }
    } catch(error: any) {
        let errorMessage = "Si è verificato un errore durante il login.";
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            errorMessage = 'Credenziali non valide. Controlla email e password.';
        }
        toast({ title: "Errore di Login", description: errorMessage, variant: "destructive" });
    }
  };

  const isRegisterButtonDisabled = !ageConfirmed || !termsAccepted;


  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 game-body">
       <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/sfondo%2C%20social%2C%20giochi%2C%20amici%2C%20in%20alto%20la%20scritta%20_GiocaConAmici.it_%20(1).jpg?alt=media&token=d464ec30-efcf-4bd0-936e-91c0c6067b5f')",
          filter: 'brightness(0.5)'
        }}
      ></div>
      <div 
        className="relative backdrop-blur-lg p-8 w-full max-w-md rounded-2xl"
      >
        <div className="flex flex-col items-center justify-center mb-6">
            <Image
                src="https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/11zon_cropped.png?alt=media&token=5d8bee00-f0b3-4cd5-bf27-cffb5d7c2000"
                alt="Lettrix Logo"
                width={200}
                height={67}
                className="lettrix-pulse"
                priority
            />
            <p className="text-2xl font-bold text-primary lettrix-pulse mt-2">GiocaConAmici.it</p>
        </div>
        
        {isRegistering ? (
            <form onSubmit={handleRegister} className="space-y-4">
                <Input id="nickname" placeholder="Nickname" value={profile.nickname} onChange={handleChange} required />
                <Input id="email" type="email" placeholder="Email" value={profile.email} onChange={handleChange} required />
                <Input id="password" type="password" placeholder="Password (almeno 6 caratteri)" value={profile.password} onChange={handleChange} required />
                <Input id="age" type="number" placeholder="Età" value={profile.age} onChange={handleChange} min="18" max="120" required />
                
                <Select onValueChange={handleSelectChange('gender')} value={profile.gender}>
                  <SelectTrigger><SelectValue placeholder="Seleziona Sesso..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="uomo">Uomo</SelectItem>
                    <SelectItem value="donna">Donna</SelectItem>
                    <SelectItem value="non-specificato">Preferisco non dire</SelectItem>
                  </SelectContent>
                </Select>

                <Input id="city" placeholder="Città" value={profile.city} onChange={handleChange} required />
                
                <Select onValueChange={handleSelectChange('relationship')} value={profile.relationship}>
                  <SelectTrigger><SelectValue placeholder="Seleziona Stato Relazione..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="impegnato">Impegnato/a</SelectItem>
                    <SelectItem value="sposato">Sposato/a</SelectItem>
                    <SelectItem value="complicato">È complicato</SelectItem>
                    <SelectItem value="non-specificato">Preferisco non dire</SelectItem>
                  </SelectContent>
                </Select>

                <div className="space-y-3 pt-2">
                    <div className="flex items-center space-x-2">
                        <Checkbox id="age-confirm" checked={ageConfirmed} onCheckedChange={(checked) => setAgeConfirmed(checked as boolean)} />
                        <Label htmlFor="age-confirm" className="text-sm text-muted-foreground">Dichiaro di avere almeno 18 anni.</Label>
                    </div>
                    <div className="flex items-start space-x-2">
                        <Checkbox id="terms-accept" checked={termsAccepted} onCheckedChange={(checked) => setTermsAccepted(checked as boolean)} />
                        <Label htmlFor="terms-accept" className="text-sm text-muted-foreground">
                            Accetto i <Link href="/terms" className="underline text-primary">Termini e Condizioni</Link> e la <Link href="/privacy" className="underline text-primary">Privacy Policy</Link>.
                        </Label>
                    </div>
                </div>

                <button type="submit" className="w-full conceptual-button mt-6" disabled={isRegisterButtonDisabled}>
                    Entra in Lettrix
                </button>
                
                <div className="text-center mt-4">
                    <Button type="button" variant="link" onClick={() => setIsRegistering(false)} className="text-primary hover:text-primary/90">
                        Hai già un account? Accedi qui
                    </Button>
                </div>
            </form>
        ) : (
            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                    <Label htmlFor="loginEmail" className="block text-sm font-medium mb-2 text-foreground">Email</Label>
                    <Input type="email" id="loginEmail" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required className="w-full" />
                </div>
                
                <div>
                    <Label htmlFor="loginPassword"  className="block text-sm font-medium mb-2 text-foreground">Password</Label>
                    <Input type="password" id="loginPassword" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required className="w-full" />
                </div>
                
                <button type="submit" className="w-full conceptual-button mt-6">
                    Accedi
                </button>
                
                <div className="text-center mt-4">
                    <Button type="button" variant="link" onClick={() => setIsRegistering(true)} className="text-primary hover:text-primary/90">
                        Non hai un account? Registrati qui
                    </Button>
                </div>
            </form>
        )}
        
        <div className="mt-8 pt-6 border-t border-border/50 text-center">
            <h3 className="text-lg font-semibold text-primary mb-4">Scarica l'App per macOS</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Per un'esperienza di gioco migliore e senza distrazioni.
            </p>
            <div className="flex justify-center gap-4">
                <a href="https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/Giocaconamici.it%20-%20Social%20%26%20Giochi%20Online.app.zip?alt=media&token=af4f5642-f58a-434b-bc34-95fa2de62d63" download>
                  <Button variant="outline"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4"><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/></svg> macOS</Button>
                </a>
            </div>
        </div>

      </div>
      <footer className="absolute bottom-4 text-center text-xs text-muted-foreground">
        <p>© 2025 Gaetano Campobasso - GiocaConAmici.it. Tutti i diritti riservati.</p>
      </footer>
    </div>
  );
}
