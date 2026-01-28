import { Animal } from '../entities/Animal';
import { Hero } from '../entities/Hero';
import { Yard } from '../entities/Yard';
import { GameConfig } from '../config';

/**
 * AnimalManager - Manages all animal-related game logic
 * 
 * Design Pattern: Manager Pattern (Service Layer)
 * Responsibilities:
 * - Herd management (following logic)
 * - Animal spawning system
 * - Collision detection with yard
 * - Score tracking
 * 
 * Follows Single Responsibility Principle:
 * - Separates animal management from core game loop
 * - Encapsulates complex herd behavior
 * 
 * Why Manager Pattern?
 * - Centralizes complex inter-entity logic
 * - Reduces coupling between entities
 * - Makes testing and modification easier
 */
export class AnimalManager {
  private animals: Animal[] = [];
  private hero: Hero;
  private yard: Yard;
  private score: number = 0;
  
  // Spawn system state
  private nextSpawnTime: number = 0;
  private currentTime: number = 0;
  
  // Screen bounds for spawning
  private screenWidth: number;
  private screenHeight: number;
  
  // Callbacks for game events
  private onScoreChange?: (score: number) => void;
  private onAnimalAdded?: (animal: Animal) => void;
  private onAnimalRemoved?: (animal: Animal) => void;
  private onAnimalCollected?: () => void; // For collect sound
  private onAnimalScored?: () => void; // For score sound

  constructor(
    hero: Hero,
    yard: Yard,
    screenWidth: number,
    screenHeight: number
  ) {
    this.hero = hero;
    this.yard = yard;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    
    // Initialize spawn timer
    this.scheduleNextSpawn();
  }

  /**
   * Update all animal management logic
   * Called every frame from game loop
   */
  public update(dt: number): void {
    this.currentTime += dt * 1000; // Convert to milliseconds
    
    // Update herd following logic
    this.updateHerdLogic();
    
    // Check for animals delivered to yard
    this.checkYardCollisions();
    
    // Spawn new animals if needed
    this.updateSpawnSystem();
  }

  /**
   * HERD LOGIC: Determine which animals should follow the hero
   * 
   * Algorithm:
   * 1. Find all animals within follow distance
   * 2. Sort by distance to hero
   * 3. Assign first N animals to herd (up to MAX_HERD_SIZE)
   * 4. Remove others from herd
   * 
   * Why this approach?
   * - Closest animals join first (intuitive behavior)
   * - Automatic rebalancing when animals are collected
   * - Prevents herd from growing too large
   */
  private updateHerdLogic(): void {
    const followDistance = GameConfig.FOLLOW_DISTANCE;
    const maxHerdSize = GameConfig.MAX_HERD_SIZE;
    
    // Find animals within follow distance (that aren't already delivered)
    const candidateAnimals = this.animals.filter(animal => {
      if (animal.getState() === 'Delivered') return false;
      const distance = animal.distanceTo(this.hero);
      return distance <= followDistance;
    });
    
    // Sort by distance (closest first)
    candidateAnimals.sort((a, b) => {
      return a.distanceTo(this.hero) - b.distanceTo(this.hero);
    });
    
    // Get currently following animals
    const currentlyFollowing = this.animals.filter(a => a.isFollowing());
    
    // Assign herd positions
    for (let i = 0; i < candidateAnimals.length; i++) {
      const animal = candidateAnimals[i];
      
      if (i < maxHerdSize) {
        // This animal should be in the herd
        if (!animal.isFollowing()) {
          animal.startFollowing(i);
          // Trigger collect sound
          if (this.onAnimalCollected) {
            this.onAnimalCollected();
          }
        } else {
          // Update herd index in case order changed
          animal.setHerdIndex(i);
        }
      } else {
        // This animal is beyond herd limit
        if (animal.isFollowing()) {
          animal.stopFollowing();
        }
      }
    }
    
    // Remove animals from herd that are now too far
    for (const animal of currentlyFollowing) {
      const distance = animal.distanceTo(this.hero);
      if (distance > followDistance && !candidateAnimals.includes(animal)) {
        animal.stopFollowing();
      }
    }
  }

  /**
   * YARD COLLISION: Check if any following animals touch the yard
   * 
   * When a following animal reaches the yard:
   * 1. Mark animal as delivered
   * 2. Increase score
   * 3. Trigger removal
   */
  private checkYardCollisions(): void {
    const followingAnimals = this.animals.filter(a => a.isFollowing());
    
    for (const animal of followingAnimals) {
      // Check if animal is inside yard
      if (this.yard.containsPoint(animal.position.x, animal.position.y)) {
        this.collectAnimal(animal);
      }
    }
  }

  /**
   * Collect an animal (increase score and remove)
   */
  private collectAnimal(animal: Animal): void {
    animal.markAsDelivered();
    this.score++;
    
    // Trigger score sound
    if (this.onAnimalScored) {
      this.onAnimalScored();
    }
    
    // Notify listeners
    if (this.onScoreChange) {
      this.onScoreChange(this.score);
    }
    
    // Remove from array
    const index = this.animals.indexOf(animal);
    if (index !== -1) {
      this.animals.splice(index, 1);
    }
    
    if (this.onAnimalRemoved) {
      this.onAnimalRemoved(animal);
    }
  }

