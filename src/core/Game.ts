// src/core/Game.ts
import * as PIXI from 'pixi.js';
import { GameConfig } from '../config';
import { Hero } from '../entities/Hero';
import { Yard } from '../entities/Yard';
import { Animal } from '../entities/Animal';
import { AnimalManager } from '../managers/AnimalManager';
import { SoundManager } from '../managers/SoundManager';
import { HUD } from '../ui/HUD';
import { StartScreen } from '../ui/StartScreen';

export class Game {
  private static instance: Game | null = null;
  
  private app: PIXI.Application | null = null;
  private lastTime: number = 0;
  private isRunning: boolean = false;
  private gameStarted: boolean = false;
  
  private hero: Hero | null = null;
  private yard: Yard | null = null;
  private animalManager: AnimalManager | null = null;
  private soundManager: SoundManager | null = null;
  private hud: HUD | null = null;
  private startScreen: StartScreen | null = null;

  private constructor() {}

  public static getInstance(): Game {
    if (!Game.instance) {
      Game.instance = new Game();
    }
    return Game.instance;
  }

  public async initialize(parent: HTMLElement): Promise<void> {
    if (this.app) {
      console.warn('Game already initialized');
      return;
    }

    console.log('🎮 Initializing Herdsman...');

    this.app = new PIXI.Application();
    
    await this.app.init({
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: GameConfig.BACKGROUND_COLOR,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
      resizeTo: window,
    });

    parent.appendChild(this.app.canvas);

    await this.initializeSoundSystem();
    this.initializeEntities();
    this.initializeStartScreen();
    this.setupInputHandlers();
    this.setupResizeHandler();

    console.log('✅ Game initialized');
  }

  private async initializeSoundSystem(): Promise<void> {
    try {
      this.soundManager = SoundManager.getInstance();
      await this.soundManager.initialize();
      console.log('✅ Sound system ready');
    } catch (error) {
      console.error('❌ Sound system failed:', error);
      console.log('⚠️ Continuing without sound...');
    }
  }

  private initializeEntities(): void {
    if (!this.app) return;

    const screenWidth = this.app.screen.width;
    const screenHeight = this.app.screen.height;

    this.hero = new Hero(screenWidth / 2, screenHeight / 2);
    this.app.stage.addChild(this.hero);

    const yardX = screenWidth - GameConfig.YARD_RADIUS - 50;
    const yardY = screenHeight / 2;
    this.yard = new Yard(yardX, yardY);
    this.app.stage.addChild(this.yard);

    this.animalManager = new AnimalManager(
      this.hero,
      this.yard,
      screenWidth,
      screenHeight
    );

    this.animalManager.setOnAnimalAdded((animal: Animal) => {
      this.app!.stage.addChild(animal);
    });

    this.animalManager.setOnAnimalRemoved((animal: Animal) => {
      this.app!.stage.removeChild(animal);
      animal.destroy();
    });

    this.animalManager.setOnScoreChange((score: number) => {
      this.hud?.updateScore(score);
    });

    this.animalManager.setOnAnimalCollected(() => {
      this.soundManager?.playCollectSound();
    });

    this.animalManager.setOnAnimalScored(() => {
      this.soundManager?.playScoreSound();
    });

    this.hud = new HUD();
    this.hud.setOnMuteToggle(() => {
      if (this.soundManager) {
        const isMuted = this.soundManager.toggleMute();
        this.hud!.setMuteState(isMuted);
      }
    });
    
    this.app.stage.addChild(this.hud.getContainer());
    this.hud.resize(screenWidth, screenHeight);
    
    console.log('✅ Entities initialized');
  }

  private initializeStartScreen(): void {
    if (!this.app) return;

    const screenWidth = this.app.screen.width;
    const screenHeight = this.app.screen.height;

    this.startScreen = new StartScreen(screenWidth, screenHeight);
    this.startScreen.setOnStart(() => {
      this.onGameStart();
    });
    
    this.app.stage.addChild(this.startScreen.getContainer());
    console.log('✅ Start screen ready');
  }

  private onGameStart(): void {
    if (this.gameStarted) return;
    
    console.log('🎮 Starting game...');
    
    this.gameStarted = true;
    
    if (this.startScreen) {
      this.startScreen.hide();
    }
    
    if (this.animalManager) {
      this.animalManager.spawnInitialAnimals();
    }
    
    if (this.soundManager) {
      this.soundManager.playBackgroundMusic();
    }
    
    if (!this.isRunning) {
      this.start();
    }
    
    console.log('✅ Game started!');
  }

  private setupInputHandlers(): void {
    if (!this.app) return;

    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;
    
    this.app.stage.on('pointerdown', (event: PIXI.FederatedPointerEvent) => {
      if (!this.hero || !this.gameStarted) return;

      const globalPos = event.global;
      this.hero.setTargetPosition(globalPos.x, globalPos.y);
    });

    console.log('✅ Input handlers ready');
  }

  private setupResizeHandler(): void {
    window.addEventListener('resize', () => {
      if (this.app && this.animalManager) {
        const width = this.app.screen.width;
        const height = this.app.screen.height;
        
        this.animalManager.updateScreenBounds(width, height);
        this.hud?.resize(width, height);
        this.startScreen?.resize(width, height);
        
        console.log(`Screen resized to: ${width}x${height}`);
      }
    });
  }

  public start(): void {
    if (!this.app) {
      throw new Error('Game must be initialized before starting');
    }

    if (this.isRunning) {
      console.warn('Game already running');
      return;
    }

    this.isRunning = true;
    this.lastTime = performance.now();
    this.app.ticker.add(this.update, this);

    console.log('Game loop started');
  }

  public stop(): void {
    if (!this.app || !this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.app.ticker.remove(this.update, this);
    console.log('Game loop stopped');
  }

  private update(ticker: PIXI.Ticker): void {
    const currentTime = performance.now();
    const dt = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    const clampedDt = Math.min(dt, 0.1);

    if (this.gameStarted && this.hero) {
      this.hero.update(clampedDt);
    }

    if (this.yard) {
      this.yard.update(clampedDt);
    }

    if (this.gameStarted && this.animalManager) {
      const animals = this.animalManager.getAnimals();
      for (const animal of animals) {
        animal.update(clampedDt);
      }
      
      this.animalManager.update(clampedDt);
    }

    if (this.hud) {
      this.hud.update(clampedDt);
    }
  }

  public getApp(): PIXI.Application {
    if (!this.app) {
      throw new Error('Game not initialized');
    }
    return this.app;
  }

  public getScore(): number {
    return this.animalManager?.getScore() ?? 0;
  }

  public getHero(): Hero | null {
    return this.hero;
  }

  public getAnimalManager(): AnimalManager | null {
    return this.animalManager;
  }

  public destroy(): void {
    this.stop();
    
    if (this.soundManager) {
      this.soundManager.destroy();
    }
    
    if (this.animalManager) {
      const animals = this.animalManager.getAnimals();
      for (const animal of animals) {
        animal.destroy();
      }
    }

    if (this.hud) {
      this.hud.destroy();
    }
    
    if (this.startScreen) {
      this.startScreen.destroy();
    }

    if (this.hero) {
      this.hero.destroy();
    }
    
    if (this.yard) {
      this.yard.destroy();
    }

    if (this.app) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }

    Game.instance = null;
    console.log('Game destroyed');
  }
}