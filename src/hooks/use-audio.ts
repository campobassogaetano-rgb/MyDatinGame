
"use client";

import { useState, useRef, useCallback, useEffect } from 'react';

// The local API route that will proxy the music file
const MUSIC_PROXY_URL = '/api/music';

export type MusicState = 'stopped' | 'playing' | 'paused';

export function useAudio() {
  const [soundsEnabled, setSoundsEnabled] = useState(true);
  const [musicState, setMusicState] = useState<MusicState>('stopped');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const musicBufferRef = useRef<AudioBuffer | null>(null);
  const musicSourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const musicGainNodeRef = useRef<GainNode | null>(null);
  const isInitialized = useRef(false);

  const initAudio = useCallback(() => {
    if (isInitialized.current || typeof window === 'undefined') return;
    
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }
      
      const unlockAudio = () => {
        if (audioContextRef.current?.state === 'suspended') {
          audioContextRef.current.resume();
        }
      };
      
      window.addEventListener('click', unlockAudio, { once: true });
      window.addEventListener('touchstart', unlockAudio, { once: true });
      isInitialized.current = true;

    } catch (e) {
      console.error("Web Audio API is not supported in this browser", e);
    }
  }, []);

  useEffect(() => {
    initAudio();
  }, [initAudio]);

  const startBackgroundMusic = useCallback(async () => {
    if (musicState === 'playing' || !audioContextRef.current) return;

    const audioContext = audioContextRef.current;
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }
    
    try {
      // Load the music from the proxy URL if not already loaded
      if (!musicBufferRef.current) {
        const response = await fetch(MUSIC_PROXY_URL);
        if (!response.ok) {
          throw new Error(`Failed to fetch music: ${response.statusText}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        musicBufferRef.current = await audioContext.decodeAudioData(arrayBuffer);
      }

      // If there's an old source, stop it before creating a new one
      if (musicSourceNodeRef.current) {
        musicSourceNodeRef.current.stop();
        musicSourceNodeRef.current.disconnect();
      }

      const sourceNode = audioContext.createBufferSource();
      sourceNode.buffer = musicBufferRef.current;
      sourceNode.loop = true;
      
      const gainNode = audioContext.createGain();
      gainNode.gain.value = 1;

      sourceNode.connect(gainNode);
      gainNode.connect(audioContext.destination);
      sourceNode.start();

      musicSourceNodeRef.current = sourceNode;
      musicGainNodeRef.current = gainNode;
      setMusicState('playing');
    } catch (error) {
      console.error('Error starting background music:', error);
      setMusicState('stopped');
    }
  }, [musicState]);

  const stopBackgroundMusic = useCallback(() => {
    if (musicSourceNodeRef.current) {
      musicSourceNodeRef.current.stop();
      musicSourceNodeRef.current.disconnect();
      musicSourceNodeRef.current = null;
    }
    if (musicGainNodeRef.current) {
      musicGainNodeRef.current.disconnect();
      musicGainNodeRef.current = null;
    }
    setMusicState('stopped');
  }, []);

 const toggleMusic = useCallback(() => {
    if (!audioContextRef.current) return;
    
    switch (musicState) {
        case 'stopped':
            startBackgroundMusic();
            break;
        case 'playing':
            if (musicGainNodeRef.current) {
                musicGainNodeRef.current.gain.setValueAtTime(0, audioContextRef.current.currentTime);
            }
            setMusicState('paused');
            break;
        case 'paused':
            if (musicGainNodeRef.current) {
                musicGainNodeRef.current.gain.setValueAtTime(1, audioContextRef.current.currentTime);
            }
            setMusicState('playing');
            break;
    }
  }, [musicState, startBackgroundMusic]);

  const playSound = useCallback((type: SoundType) => {
    const audioContext = audioContextRef.current;
    if (!soundsEnabled || !audioContext) return;
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const now = audioContext.currentTime;

    switch (type) {
      case 'click': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }
      
      case 'diceRoll': {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
              const diceOsc = audioContextRef.current.createOscillator();
              const diceGain = audioContextRef.current.createGain();
              const diceFilter = audioContextRef.current.createBiquadFilter();
              
              diceOsc.type = 'square';
              diceOsc.frequency.value = 200 + Math.random() * 300;
              
              diceFilter.type = 'lowpass';
              diceFilter.frequency.value = 800;
              
              diceGain.gain.setValueAtTime(0.2, audioContextRef.current.currentTime);
              diceGain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.3);
              
              diceOsc.connect(diceFilter);
              diceFilter.connect(diceGain);
              diceGain.connect(audioContextRef.current.destination);
              
              diceOsc.start();
              diceOsc.stop(audioContextRef.current.currentTime + 0.3);
          }, i * 100);
        }
        break;
      }

      case 'wordAccepted': {
        const frequencies = [523.25, 659.25, 783.99]; // Do-Mi-Sol
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
                const osc = audioContextRef.current.createOscillator();
                const gain = audioContextRef.current.createGain();
                
                osc.type = 'sine';
                osc.frequency.value = freq;
                
                gain.gain.setValueAtTime(0.2, audioContextRef.current.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.5);
                
                osc.connect(gain);
                gain.connect(audioContextRef.current.destination);
                
                osc.start();
                osc.stop(audioContextRef.current.currentTime + 0.5);
            }, index * 100);
        });
        break;
      }

      case 'error': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(150, now + 0.3);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      }

      case 'messageSent': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }

      case 'messageReceived': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.2);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }
      
      case 'gameStart': {
        const startFreqs = [523.25, 659.25, 783.99, 1046.50]; // Do-Mi-Sol-Do
        startFreqs.forEach((freq, index) => {
            setTimeout(() => {
                if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
                const osc = audioContextRef.current.createOscillator();
                const gain = audioContextRef.current.createGain();
                
                osc.type = 'triangle';
                osc.frequency.value = freq;
                
                gain.gain.setValueAtTime(0.3, audioContextRef.current.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioContextRef.current.currentTime + 0.4);
                
                osc.connect(gain);
                gain.connect(audioContextRef.current.destination);
                
                osc.start();
                osc.stop(audioContextRef.current.currentTime + 0.4);
            }, index * 150);
        });
        break;
      }

      case 'gameEnd': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(261.63, now + 1);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 1);
        break;
      }

      case 'tick': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'square';
        osc.frequency.value = 1000;
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }
        
      case 'typing': {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = 'square';
        osc.frequency.value = 600 + Math.random() * 200;
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      }
    }
  }, [soundsEnabled]);

  const speak = useCallback((text: string) => {
    if (!soundsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'it-IT';
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  }, [soundsEnabled]);

  const toggleSounds = () => setSoundsEnabled(prev => !prev);

  return { playSound, speak, soundsEnabled, toggleSounds, musicState, toggleMusic, startBackgroundMusic, stopBackgroundMusic, initAudio };
}
export type SoundType = 'click' | 'diceRoll' | 'wordAccepted' | 'error' | 'messageSent' | 'messageReceived' | 'gameStart' | 'gameEnd' | 'tick' | 'typing';

    