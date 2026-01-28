import * as PIXI from 'pixi.js';
import { BaseEntity } from './BaseEntity';
import { GameConfig } from '../config';

/**
 * Hero - Player-controlled character with click-to-move behavior
 * Uses constant speed movement with linear interpolation
 */
export class Hero extends BaseEntity {
  private graphics: PIXI.Graphics;
  private targetPosition: PIXI.Point | null = null;
  private speed: number;

  constructor(x: number, y: number) {
    super();

    this.position.set(x, y);
    this.speed = GameConfig.HERO_SPEED;

    this.graphics = new PIXI.Graphics();
    this.drawHero();
    this.addChild(this.graphics);
  }

  private drawHero(): void {
    this.graphics.clear();
    
    // Red circle body
    this.graphics.circle(0, 0, GameConfig.HERO_RADIUS);
    this.graphics.fill({ color: GameConfig.HERO_COLOR, alpha: 1.0 });
    
    // White border
    this.graphics.circle(0, 0, GameConfig.HERO_RADIUS);
    this.graphics.stroke({ color: 0xFFFFFF, width: 2 });
    
    // Direction indicator
    this.graphics.circle(GameConfig.HERO_RADIUS * 0.5, 0, 4);
    this.graphics.fill({ color: 0xFFFFFF, alpha: 1.0 });
  }

  public setTargetPosition(x: number, y: number): void {
    this.targetPosition = new PIXI.Point(x, y);
  }

  public isMoving(): boolean {
    return this.targetPosition !== null;
  }

  /**
   * Move toward target using constant speed and lerp
   * Stops when within 2 pixels of target to avoid jitter
   */
  public update(dt: number): void {
    if (!this.targetPosition) {
      return;
    }

    const dx = this.targetPosition.x - this.position.x;
    const dy = this.targetPosition.y - this.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Reached target
    if (distance < 2) {
      this.targetPosition = null;
      this.velocity.set(0, 0);
      return;
    }

    const moveDistance = this.speed * dt;

    // Prevent overshoot
    if (moveDistance >= distance) {
      this.position.set(this.targetPosition.x, this.targetPosition.y);
      this.targetPosition = null;
      this.velocity.set(0, 0);
      return;
    }

    // Normalize direction and move
    const dirX = dx / distance;
    const dirY = dy / distance;

    this.velocity.set(dirX * this.speed, dirY * this.speed);
    this.position.x += dirX * moveDistance;
    this.position.y += dirY * moveDistance;

    // Face movement direction
    this.rotation = Math.atan2(dy, dx);
  }

  public getCollectionRadius(): number {
    return GameConfig.FOLLOW_DISTANCE;
  }
}