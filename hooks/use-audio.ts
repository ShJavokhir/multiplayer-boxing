'use client';

import { useRef, useCallback, useEffect, useState } from 'react';

type MusicTier = 'calm' | 'intense' | 'critical' | 'none';

interface AudioState {
  musicTier: MusicTier;
  volume: number;
  muted: boolean;
}

// Determine music tier from HP values
function getTier(p1Hp: number, p2Hp: number, maxHp: number): MusicTier {
  const p1Pct = p1Hp / maxHp;
  const p2Pct = p2Hp / maxHp;
  const minPct = Math.min(p1Pct, p2Pct);
  if (minPct <= 0.3) return 'critical';
  if (minPct <= 0.7) return 'intense';
  return 'calm';
}

export function useAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodesRef = useRef<Record<MusicTier, GainNode | null>>({
    calm: null,
    intense: null,
    critical: null,
    none: null,
  });
  const sourcesRef = useRef<Record<string, AudioBufferSourceNode | null>>({});
  const buffersRef = useRef<Record<string, AudioBuffer | null>>({});
  const [state, setState] = useState<AudioState>({
    musicTier: 'none',
    volume: 0.3,
    muted: false,
  });
  const initializedRef = useRef(false);
  const currentTierRef = useRef<MusicTier>('none');

  // Initialize audio context on user interaction
  const initAudio = useCallback(async () => {
    if (initializedRef.current) return;

    try {
      const ctx = new AudioContext();
      // Resume context to handle browser autoplay restrictions
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      // Load music tracks (gracefully handle missing files)
      const tracks: Record<string, string> = {
        calm: '/sounds/music-calm.mp3',
        intense: '/sounds/music-intense.mp3',
        critical: '/sounds/music-critical.mp3',
      };

      for (const [key, url] of Object.entries(tracks)) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
            buffersRef.current[key] = audioBuffer;

            // Create gain node for this tier
            const gainNode = ctx.createGain();
            gainNode.gain.value = 0;
            gainNode.connect(ctx.destination);
            gainNodesRef.current[key as MusicTier] = gainNode;

            // Create and start looping source
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.loop = true;
            source.connect(gainNode);
            source.start(0);
            sourcesRef.current[key] = source;
          }
        } catch {
          // Skip missing audio files
        }
      }

      // Load SFX
      const sfx: Record<string, string> = {
        hit: '/sounds/sfx-hit.mp3',
        block: '/sounds/sfx-block.mp3',
        dodge: '/sounds/sfx-dodge.mp3',
        clash: '/sounds/sfx-clash.mp3',
        combo: '/sounds/sfx-combo.mp3',
        ko: '/sounds/sfx-ko.mp3',
      };

      for (const [key, url] of Object.entries(sfx)) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            buffersRef.current[`sfx-${key}`] = await ctx.decodeAudioData(arrayBuffer);
          }
        } catch {
          // Skip missing SFX
        }
      }

      initializedRef.current = true;
    } catch {
      // Web Audio not supported
    }
  }, []);

  // Crossfade to a new music tier
  const setMusicTier = useCallback((tier: MusicTier) => {
    if (tier === currentTierRef.current) return;

    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const fadeTime = 1.0;
    const now = ctx.currentTime;

    // Fade out current tier
    const currentGain = gainNodesRef.current[currentTierRef.current];
    if (currentGain) {
      currentGain.gain.cancelScheduledValues(now);
      currentGain.gain.setValueAtTime(currentGain.gain.value, now);
      currentGain.gain.linearRampToValueAtTime(0, now + fadeTime);
    }

    // Fade in new tier
    const newGain = gainNodesRef.current[tier];
    if (newGain) {
      const targetVolume = state.muted ? 0 : state.volume;
      newGain.gain.cancelScheduledValues(now);
      newGain.gain.setValueAtTime(newGain.gain.value, now);
      newGain.gain.linearRampToValueAtTime(targetVolume, now + fadeTime);
    }

    currentTierRef.current = tier;
    setState(prev => ({ ...prev, musicTier: tier }));
  }, [state.volume, state.muted]);

  // Play a one-shot SFX
  const playSfx = useCallback((name: string) => {
    const ctx = audioCtxRef.current;
    if (!ctx || state.muted) return;

    const buffer = buffersRef.current[`sfx-${name}`];
    if (!buffer) return;

    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    gainNode.gain.value = state.volume;
    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start(0);
  }, [state.volume, state.muted]);

  // Update music tier based on game state
  const updateFromGameState = useCallback((p1Hp: number, p2Hp: number, maxHp: number) => {
    const tier = getTier(p1Hp, p2Hp, maxHp);
    setMusicTier(tier);
  }, [setMusicTier]);

  // Play SFX for a combat event
  const playEventSfx = useCallback((eventType: string, isCombo?: boolean) => {
    switch (eventType) {
      case 'hit':
        playSfx(isCombo ? 'combo' : 'hit');
        break;
      case 'blocked':
        playSfx('block');
        break;
      case 'dodged':
        playSfx('dodge');
        break;
      case 'clash':
        playSfx('clash');
        break;
    }
  }, [playSfx]);

  // Play KO sound and fade music
  const playKO = useCallback(() => {
    playSfx('ko');
    // Fade all music to silence
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const tier of ['calm', 'intense', 'critical'] as MusicTier[]) {
      const gain = gainNodesRef.current[tier];
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 2.0);
      }
    }
    currentTierRef.current = 'none';
  }, [playSfx]);

  // Volume control
  const setVolume = useCallback((vol: number) => {
    setState(prev => ({ ...prev, volume: vol }));
    const gain = gainNodesRef.current[currentTierRef.current];
    if (gain && !state.muted) {
      gain.gain.value = vol;
    }
  }, [state.muted]);

  // Mute toggle
  const toggleMute = useCallback(() => {
    setState(prev => {
      const newMuted = !prev.muted;
      const gain = gainNodesRef.current[currentTierRef.current];
      if (gain) {
        gain.gain.value = newMuted ? 0 : prev.volume;
      }
      return { ...prev, muted: newMuted };
    });
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      audioCtxRef.current?.close();
    };
  }, []);

  return {
    initAudio,
    updateFromGameState,
    playEventSfx,
    playKO,
    setVolume,
    toggleMute,
    volume: state.volume,
    muted: state.muted,
    musicTier: state.musicTier,
  };
}
