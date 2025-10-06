import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function TermsPage() {
  return (
    <div className="min-h-screen game-body text-foreground">
      <header className="bg-transparent sticky top-0 left-0 right-0 z-50 w-full backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-xl font-bold font-headline text-primary">Termini e Condizioni</h1>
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
          <h2 className="text-2xl font-bold font-headline text-primary">Termini e Condizioni d’Uso – GiocaConAmici.it e Lettrix Words</h2>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">1. Oggetto</h3>
            <p>I presenti Termini e Condizioni regolano l’uso della piattaforma social GiocaConAmici.it e del gioco Lettrix Words, di proprietà di Gaetano Campobasso.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">2. Accesso e registrazione</h3>
            <p>L’uso della piattaforma è riservato a persone maggiorenni (18+).</p>
            <p>La registrazione comporta l’accettazione integrale dei presenti Termini.</p>
            <p>L’utente è responsabile della veridicità delle informazioni fornite.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">3. Contenuti degli utenti</h3>
            <p>Gli utenti possono pubblicare testi, immagini, audio e video.</p>
            <p>È vietato pubblicare contenuti:</p>
            <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
              <li>pornografici o sessualmente espliciti;</li>
              <li>violenti, discriminatori, blasfemi o offensivi;</li>
              <li>che violino diritti d’autore o marchi registrati;</li>
              <li>che violino la legge italiana o internazionale.</li>
            </ul>
            <p>Il titolare si riserva il diritto di rimuovere contenuti e sospendere gli account.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">4. Proprietà intellettuale</h3>
            <p>Tutti i diritti sul sito, sull’app, sul gioco Lettrix Words e sul brand GiocaConAmici.it appartengono a Gaetano Campobasso (diritto d’autore 2025).</p>
            <p>I contenuti generati dagli utenti restano di proprietà dei rispettivi autori, ma l’utente concede a GiocaConAmici.it una licenza gratuita, non esclusiva e valida a livello mondiale per l’utilizzo dei contenuti al fine di fornire i servizi.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">5. Responsabilità</h3>
            <p>L’utente è responsabile di ciò che pubblica.</p>
            <p>Il titolare non risponde di contenuti illegali pubblicati dagli utenti, ma collabora con le autorità in caso di segnalazioni.</p>
            <p>L’uso improprio del servizio può comportare la chiusura dell’account.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">6. Limitazioni di responsabilità</h3>
            <p>Il servizio è fornito “così com’è”. Il titolare non garantisce che la piattaforma sia sempre priva di errori o disponibile senza interruzioni.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">7. Modifiche ai termini</h3>
            <p>Il titolare si riserva il diritto di modificare in ogni momento la Privacy Policy e i Termini, comunicandolo agli utenti.</p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-secondary">8. Legge applicabile e foro competente</h3>
            <p>I presenti Termini e Condizioni sono regolati dalla legge italiana.</p>
            <p>Poiché la piattaforma è gestita da un privato (Gaetano Campobasso), eventuali controversie verranno sottoposte alla competenza del foro del Tribunale di Bari.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
