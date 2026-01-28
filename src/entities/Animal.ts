import * as PIXI from 'pixi.js';
import { BaseEntity } from './BaseEntity';
import { Hero } from './Hero';
import { GameConfig } from '../config';

/**
 * Animal States
 * 
 * Design Pattern: State Pattern
 * Each state encapsulates specific behavior and transitions
 * 
 * States:
 * - Patrol: Random wandering when no hero nearby
 * - Follow: Following hero when in range and herd not full
 * - Delivered: Delivered to yard (inactive, waiting for removal)
 */
enum AnimalState {
  Patrol = 'Patrol',
  Follow = 'Follow',
  Delivered = 'Delivered',
}

/**
 * Animal - Autonomous entity with state-based behavior
 * 
 * Design Pattern: State Pattern for behavior management
 * Behavior changes based on:
 * - Distance to hero
 * - Herd status (full or not)
 * - Proximity to yard
 * 
 * Follows Open/Closed Principle:
 * - New states can be added without modifying existing ones
 */
export class Animal extends BaseEntity {
  private graphics: PIXI.Graphics;
  private state: AnimalState;
  private hero: Hero;
  
  // Patrol state variables
  private patrolTarget: PIXI.Point;
  private patrolChangeTimer: number;
  
  // Follow state variables
  private herdIndex: number; // Position in the herd (0 = closest to hero)
  
  // Unique ID for debugging
  private id: string;

  constructor(x: number, y: number, hero: Hero) {
    super();

    this.id = Math.random().toString(36).substring(7);
    this.position.set(x, y);
    this.hero = hero;
    this.state = AnimalState.Patrol;
    this.herdIndex = -1;
    
    // Initialize patrol behavior
    this.patrolTarget = this.generatePatrolTarget();
    this.patrolChangeTimer = 0;

    // Create visual representation
    this.graphics = new PIXI.Graphics();
    this.drawAnimal();
    this.addChild(this.graphics);
  }

  /**
   * Draw the animal as a white circle
   */
  private drawAnimal(): void {
    this.graphics.clear();
    
    // Main body - white circle
    this.graphics.circle(0, 0, GameConfig.ANIMAL_RADIUS);
    this.graphics.fill({ color: GameConfig.ANIMAL_COLOR });
    
    // Dark border for visibility
    this.graphics.circle(0, 0, GameConfig.ANIMAL_RADIUS);
    this.graphics.stroke({ color: 0x666666, width: 2 });
    
    // Add visual indicator based on state
    if (this.state === AnimalState.Follow) {
      // Green dot for following animals
      this.graphics.circle(0, 0, 4);
      this.graphics.fill({ color: 0x00FF00 });
    }
  }

  /**
   * Update animal behavior based on current state
   * 
   * State Machine Update Pattern:
   * Each state has its own update logic
   */
  public update(dt: number): void {
    switch (this.state) {
      case AnimalState.Patrol:
        this.updatePatrol(dt);
        break;
      case AnimalState.Follow:
        this.updateFollow(dt);
        break;
      case AnimalState.Delivered:
        // Do nothing, waiting for removal
        break;
    }
    
    // Apply squash and stretch animation based on velocity
    this.updateSquashStretch();
  }

