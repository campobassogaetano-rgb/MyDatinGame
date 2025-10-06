import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';

export default function WelcomePage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 game-body">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('https://firebasestorage.googleapis.com/v0/b/lettrix-duel-2-11861071-19ec6.firebasestorage.app/o/sfondo%2C%20social%2C%20giochi%2C%20amici%2C%20in%20alto%20la%20scritta%20_GiocaConAmici.it_%20(1).jpg?alt=media&token=d464ec30-efcf-4bd0-936e-91c0c6067b5f')",
          filter: 'brightness(0.5)'
        }}
      ></div>
      <div className="relative backdrop-blur-lg p-8 w-full max-w-md rounded-2xl text-center">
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
        <h1 className="text-3xl font-bold text-foreground mb-4">Benvenuto!</h1>
        <p className="text-muted-foreground mb-8">
          La tua piattaforma di giochi e social. Accedi o registrati per iniziare il divertimento.
        </p>
        <Link href="/auth-test" passHref>
            <Button className="w-full conceptual-button">
                Accedi o Registrati
            </Button>
        </Link>
      </div>
      <footer className="absolute bottom-4 text-center text-xs text-muted-foreground">
        <p>© 2025 Gaetano Campobasso - GiocaConAmici.it. Tutti i diritti riservati.</p>
      </footer>
    </div>
  );
}
