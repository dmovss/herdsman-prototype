import * as PIXI from 'pixi.js';

/**
 * BaseEntity - Abstract base class for all game entities
 * Extends PIXI.Container to provide position, rotation, and hierarchy
 * 
 * Follows the Single Responsibility Principle:
 * - Manages lifecycle and update loop
 * - Provides common entity interface
 * - Handles basic physics properties (position, velocity)
 */
export abstract class BaseEntity extends PIXI.Container {
  protected _isActive: boolean = true;
  protected velocity: PIXI.Point;

  constructor() {
    super();
    this.velocity = new PIXI.Point(0, 0);
  }

  /**
   * Abstract update method - must be implemented by all entities
   * @param dt - Delta time in seconds since last frame
   */
  abstract update(dt: number): void;

  /**
   * Check if entity is active and should be updated
   */
  get isActive(): boolean {
    return this._isActive;
  }

  /**
   * Set entity active state
   */
  set isActive(value: boolean) {
    this._isActive = value;
  }

  /**
   * Get the entity's current velocity
   */
  public getVelocity(): PIXI.Point {
    return this.velocity;
  }

  /**
   * Set the entity's velocity
   */
  public setVelocity(x: number, y: number): void {
    this.velocity.set(x, y);
  }

  /**
   * Get distance to another entity
   */
  public distanceTo(other: BaseEntity): number {
    const dx = this.position.x - other.position.x;
    const dy = this.position.y - other.position.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get distance to a point
   */
  public distanceToPoint(x: number, y: number): number {
    const dx = this.position.x - x;
    const dy = this.position.y - y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Cleanup method called when entity is removed
   * Override this to add custom cleanup logic
   */
  public destroy(options?: PIXI.DestroyOptions | boolean): void {
    this._isActive = false;
    super.destroy(options);
  }
}