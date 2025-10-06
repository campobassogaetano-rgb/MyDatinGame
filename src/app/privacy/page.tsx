import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen game-body text-foreground">
      <header className="bg-transparent sticky top-0 left-0 right-0 z-50 w-full backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-xl font-bold font-headline text-primary">Privacy Policy</h1>
            <TooltipProvider>
              <Tooltip>
                  <TooltipTrigger asChild>
                      <Link href="/" passHref>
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

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-card/80 backdrop-blur-lg rounded-lg shadow-lg p-8 space-y-6 border border-border">
          <h2 className="text-2xl font-bold font-headline text-primary">Privacy Policy – GiocaConAmici.it e Lettrix Words</h2>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">1. Titolare del trattamento</h3>
            <p>Il titolare del trattamento dei dati è:<br />Gaetano Campobasso – creatore e gestore di GiocaConAmici.it e Lettrix Words<br />Contatto: giocaconamici@gmail.com</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">2. Tipologie di dati raccolti</h3>
            <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
              <li>Dati personali identificativi: nome, cognome, indirizzo email, username.</li>
              <li>Dati tecnici: indirizzo IP, log di accesso, cookie, identificativi di dispositivo.</li>
              <li>Dati facoltativi: immagini, testi, video e altri contenuti caricati dall’utente.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">3. Finalità del trattamento</h3>
             <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
                <li>Fornire accesso alla piattaforma social e al gioco Lettrix Words.</li>
                <li>Gestire le interazioni tra utenti (chat, post, contenuti multimediali).</li>
                <li>Garantire sicurezza, prevenire abusi e violazioni legali.</li>
                <li>Tutelare i diritti d’autore e la proprietà intellettuale.</li>
                <li>Adempiere ad obblighi di legge (es. richieste dell’autorità giudiziaria).</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">4. Base giuridica del trattamento</h3>
            <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
              <li>Consenso esplicito dell’utente.</li>
              <li>Esecuzione del contratto (uso del sito/app).</li>
              <li>Obblighi legali.</li>
              <li>Interesse legittimo del titolare alla tutela dei propri diritti.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">5. Maggiore età e contenuti sensibili</h3>
            <p>L’accesso alla piattaforma è consentito solo a utenti maggiorenni (18+ anni).</p>
            <p>Sono vietati contenuti pornografici, osceni, violenti o discriminatori, comprese bestemmie o insulti religiosi.</p>
            <p>In caso di caricamento di contenuti sensibili, l’account potrà essere sospeso o eliminato senza preavviso.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">6. Conservazione dei dati</h3>
            <p>I dati personali vengono conservati per il tempo necessario a garantire i servizi e adempiere agli obblighi di legge.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">7. Diritti degli utenti (GDPR)</h3>
            <p>Gli utenti hanno diritto a:</p>
            <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
                <li>Accesso, rettifica e cancellazione dei dati.</li>
                <li>Limitazione o opposizione al trattamento.</li>
                <li>Portabilità dei dati.</li>
                <li>Revoca del consenso.</li>
                <li>Reclamo al Garante della Privacy.</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">8. Cookie e tracciamento</h3>
            <p>Il sito/app utilizza cookie tecnici e, previo consenso, cookie analitici e di profilazione.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">9. Sicurezza dei dati</h3>
            <p>Vengono adottate misure tecniche e organizzative per proteggere i dati da accessi non autorizzati.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
