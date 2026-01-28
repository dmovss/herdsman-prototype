import { sound } from '@pixi/sound';
import { GameConfig } from '../config';

/**
 * SoundManager - Centralized audio system using @pixi/sound
 * Singleton pattern ensures single audio context
 */
export class SoundManager {
  private static instance: SoundManager | null = null;
  
  private isMuted: boolean = false;
  private isInitialized: boolean = false;
  
  private readonly SOUND_ALIASES = {
    BG_MUSIC: 'bg_music',
    COLLECT: 'collect',
    SCORE: 'score',
  };

  private constructor() {}

  public static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  /**
   * Load all sound assets
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('SoundManager already initialized');
      return;
    }

    console.log('🔊 Loading sounds...');

    try {
      const loadPromises = [
        this.loadSound(
          this.SOUND_ALIASES.BG_MUSIC,
          GameConfig.ASSETS.SOUNDS.BG_MUSIC,
          GameConfig.BG_MUSIC_VOLUME
        ),
        this.loadSound(
          this.SOUND_ALIASES.COLLECT,
          GameConfig.ASSETS.SOUNDS.COLLECT,
          GameConfig.SFX_VOLUME
        ),
        this.loadSound(
          this.SOUND_ALIASES.SCORE,
          GameConfig.ASSETS.SOUNDS.SCORE,
          GameConfig.SFX_VOLUME
        ),
      ];

      await Promise.all(loadPromises);
      this.isInitialized = true;
      console.log('✅ All sounds loaded');
    } catch (error) {
      console.error('❌ Failed to load sounds:', error);
      this.isInitialized = true; // Continue without sound
    }
  }

  private async loadSound(alias: string, url: string, volume: number): Promise<void> {
    try {
      if (sound.exists(alias)) {
        console.log(`Sound ${alias} already loaded`);
        return;
      }

      sound.add(alias, {
        url: url,
        preload: true,
        volume: volume,
        loaded: (err) => {
          if (err) {
            console.error(`Failed to load ${alias}:`, err);
          } else {
            console.log(`✓ Loaded: ${alias}`);
          }
        },
      });
    } catch (error) {
      console.error(`Error loading ${alias}:`, error);
      throw error;
    }
  }

  public playBackgroundMusic(): void {
    if (!this.isInitialized) return;

    try {
      const alias = this.SOUND_ALIASES.BG_MUSIC;
      const instance = sound.find(alias);
      
      if (!instance) {
        console.warn('Background music not loaded');
        return;
      }

      // Stop if already playing
      if (instance.isPlaying) {
        instance.stop();
      }

      instance.play({
        loop: true,
        volume: this.isMuted ? 0 : GameConfig.BG_MUSIC_VOLUME,
      });

      console.log('🎵 Background music started');
    } catch (error) {
      console.error('Failed to play background music:', error);
    }
  }

  public stopBackgroundMusic(): void {
    try {
      const instance = sound.find(this.SOUND_ALIASES.BG_MUSIC);
      if (instance) {
        instance.stop();
      }
    } catch (error) {
      console.error('Failed to stop background music:', error);
    }
  }

  public playCollectSound(): void {
    this.playSoundEffect(this.SOUND_ALIASES.COLLECT);
  }

  public playScoreSound(): void {
    this.playSoundEffect(this.SOUND_ALIASES.SCORE);
  }

  private playSoundEffect(alias: string): void {
    if (!this.isInitialized || this.isMuted) return;

    try {
      const instance = sound.find(alias);
      if (!instance) return;

      // Stop previous instance for rapid clicks
      if (instance.isPlaying) {
        instance.stop();
      }

      instance.play({
        volume: GameConfig.SFX_VOLUME,
      });
    } catch (error) {
      console.error(`Failed to play sound ${alias}:`, error);
    }
  }

  /**
   * Toggle mute state and update all volumes
   */
  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;

    // Update all sound volumes
    Object.values(this.SOUND_ALIASES).forEach(alias => {
      const instance = sound.find(alias);
      if (instance) {
        const baseVolume = alias === this.SOUND_ALIASES.BG_MUSIC 
          ? GameConfig.BG_MUSIC_VOLUME 
          : GameConfig.SFX_VOLUME;
        instance.volume = this.isMuted ? 0 : baseVolume;
      }
    });

    console.log(`🔊 Sound ${this.isMuted ? 'MUTED' : 'UNMUTED'}`);
    return this.isMuted;
  }

  public isSoundMuted(): boolean {
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    if (this.isMuted !== muted) {
      this.toggleMute();
    }
  }

  public destroy(): void {
    try {
      sound.stopAll();
      sound.removeAll();
      this.isInitialized = false;
      console.log('SoundManager destroyed');
    } catch (error) {
      console.error('Error destroying SoundManager:', error);
    }
  }

  public isReady(): boolean {
    return this.isInitialized;
  }
}