  /**
   * SPAWN SYSTEM: Randomly spawn new animals over time
   * 
   * Algorithm:
   * 1. Check if spawn time reached
   * 2. Check if animal limit not exceeded
   * 3. Find valid spawn position (on screen, not too close to entities)
   * 4. Create and add new animal
   */
  private updateSpawnSystem(): void {
    // Check if it's time to spawn
    if (this.currentTime < this.nextSpawnTime) {
      return;
    }
    
    // Check animal limit
    if (this.animals.length >= GameConfig.MAX_TOTAL_ANIMALS) {
      this.scheduleNextSpawn();
      return;
    }
    
    // Try to spawn a new animal
    const spawnPos = this.findValidSpawnPosition();
    if (spawnPos) {
      this.spawnAnimal(spawnPos.x, spawnPos.y);
      this.scheduleNextSpawn();
    } else {
      // Couldn't find valid position, try again soon
      this.nextSpawnTime = this.currentTime + 500;
    }
  }

  /**
   * Find a valid position to spawn an animal
   * Must be:
   * - On screen (with margin)
   * - Not too close to hero or yard
   * - Not too close to other animals
   */
  private findValidSpawnPosition(): { x: number; y: number } | null {
    const margin = GameConfig.SPAWN_MARGIN;
    const minDistance = 100; // Minimum distance from other entities
    const maxAttempts = 10;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = margin + Math.random() * (this.screenWidth - margin * 2);
      const y = margin + Math.random() * (this.screenHeight - margin * 2);
      
      // Check distance to hero
      const distToHero = Math.sqrt(
        (x - this.hero.position.x) ** 2 + 
        (y - this.hero.position.y) ** 2
      );
      if (distToHero < minDistance) continue;
      
      // Check distance to yard
      const distToYard = Math.sqrt(
        (x - this.yard.position.x) ** 2 + 
        (y - this.yard.position.y) ** 2
      );
      if (distToYard < minDistance + this.yard.getRadius()) continue;
      
      // Check distance to other animals
      let tooClose = false;
      for (const animal of this.animals) {
        const distToAnimal = Math.sqrt(
          (x - animal.position.x) ** 2 + 
          (y - animal.position.y) ** 2
        );
        if (distToAnimal < minDistance) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      
      // Valid position found
      return { x, y };
    }
    
    return null; // Couldn't find valid position
  }

  /**
   * Schedule the next animal spawn
   */
  private scheduleNextSpawn(): void {
    const min = GameConfig.SPAWN_INTERVAL_MIN;
    const max = GameConfig.SPAWN_INTERVAL_MAX;
    const delay = min + Math.random() * (max - min);
    this.nextSpawnTime = this.currentTime + delay;
  }

  /**
   * Spawn a new animal at the given position
   */
  public spawnAnimal(x: number, y: number): Animal {
    const animal = new Animal(x, y, this.hero);
    this.animals.push(animal);
    
    if (this.onAnimalAdded) {
      this.onAnimalAdded(animal);
    }
    
    return animal;
  }

  /**
   * Spawn initial animals at game start
   */
  public spawnInitialAnimals(): void {
    const count = GameConfig.INITIAL_ANIMAL_COUNT;
    let spawned = 0;
    let attempts = 0;
    const maxAttempts = count * 5;
    
    while (spawned < count && attempts < maxAttempts) {
      const pos = this.findValidSpawnPosition();
      if (pos) {
        this.spawnAnimal(pos.x, pos.y);
        spawned++;
      }
      attempts++;
    }
    
    console.log(`Spawned ${spawned} initial animals`);
  }

  /**
   * Get all animals
   */
  public getAnimals(): Animal[] {
    return this.animals;
  }

  /**
   * Get current score
   */
  public getScore(): number {
    return this.score;
  }

  /**
   * Set score change callback
   */
  public setOnScoreChange(callback: (score: number) => void): void {
    this.onScoreChange = callback;
  }

  /**
   * Set animal added callback
   */
  public setOnAnimalAdded(callback: (animal: Animal) => void): void {
    this.onAnimalAdded = callback;
  }

  /**
   * Set animal removed callback
   */
  public setOnAnimalRemoved(callback: (animal: Animal) => void): void {
    this.onAnimalRemoved = callback;
  }

  /**
   * Set animal collected callback (for sound)
   */
  public setOnAnimalCollected(callback: () => void): void {
    this.onAnimalCollected = callback;
  }

  /**
   * Set animal scored callback (for sound)
   */
  public setOnAnimalScored(callback: () => void): void {
    this.onAnimalScored = callback;
  }

  /**
   * Update screen bounds (called on window resize)
   */
  public updateScreenBounds(width: number, height: number): void {
    this.screenWidth = width;
    this.screenHeight = height;
  }
}