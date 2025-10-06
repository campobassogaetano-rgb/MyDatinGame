
"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { database } from "@/lib/firebase";
import { ref, onValue, set, get, update, remove, runTransaction, off } from "firebase/database";
import { Users, Search, Play, Home, Coins, Gift, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button, buttonVariants } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "../ui/dialog";
import { grantDailyBonusAction, resetLpAction } from "@/app/actions";
import { cn } from "@/lib/utils";


export interface TableData {
  id: string;
  name: string;
  maxPlayers: number;
  players?: Record<string, {id: string; name: string; userId: string; avatar?: string; }>;
  playerCount: number;
  isPermanent?: boolean;
  gameState?: string;
  createdAt?: number;
}

const permanentTables: Omit<TableData, 'playerCount' | 'players' | 'gameState' | 'createdAt'>[] = [
  // 150 tavoli da 2 giocatori
  { id: 'perm_2p_001', name: 'Stanza di Dante', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_002', name: 'Studio di Petrarca', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_003', name: 'Salotto di Boccaccio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_004', name: 'Angolo di Ariosto', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_005', name: 'Biblioteca di Tasso', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_006', name: 'Scrittoio di Manzoni', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_007', name: 'Terrazza di Leopardi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_008', name: 'Veranda di Foscolo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_009', name: 'Ufficio di Carducci', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_010', name: 'Giardino di Pascoli', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_011', name: "Balcone di D'Annunzio", maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_012', name: 'Caffè di Pirandello', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_013', name: 'Libreria di Svevo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_014', name: 'Poltrona di Ungaretti', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_015', name: 'Tavolo di Montale', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_016', name: 'Finestra di Quasimodo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_017', name: 'Soppalco di Pavese', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_018', name: 'Cantina di Primo Levi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_019', name: 'Attico di Calvino', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_020', name: 'Archivio di Umberto Eco', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_021', name: 'Boudoir di Elsa Morante', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_022', name: 'Cucina di Natalia Ginzburg', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_023', name: 'Salone di Moravia', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_024', name: 'Panchina di Sciascia', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_025', name: 'Cortile di Pasolini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_026', name: 'Veranda di Camilleri', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_027', name: 'Palco di Dario Fo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_028', name: 'Naviglio di Alda Merini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_029', name: 'Foro di Virgilio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_030', name: 'Villa di Orazio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_031', name: 'Atrio di Ovidio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_032', name: 'Loggia di Seneca', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_033', name: 'Curia di Cicerone', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_034', name: 'Rifugio di Proust', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_035', name: 'Pub di Joyce', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_036', name: 'Stanza di Virginia Woolf', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_037', name: 'Castello di Kafka', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_038', name: 'Teatro di Shakespeare', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_039', name: 'Mulino di Cervantes', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_040', name: 'Taverna di Dostoevskij', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_041', name: 'Tenuta di Tolstoj', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_042', name: 'Club di Hemingway', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_043', name: 'Bistrot di Camus', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_044', name: 'Caffè di Sartre', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_045', name: 'Casa di Garcia Marquez', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_046', name: 'Labirinto di Borges', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_047', name: 'Faro di Pessoa', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_048', name: 'Tempio di Mishima', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_049', name: 'Cottage di Jane Austen', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_050', name: 'Ufficio di Orwell', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_051', name: 'Gondola di Goldoni', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_052', name: 'Villa di Alfieri', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_053', name: 'Cenacolo di Verga', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_054', name: 'Scrivania di Svevo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_055', name: 'Focolare di Deledda', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_056', name: 'Terrazza di Gadda', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_057', name: 'Agorà di Socrate', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_058', name: 'Accademia di Platone', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_059', name: 'Liceo di Aristotele', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_060', name: 'Giardino di Epicuro', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_061', name: 'Portico di Zenone', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_062', name: 'Studio di Cartesio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_063', name: 'Tavola di Kant', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_064', name: 'Rifugio di Nietzsche', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_065', name: 'Cattedra di Hegel', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_066', name: 'Biblioteca di Vico', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_067', name: 'Salotto di Croce', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_068', name: 'Seminario di Gentile', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_069', name: 'Circolo di Voltaire', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_070', name: 'Passeggiata di Rousseau', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_071', name: 'Club di Locke', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_072', name: 'Ufficio di Hobbes', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_073', name: 'Tavolo di Marx', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_074', name: 'Caffè di Kierkegaard', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_075', name: 'Studio di Schopenhauer', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_076', name: 'Laboratorio di Da Vinci', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_077', name: 'Studio di Michelangelo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_078', name: 'Bottega di Raffaello', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_079', name: 'Osservatorio di Galileo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_080', name: 'Mela di Newton', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_081', name: 'Ufficio Brevetti di Einstein', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_082', name: 'Laboratorio di Marie Curie', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_083', name: 'Pila di Volta', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_084', name: 'Antenna di Marconi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_085', name: 'Reattore di Fermi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_086', name: 'Computer di Turing', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_087', name: 'Telescopio di Hubble', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_088', name: 'Beagle di Darwin', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_089', name: 'Orto di Mendel', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_090', name: 'Studio di Pasteur', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_091', name: 'Anfiteatro di Erodoto', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_092', name: 'Stoa di Tucidide', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_093', name: 'Archivio di Tacito', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_094', name: 'Villa di Plinio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_095', name: 'Scrivania di Machiavelli', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_096', name: 'Ufficio di Guicciardini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_097', name: 'Cattedra di Mommsen', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_098', name: 'Salotto di Gibbon', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_099', name: 'Biblioteca di Ranke', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_100', name: 'Seminario di Braudel', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_101', name: 'Tavolo di Hobsbawm', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_102', name: 'Parlatorio di Bloch', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_103', name: 'Stanza di Foucault', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_104', name: 'Corte di Giulio Cesare', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_105', name: 'Tenda di Alessandro Magno', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_106', name: 'Trono di Augusto', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_107', name: 'Castello di Carlo Magno', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_108', name: 'Corte di Lorenzo de\' Medici', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_109', name: 'Studio di Napoleone', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_110', name: 'Ufficio di Cavour', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_111', name: 'Balcone di Garibaldi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_112', name: 'Tavolo di Churchill', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_113', name: 'Studio di Roosevelt', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_114', name: 'Casa di Anna Frank', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_115', name: 'Palco di Mozart', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_116', name: 'Pianoforte di Beethoven', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_117', name: 'Clavicembalo di Bach', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_118', name: 'Teatro di Verdi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_119', name: 'Salotto di Rossini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_120', name: 'Atelier di Vivaldi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_121', name: 'Studio di Puccini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_122', name: 'Bottega di Giotto', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_123', name: 'Studio di Donatello', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_124', name: 'Atelier di Caravaggio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_125', name: 'Cantiere di Brunelleschi', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_126', name: 'Tavolo di Bernini', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_127', name: 'Studio di Canova', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_128', name: 'Atelier di Van Gogh', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_129', name: 'Bistrot di Monet', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_130', name: 'Studio di Picasso', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_131', name: 'Taverna di Dalì', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_132', name: 'Angolo di Frida Kahlo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_133', name: 'Factory di Warhol', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_134', name: 'Spazio di Fontana', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_135', name: 'Piazza di De Chirico', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_136', name: 'Studio di Modigliani', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_137', name: 'Casa di Colombo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_138', name: 'Nave di Vespucci', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_139', name: 'Caravella di Marco Polo', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_140', name: 'Lettino di Freud', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_141', name: 'Laboratorio di Jung', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_142', name: 'Classe di Montessori', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_143', name: 'Caffè di Gadda', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_144', name: 'Scrivania di Fenoglio', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_145', name: 'Osteria di Bassani', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_146', name: 'Giardino di Tomasi di Lampedusa', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_147', name: 'Banco di Gramsci', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_148', name: 'Podio di Socrate', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_149', name: 'Arena di Platone', maxPlayers: 2, isPermanent: true },
  { id: 'perm_2p_150', name: 'Peripato di Aristotele', maxPlayers: 2, isPermanent: true },
  // 150 tavoli da 4 giocatori
  { id: 'perm_4p_001', name: 'Circolo dei Poeti', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_002', name: 'Simposio dei Filosofi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_003', name: 'Congresso degli Storici', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_004', name: 'Accademia degli Scienziati', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_005', name: 'Gilda degli Scrittori', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_006', name: 'Tavola Rotonda dei Letterati', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_007', name: 'Consiglio dei Regnanti', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_008', name: 'Loggia degli Artisti', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_009', name: 'Senato degli Oratori', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_010', name: 'Club degli Esploratori', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_011', name: 'Concerto dei Musicisti', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_012', name: 'Laboratorio degli Inventori', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_013', name: 'Cenacolo di Leonardo', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_014', name: 'Repubblica di Platone', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_015', name: 'Inferno di Dante', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_016', name: 'Odissea di Omero', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_017', name: 'Tavola di Archimede', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_018', name: 'Eneide di Virgilio', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_019', name: 'Dialoghi di Galileo', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_020', name: 'Amleto di Shakespeare', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_021', name: 'Critica di Kant', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_022', name: 'Origine di Darwin', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_023', name: 'Promessi Sposi di Manzoni', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_024', name: 'Relatività di Einstein', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_025', name: 'Decamerone di Boccaccio', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_026', name: 'Zarathustra di Nietzsche', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_027', name: 'Il Principe di Machiavelli', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_028', name: 'Ulisse di Joyce', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_029', name: 'Guerra e Pace di Tolstoj', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_030', name: 'Il Processo di Kafka', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_031', name: 'Divina Commedia', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_032', name: 'Canzoniere di Petrarca', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_033', name: 'Orlando Furioso', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_034', name: 'Gerusalemme Liberata', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_035', name: 'Don Chisciotte', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_036', name: 'Ricerca del Tempo Perduto', maxPlayers: 4, isPermanent: true },
  { id: "perm_4p_037", name: "Cent'anni di Solitudine", maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_038', name: 'Il Nome della Rosa', maxPlayers: 4, isPermanent: true },
  { id: "perm_4p_039", name: "Se una Notte d'Inverno", maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_040', name: 'La Coscienza di Zeno', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_041', name: 'Simposio di Platone', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_042', name: 'Etica Nicomachea', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_043', name: 'Leviatano di Hobbes', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_044', name: 'Contratto Sociale di Rousseau', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_045', name: 'Capitale di Marx', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_046', name: 'Tavola Periodica di Mendeleev', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_047', name: 'Principi di Newton', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_048', name: 'De Bello Gallico di Cesare', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_049', name: 'Annali di Tacito', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_050', name: 'Storie di Erodoto', maxPlayers: 4, isPermanent: true },
  { id: "perm_4p_051", name: "Quartetto d'Archi", maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_052', name: 'Sonata al Chiaro di Luna', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_053', name: 'Quattro Stagioni di Vivaldi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_054', name: 'Aida di Verdi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_055', name: 'Nozze di Figaro di Mozart', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_056', name: 'Giudizio Universale', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_057', name: 'David di Michelangelo', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_058', name: 'Scuola di Atene di Raffaello', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_059', name: 'Estasi di Santa Teresa', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_060', name: 'Notte Stellata di Van Gogh', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_061', name: 'Guernica di Picasso', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_062', name: 'Viaggio sulla Luna', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_063', name: 'Progetto Manhattan', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_064', name: 'Progetto Apollo', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_065', name: 'CERN di Ginevra', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_066', name: 'Stazione Spaziale Internazionale', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_067', name: 'Conferenza di Solvay', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_068', name: 'Tavola di Esiodo', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_069', name: 'Scuola di Mileto', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_070', name: 'Agorà di Atene', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_071', name: 'Foro Romano', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_072', name: 'Biblioteca di Alessandria', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_073', name: 'Corte di Federico II', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_074', name: 'Salotto dei Lumi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_075', name: 'Circolo di Vienna', maxPlayers: 4, isPermanent: true },
  { id: "perm_4p_076", name: "Gruppo '63", maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_077', name: 'Bauhaus', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_078', name: 'Scuola di Francoforte', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_079', name: 'Tavola di Pitagora', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_080', name: 'Studio di Euclide', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_081', name: 'Laboratorio di Fibonacci', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_082', name: 'Tavolo di Pascal', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_083', name: 'Cattedra di Eulero', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_084', name: 'Aula di Gauss', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_085', name: 'Lezione di Riemann', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_086', name: 'Gruppo di Galois', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_087', name: 'Scuola di Hilbert', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_088', name: 'Club di Gödel', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_089', name: 'Officina di Gutenberg', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_090', name: 'Arazzo di Bayeux', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_091', name: 'Stele di Rosetta', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_092', name: 'Codice di Hammurabi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_093', name: 'Concilio di Nicea', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_094', name: 'Magna Carta', maxPlayers: 4, isPermanent: true },
  { id: "perm_4p_095", name: "Dichiarazione d'Indipendenza", maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_096', name: 'Presa della Bastiglia', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_097', name: 'Congresso di Vienna', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_098', name: 'Spedizione dei Mille', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_099', name: 'Trattato di Versailles', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_100', name: 'Sbarco in Normandia', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_101', name: 'Simposio di Atene', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_102', name: 'Consiglio di Sparta', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_103', name: 'Senato di Roma', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_104', name: 'Corte di Bisanzio', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_105', name: 'Duma di Mosca', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_106', name: 'Stati Generali di Versailles', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_107', name: 'Parlamento di Londra', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_108', name: 'Congresso di Philadelphia', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_109', name: 'Reichstag di Berlino', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_110', name: 'Assemblea di Pechino', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_111', name: 'Circolo di Jung', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_112', name: 'Scuola di Adler', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_113', name: 'Laboratorio di Pavlov', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_114', name: 'Studio di Piaget', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_115', name: 'Classe di Dewey', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_116', name: 'Teatro di Stanislavskij', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_117', name: 'Cinema di Fellini', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_118', name: 'Set di Kurosawa', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_119', name: 'Studio di Hitchcock', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_120', name: 'Cinecittà di De Sica', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_121', name: 'Tavolo di Hemingway', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_122', name: 'Salotto di Fitzgerald', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_123', name: 'Ufficio di Faulkner', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_124', name: 'Club di Steinbeck', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_125', name: 'Poetry Slam di Ginsberg', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_126', name: 'Caffè di Kerouac', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_127', name: 'Rifugio di Salinger', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_128', name: 'Scrivania di Philip K. Dick', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_129', name: 'Navicella di Asimov', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_130', name: 'Colonia di Heinlein', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_131', name: 'Duna di Herbert', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_132', name: 'Trantor di Asimov', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_133', name: 'Ringworld di Niven', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_134', name: 'Cyberpunk Café', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_135', name: 'Stazione O\'Neill', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_136', name: 'Laboratorio di Dexter', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_137', name: 'Tavolo degli Alchimisti', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_138', name: 'Circolo dei Maghi', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_139', name: 'Contea degli Hobbit', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_140', name: 'Tavola di Re Artù', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_141', name: 'Olimpo degli Dei', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_142', name: 'Valhalla dei Guerrieri', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_143', name: 'Tavolo dei Cavalieri', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_144', name: 'Rifugio dei Pirati', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_145', name: 'Accampamento dei Ninja', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_146', name: 'Dojo dei Samurai', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_147', name: 'Tempio Shaolin', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_148', name: 'Tavolo da Poker del West', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_149', name: 'Saloon dei Cowboy', maxPlayers: 4, isPermanent: true },
  { id: 'perm_4p_150', name: 'Speakeasy del Proibizionismo', maxPlayers: 4, isPermanent: true },
];

export default function LobbyPage({ onJoinTable }: { onJoinTable: (tableId: string, playerId: string, playerName: string, playerCount: number) => void }) {
  const { toast } = useToast();
  const [tables, setTables] = useState<TableData[]>([]);
  const [isJoining, setIsJoining] = useState<string | null>(null);
  const [tableName, setTableName] = useState("");
  const [friendName, setFriendName] = useState("");
  const [suggestions, setSuggestions] = useState<TableData[]>([]);
  const [isSuggestionsVisible, setIsSuggestionsVisible] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState('all');

  const [nickname, setNickname] = useState("");
  const [userCoins, setUserCoins] = useState<number | null>(null);
  const [lastBonusGranted, setLastBonusGranted] = useState('');
  
  const [buyCoinsOpen, setBuyCoinsOpen] = useState(false);
  
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const savedNickname = localStorage.getItem('lettrix-nickname');
    if (savedNickname) {
      setNickname(savedNickname);
    }
    const savedUserId = localStorage.getItem('lettrix-id');
    if(savedUserId) {
        setUserId(savedUserId);
    }
  }, []);

  const shopItems = [
    { id: 'reset_lp', name: 'Reset Punti Livello', price: '1.00 €', url: `https://buy.stripe.com/5kQ14oaPeeKN5Vvcu34sE00` },
    { id: '500', name: '500 Monete', price: '1.00 €', url: `https://buy.stripe.com/bJe8wQ6yY5ad6ZzalV4sE03` },
    { id: '1500', name: '1.500 Monete', price: '1.99 €', url: 'https://buy.stripe.com/9B628se1qaux4Rr51B4sE02' },
    { id: '5000', name: '5.000 Monete', price: '2.99 €', url: 'https://buy.stripe.com/fZueVe8H666ehbfPeCb4sE04' },
    { id: '10000', name: '10.000 Monete', price: '4.99 €', url: 'https://buy.stripe.com/eVqbJ2g9y7ilbfP8dN4sE05' },
    { id: '25000', name: '25.000 Monete', price: '7.99 €', url: 'https://buy.stripe.com/cNi7sM4qQ7il5Vv79J4sE06' },
    { id: '50000', name: '50.000 Monete', price: '10.99 €', url: 'https://buy.stripe.com/cNi7sM4qQ7il5Vv79J4sE06' },
    { id: '100000', name: '100.000 Monete', price: '15.99 €', url: 'https://buy.stripe.com/14AeVe9LaeKNbfP51B4sE08' }
  ];
  
  useEffect(() => {
    const userId = localStorage.getItem('lettrix-id');
    if (userId) {
        const userRef = ref(database, `users/${userId}`);
        const listener = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                const userData = snapshot.val();
                setUserCoins(userData.coins);
                setLastBonusGranted(userData.lastBonusGranted);
            }
        });
        return () => off(userRef, 'value', listener);
    }
  }, []);

  const handleClaimBonus = async () => {
    const userId = localStorage.getItem('lettrix-id');
    if (!userId) return;
    const result = await grantDailyBonusAction(userId);
    if (result.success && result.bonusGranted) {
        toast({ title: "Bonus Riscattato!", description: result.message });
    } else {
        toast({ title: "Bonus non disponibile", description: result.message || result.error, variant: "destructive" });
    }
  };

  useEffect(() => {
    const tablesRef = ref(database, 'tables');
    
    // Initialize permanent tables if they don't exist
    permanentTables.forEach(async (permTable) => {
        const tableRef = ref(database, `tables/${permTable.id}`);
        const snapshot = await get(tableRef);
        if (!snapshot.exists()) {
            await set(tableRef, { ...permTable, playerCount: 0, gameState: 'waiting', createdAt: Date.now() });
        }
    });

    const unsubscribe = onValue(tablesRef, (snapshot) => {
        const tablesFromDb = snapshot.val() || {};
        const tablesList: TableData[] = Object.keys(tablesFromDb).map(tableId => {
            const tableData = tablesFromDb[tableId];
            return {
                ...tableData,
                id: tableId,
                playerCount: tableData.players ? Object.keys(tableData.players).length : 0,
            };
        });
        setTables(tablesList);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target as Node)) {
        setIsSuggestionsVisible(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [searchWrapperRef]);

  const handleJoin = async (table: TableData) => {
    const displayName = localStorage.getItem('lettrix-nickname');
    const userAvatar = localStorage.getItem('lettrix-profilePhoto');

    if (!displayName || !displayName.trim()) {
      toast({ title: "Errore", description: "Nickname non trovato. Effettua di nuovo il login.", variant: "destructive" });
      return;
    }
    const userId = localStorage.getItem('lettrix-id');
    if (!userId) {
      toast({ title: "Errore", description: "ID Utente non trovato. Effettua di nuovo il login.", variant: "destructive" });
      return;
    }

    setIsJoining(table.id);

    const tableRef = ref(database, `tables/${table.id}`);
    const newPlayerId = `player${Date.now()}`;
    
    const newPlayer = {
      id: newPlayerId,
      name: displayName.trim(),
      userId: userId,
      avatar: userAvatar || null,
      score: 0,
      wordsList: [],
    };

    try {
      const { committed, snapshot } = await runTransaction(tableRef, (currentData) => {
        if (!currentData) {
          // This should not happen for permanent tables, but as a safeguard.
          currentData = { ...table, players: {}, playerCount: 0, gameState: 'waiting' };
        }

        if (!currentData.players) {
          currentData.players = {};
        }

        // Check if user is already in the table with a different playerId (ghost player)
        const existingPlayerEntry = Object.entries(currentData.players).find(
          ([pId, pData]: [string, any]) => pData.userId === userId
        );

        if (existingPlayerEntry) {
          // Remove the ghost player entry before adding the new one.
          delete currentData.players[existingPlayerEntry[0]];
        }
        
        const currentPlayersCount = Object.keys(currentData.players).length;

        if (currentPlayersCount >= currentData.maxPlayers) {
          // Abort transaction if table is full
          return; 
        }
        
        // Add the new player
        currentData.players[newPlayerId] = newPlayer;
        currentData.playerCount = Object.keys(currentData.players).length;
        
        return currentData;
      });

      if (committed) {
        onJoinTable(table.id, newPlayerId, displayName.trim(), table.maxPlayers);
      } else {
        // Transaction aborted, likely because the table became full.
        const currentTableState = snapshot.val();
        const isUserAlreadyIn = Object.values(currentTableState?.players || {}).some(
            (p: any) => p.userId === userId
        );

        // This block might be redundant due to the cleanup logic, but kept as a fallback.
        if (isUserAlreadyIn) {
            toast({ title: "Già nel tavolo!", description: "Stai per essere reindirizzato...", variant: "default" });
            const existingPlayer = Object.values(currentTableState.players).find((p: any) => p.userId === userId)!;
            onJoinTable(table.id, existingPlayer.id, existingPlayer.name, table.maxPlayers);
        } else {
            toast({ title: "Tavolo Pieno", description: "Il tavolo a cui stai cercando di unirti è pieno.", variant: "destructive" });
            setIsJoining(null);
        }
      }
    } catch (error) {
      console.error("Error joining table:", error);
      toast({ title: "Errore di Rete", description: "Impossibile unirsi al tavolo. Riprova.", variant: "destructive" });
      setIsJoining(null);
    }
  };


  const handleFindAndJoinTable = async () => {
    const displayName = localStorage.getItem('lettrix-nickname');
    if (!displayName || !displayName.trim()) {
      return;
    }
    if (!tableName.trim() && !friendName.trim()) {
      return;
    }

    let foundTable: TableData | undefined;

    if (friendName.trim()) {
        const friendSearchName = friendName.trim().toLowerCase();
        foundTable = tables.find(t => 
            t.players && Object.values(t.players).some(p => p.name.toLowerCase() === friendSearchName)
        );
    } else if (tableName.trim()) {
        foundTable = tables.find(t => t.name.toLowerCase() === tableName.trim().toLowerCase());
    }

    if (foundTable) {
      await handleJoin(foundTable);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTableName(value);
    if (value.length > 0) {
      const filteredSuggestions = tables.filter(table =>
        table.name.toLowerCase().includes(value.toLowerCase())
      );
      setSuggestions(filteredSuggestions);
      setIsSuggestionsVisible(true);
    } else {
      setSuggestions([]);
      setIsSuggestionsVisible(false);
    }
  };

  const handleSuggestionClick = (suggestion: TableData) => {
    setTableName(suggestion.name);
    setSuggestions([]);
    setIsSuggestionsVisible(false);
  };
  
  const getVisibleTables = () => {
    switch (activeTab) {
      case '2p': return tables.filter(t => t.maxPlayers === 2);
      case '4p': return tables.filter(t => t.maxPlayers === 4);
      default: return tables;
    }
  }

  
  const isBonusAvailable = userCoins === 0 && lastBonusGranted !== new Date().toISOString().split('T')[0];


  return (
    <div className="fixed inset-0 p-4 text-foreground">
       <div className="max-w-7xl mx-auto h-full p-4 md:p-8 flex flex-col">
          <header className="flex justify-between items-center text-center mb-8">
            <div className="text-center w-full">
                <h1 className="text-6xl font-bold lettrix-pulse">Lettrix Words</h1>
                <p className="text-xl text-muted-foreground">...Parole tra Noi...</p>
            </div>
            <div className="flex items-center gap-4">
                <Dialog open={buyCoinsOpen} onOpenChange={setBuyCoinsOpen}>
                    <DialogTrigger asChild>
                        <Button variant="ghost" className="flex items-center gap-2 text-yellow-400 font-bold bg-black/30 px-3 py-2 rounded-lg text-lg hover:bg-black/50">
                            <Coins className="h-6 w-6" />
                            <span>{userCoins === null ? '...' : userCoins.toLocaleString('it-IT')}</span>
                             <span className="text-sm font-normal text-white/70">Shop Monete</span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Negozio Virtuale</DialogTitle>
                            <DialogDescription>
                                Acquista monete per continuare a giocare o sbloccare funzionalità.
                            </DialogDescription>
                        </DialogHeader>
                         <div className="space-y-2 py-4 max-h-[60vh] overflow-y-auto">
                            {shopItems.map(item => (
                                <div key={item.id} className="flex justify-between items-center p-3 rounded-lg bg-accent">
                                    <div>
                                        <h3 className="font-bold text-foreground">{item.name}</h3>
                                        <p className="text-yellow-400 font-semibold">{item.price}</p>
                                    </div>
                                    <a
                                        href={`${item.url}${item.id !== 'reset_lp' ? `?client_reference_id=${userId}` : ''}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(buttonVariants({ variant: 'default', size: 'sm' }), "no-underline")}
                                    >
                                        Acquista
                                    </a>
                                </div>
                            ))}
                        </div>
                    </DialogContent>
                </Dialog>
                 {isBonusAvailable && (
                    <button onClick={handleClaimBonus} className="animate-pulse" title="Richiedi bonus 250 monete!">
                        <Gift className="h-8 w-8 text-green-400" />
                    </button>
                 )}
            </div>
          </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 flex-1 min-h-0">
          <div 
            className="lg:col-span-1 flex flex-col gap-6 p-6 rounded-lg"
            style={{
              background: `
                radial-gradient(circle at 100% 0%, rgba(255,255,255,0.04) 0%, transparent 40%),
                linear-gradient(160deg, hsl(var(--background) / 0.8) 0%, hsl(var(--background)) 100%)`,
              border: '2px solid hsl(var(--border))',
              boxShadow: 'inset 0 0 15px rgba(0,0,0,0.6)'
            }}
          >
            <div className="space-y-4">
              <label className="text-sm font-semibold uppercase tracking-wider text-primary/80 block">Il tuo nickname</label>
              <p className="bg-input border-2 border-border h-12 text-lg text-foreground px-4 py-2 rounded-md flex items-center">{nickname || "Caricamento..."}</p>
            </div>
            <div className="space-y-4 relative" ref={searchWrapperRef}>
              <label className="text-sm font-semibold uppercase tracking-wider text-primary/80 block">Trova per nome</label>
              <Input 
                  placeholder="Nome del tavolo..." 
                  className="bg-input border-2 border-border h-12 text-lg text-foreground focus:border-primary focus:ring-primary/50"
                  value={tableName} 
                  onChange={handleSearchChange}
                  onFocus={() => setIsSuggestionsVisible(true)}
              />
               {isSuggestionsVisible && suggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {suggestions.map(suggestion => (
                        <div 
                            key={suggestion.id}
                            className="px-4 py-2 cursor-pointer hover:bg-accent"
                            onClick={() => handleSuggestionClick(suggestion)}
                        >
                            {suggestion.name}
                        </div>
                    ))}
                </div>
              )}
               <Input 
                  placeholder="Nickname di un amico..." 
                  className="bg-input border-2 border-border h-12 text-lg text-foreground focus.border-primary focus:ring-primary/50"
                  value={friendName} 
                  onChange={(e) => setFriendName(e.target.value)} 
              />
            </div>
             <div className="flex justify-around items-center mt-auto">
                <Link href="/home" className="vintage-button">
                    <div className="button-face !w-20 !h-20">
                        <Home />
                    </div>
                    <span className="button-label">Home</span>
                </Link>
                <button onClick={handleFindAndJoinTable} className="vintage-button" disabled={!!isJoining}>
                    <div className="button-face !w-20 !h-20">
                    <Search />
                    </div>
                    <span className="button-label">{isJoining ? 'Entrando...' : 'Cerca e Entra'}</span>
                </button>
             </div>
          </div>

          <div className="lg:col-span-2 flex flex-col min-h-0">
            <div className="flex justify-between items-baseline mb-4 px-2">
              <h2 className="text-2xl md:text-3xl text-primary font-headline">Tavoli Disponibili</h2>
              <span className="text-sm text-muted-foreground">{tables.length} tavoli attivi</span>
            </div>
            
            <div className="flex space-x-2 mb-4 p-1 rounded-lg bg-black/30 border border-border">
              <button onClick={() => setActiveTab('all')} className={`flex-1 p-2 rounded-md text-sm font-semibold uppercase tracking-wider transition-colors ${activeTab === 'all' ? 'bg-primary/80 text-primary-foreground shadow-md' : 'text-primary/70 hover:bg-black/20'}`}>Tutti</button>
              <button onClick={() => setActiveTab('2p')} className={`flex-1 p-2 rounded-md text-sm font-semibold uppercase tracking-wider transition-colors ${activeTab === '2p' ? 'bg-primary/80 text-primary-foreground shadow-md' : 'text-primary/70 hover:bg-black/20'}`}>Doppia (2p)</button>
              <button onClick={() => setActiveTab('4p')} className={`flex-1 p-2 rounded-md text-sm font-semibold uppercase tracking-wider transition-colors ${activeTab === '4p' ? 'bg-primary/80 text-primary-foreground shadow-md' : 'text-primary/70 hover:bg-black/20'}`}>Quartetto (4p)</button>
            </div>

            <div 
              className="flex-1 overflow-y-auto p-4 rounded-lg min-h-0"
              style={{
                background: `
                  radial-gradient(circle at 100% 0%, rgba(255,255,255,0.04) 0%, transparent 40%),
                  linear-gradient(160deg, hsl(var(--background) / 0.8) 0%, hsl(var(--background)) 100%)`,
                border: '2px solid hsl(var(--border))',
                boxShadow: 'inset 0 0 15px rgba(0,0,0,0.6)'
              }}
            >
              <TableGrid tables={getVisibleTables()} onJoinTable={handleJoin} isJoining={isJoining} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TableGrid({ tables, onJoinTable, isJoining }: { tables: TableData[], onJoinTable: (table: TableData) => void, isJoining: string | null }) {
    if (tables.length === 0) {
      return <p className="text-muted-foreground text-center italic mt-4">Nessun tavolo di questo tipo disponibile.</p>
    }
    return (
        <div className="space-y-2">
            {tables.map(table => {
                 const isFull = table.playerCount >= table.maxPlayers;
                 return (
                  <div key={table.id} className="flex items-center justify-between p-3 rounded-md bg-black/20 hover:bg-black/40 border border-transparent hover:border-primary/50 transition-all duration-200">
                    <div className="flex-1">
                      <h3 className="font-headline text-primary/90 text-lg">{table.name}</h3>
                      <p className="text-muted-foreground/70 text-xs">
                        {table.isPermanent ? `Stanza Permanente` : `ID: ${table.id.substring(0,10)}...`}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-foreground font-bold">
                        <Users className="h-4 w-4 text-primary/70" />
                        <span>{table.playerCount}/{table.maxPlayers}</span>
                        <div className={`w-3 h-3 rounded-full ml-1 ${isFull ? 'bg-red-500' : 'bg-green-500'} shadow-sm animate-pulse`}></div>
                      </div>
                      <button onClick={() => onJoinTable(table)} className="vintage-button" disabled={isFull || !!isJoining}>
                        <div className="button-face !w-16 !h-16">
                          <Play />
                        </div>
                        <span className="button-label !text-xs">{isJoining === table.id ? 'Entrando...' : (isFull ? 'Pieno' : 'Entra')}</span>
                      </button>
                    </div>
                  </div>
                 );
            })}
        </div>
    );
}

    

    