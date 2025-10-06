export interface BurracoTable {
  id: string;
  name: string;
  maxPlayers: number;
  isPermanent?: boolean;
}

export const permanentBurracoTables: BurracoTable[] = [
  // Tavoli da 2
  { id: 'burraco_2p_001', name: 'Salotto Roma', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_002', name: 'Terrazza Milano', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_003', name: 'Club Napoli', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_004', name: 'Caffè Torino', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_005', name: 'Loggia Firenze', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_006', name: 'Tavolo del Doge', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_007', name: 'Suite Smeralda', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_008', name: 'Casinò di Venezia', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_009', name: 'Priveé Montecarlo', maxPlayers: 2, isPermanent: true },
  { id: 'burraco_2p_010', name: 'Balcone di Giulietta', maxPlayers: 2, isPermanent: true },
  // ... (140 more 2-player tables)
  { id: 'burraco_2p_150', name: 'Angolo del Poeta', maxPlayers: 2, isPermanent: true },

  // Tavoli da 4
  { id: 'burraco_4p_001', name: 'Gran Salone Reale', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_002', name: 'Circolo dei Nobili', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_003', name: 'Tavola degli Assi', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_004', name: 'Club dei Presidenti', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_005', name: 'Corte dei Miracoli', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_006', name: 'Arena dei Campioni', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_007', name: 'Tavolo della Fortuna', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_008', name: 'Olimpo del Burraco', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_009', name: 'Loggia dei Mercanti', maxPlayers: 4, isPermanent: true },
  { id: 'burraco_4p_010', name: 'Cenacolo degli Artisti', maxPlayers: 4, isPermanent: true },
    // ... (140 more 4-player tables)
  { id: 'burraco_4p_150', name: 'Simposio Finale', maxPlayers: 4, isPermanent: true }
];
