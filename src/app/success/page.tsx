
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SuccessPage() {
    const router = useRouter();

    useEffect(() => {
        const timer = setTimeout(() => {
            router.push('/profile');
        }, 5000); // Redirect to profile after 5 seconds

        return () => clearTimeout(timer);
    }, [router]);

    return (
        <div className="min-h-screen game-body flex items-center justify-center">
            <div className="bg-card/80 backdrop-blur-lg rounded-lg shadow-lg p-8 max-w-md w-full text-center border border-green-500">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h1 className="text-3xl font-bold font-headline text-primary mb-2">Pagamento Riuscito!</h1>
                <p className="text-muted-foreground mb-6">
                    Grazie per il tuo acquisto. Le tue monete sono state accreditate. Sarai reindirizzato al tuo profilo tra pochi secondi.
                </p>
                <Link href="/profile" passHref>
                    <Button className="w-full conceptual-button">
                        Torna al Profilo
                    </Button>
                </Link>
            </div>
        </div>
    );
}