  /**
   * PATROL STATE: Random wandering behavior
   * 
   * Algorithm:
   * 1. Move toward current patrol target
   * 2. When reached or timer expires, pick new target
   * 3. Boundary checking to keep animals on screen
   */
  private updatePatrol(dt: number): void {
    // Update patrol timer
    this.patrolChangeTimer += dt * 1000;

    // Check if we should change direction
    const distanceToTarget = this.distanceToPoint(this.patrolTarget.x, this.patrolTarget.y);
    if (distanceToTarget < 10 || this.patrolChangeTimer >= GameConfig.PATROL_CHANGE_DIRECTION_TIME) {
      this.patrolTarget = this.generatePatrolTarget();
      this.patrolChangeTimer = 0;
    }

    // Move toward patrol target
    const dx = this.patrolTarget.x - this.position.x;
    const dy = this.patrolTarget.y - this.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 1) {
      const dirX = dx / distance;
      const dirY = dy / distance;
      const moveDistance = GameConfig.ANIMAL_PATROL_SPEED * dt;

      this.position.x += dirX * moveDistance;
      this.position.y += dirY * moveDistance;
      
      // Update velocity for potential use by other systems
      this.velocity.set(dirX * GameConfig.ANIMAL_PATROL_SPEED, dirY * GameConfig.ANIMAL_PATROL_SPEED);
    }
  }

  /**
   * FOLLOW STATE: Follow the hero in formation
   * 
   * Algorithm:
   * 1. Calculate target position based on herd index
   * 2. Move toward target position behind hero
   * 3. Maintain spacing between animals in herd
   */
  private updateFollow(dt: number): void {
    // Calculate target position in the herd formation
    const targetPos = this.calculateHerdPosition();
    
    // Move toward target position
    const dx = targetPos.x - this.position.x;
    const dy = targetPos.y - this.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > 5) {
      const dirX = dx / distance;
      const dirY = dy / distance;
      const moveDistance = GameConfig.ANIMAL_FOLLOW_SPEED * dt;

      // Don't overshoot
      const actualMove = Math.min(moveDistance, distance);
      this.position.x += dirX * actualMove;
      this.position.y += dirY * actualMove;
      
      // Update velocity
      this.velocity.set(dirX * GameConfig.ANIMAL_FOLLOW_SPEED, dirY * GameConfig.ANIMAL_FOLLOW_SPEED);
    } else {
      this.velocity.set(0, 0);
    }
  }

  /**
   * Calculate where this animal should be in the herd formation
   * Formation: Animals follow behind hero in a line
   */
  private calculateHerdPosition(): PIXI.Point {
    // Base position is hero's position
    let targetX = this.hero.position.x;
    let targetY = this.hero.position.y;

    // Offset based on herd index
    // Animals line up behind the hero
    const spacing = GameConfig.HERD_SPACING;
    const offsetDistance = (this.herdIndex + 1) * spacing;

    // Calculate offset direction (opposite of hero's movement)
    const heroVel = this.hero.getVelocity();
    const velMag = Math.sqrt(heroVel.x * heroVel.x + heroVel.y * heroVel.y);

    if (velMag > 0.1) {
      // Hero is moving, line up behind
      const dirX = -heroVel.x / velMag;
      const dirY = -heroVel.y / velMag;
      targetX += dirX * offsetDistance;
      targetY += dirY * offsetDistance;
    } else {
      // Hero is stationary, circle around hero
      const angle = (this.herdIndex / GameConfig.MAX_HERD_SIZE) * Math.PI * 2;
      targetX += Math.cos(angle) * spacing;
      targetY += Math.sin(angle) * spacing;
    }

    return new PIXI.Point(targetX, targetY);
  }

  /**
   * Generate a random patrol target near current position
   */
  private generatePatrolTarget(): PIXI.Point {
    const angle = Math.random() * Math.PI * 2;
    const distance = GameConfig.PATROL_MIN_DISTANCE + 
                    Math.random() * (GameConfig.PATROL_MAX_DISTANCE - GameConfig.PATROL_MIN_DISTANCE);
    
    const x = this.position.x + Math.cos(angle) * distance;
    const y = this.position.y + Math.sin(angle) * distance;
    
    return new PIXI.Point(x, y);
  }

  /**
   * Apply squash and stretch animation based on velocity
   * 
   * Animation Technique:
   * - Stretch in direction of movement
   * - Squash perpendicular to movement
   * - Creates more dynamic, lively animation
   * 
   * Formula:
   * - Get velocity magnitude and direction
   * - Apply scale perpendicular to motion
   * - Maintain volume (scale.x * scale.y ≈ 1.0)
   */
  private updateSquashStretch(): void {
    const speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2);
    
    if (speed < 10) {
      // Not moving much, reset to normal scale
      this.scale.set(1.0, 1.0);
      return;
    }
    
    // Calculate stretch factor based on speed
    const maxSpeed = GameConfig.ANIMAL_FOLLOW_SPEED;
    const speedRatio = Math.min(speed / maxSpeed, 1.0);
    const stretchAmount = GameConfig.ANIMAL_SQUASH_AMOUNT * speedRatio;
    
    // Calculate movement angle
    const angle = Math.atan2(this.velocity.y, this.velocity.x);
    
    // Apply rotation for stretch direction
    this.rotation = angle;
    
    // Stretch along X (movement direction), squash along Y
    const stretchX = 1.0 + stretchAmount;
    const squashY = 1.0 - stretchAmount * 0.5; // Less squash to maintain volume
    
    this.scale.set(stretchX, squashY);
  }

  /**
   * Transition to Follow state
   */
  public startFollowing(herdIndex: number): void {
    if (this.state !== AnimalState.Patrol) {
      return;
    }

    this.state = AnimalState.Follow;
    this.herdIndex = herdIndex;
    this.drawAnimal(); // Redraw with new state indicator
  }

  /**
   * Transition back to Patrol state
   */
  public stopFollowing(): void {
    if (this.state !== AnimalState.Follow) {
      return;
    }

    this.state = AnimalState.Patrol;
    this.herdIndex = -1;
    this.patrolTarget = this.generatePatrolTarget();
    this.patrolChangeTimer = 0;
    this.drawAnimal();
  }

  /**
   * Transition to Delivered state
   */
  public markAsDelivered(): void {
    this.state = AnimalState.Delivered;
    this._isActive = false; // Mark for removal
  }

  /**
   * Get current state
   */
  public getState(): AnimalState {
    return this.state;
  }

  /**
   * Check if animal is in Follow state
   */
  public isFollowing(): boolean {
    return this.state === AnimalState.Follow;
  }

  /**
   * Get herd index
   */
  public getHerdIndex(): number {
    return this.herdIndex;
  }

  /**
   * Set herd index (used when other animals are removed)
   */
  public setHerdIndex(index: number): void {
    this.herdIndex = index;
  }

  /**
   * Get unique ID for debugging
   */
  public getId(): string {
    return this.id;
  }
}