import * as PIXI from 'pixi.js';
import { BaseEntity } from './BaseEntity';
import { GameConfig } from '../config';

/**
 * Yard - Enhanced collection point with professional visuals
 * 
 * Responsibilities:
 * - Visual representation of collection area
 * - Collision detection with animals
 * - Animated visual effects
 * - Static position (no update logic needed)
 * 
 * Visual Enhancements:
 * - Layered graphics for depth
 * - Pulsing animation for attention
 * - Wooden fence aesthetic
 */
export class Yard extends BaseEntity {
  private graphics: PIXI.Graphics;
  private radius: number;
  private pulseTimer: number = 0;

  constructor(x: number, y: number) {
    super();

    this.position.set(x, y);
    this.radius = GameConfig.YARD_RADIUS;

    // Create visual representation
    this.graphics = new PIXI.Graphics();
    this.drawYard();
    this.addChild(this.graphics);
  }

  /**
   * Draw the yard with professional styling
   * 
   * Design:
   * - Multiple layers for depth
   * - Wooden fence posts around perimeter
   * - Hay/straw texture (suggested by color)
   * - Clear visual hierarchy
   */
  private drawYard(): void {
    this.graphics.clear();
    
    // Base ground (darker yellow for hay/straw)
    this.graphics.circle(0, 0, this.radius);
    this.graphics.fill({ color: 0xD4AF37, alpha: 0.6 }); // Golden hay color
    
    // Inner circle (lighter)
    this.graphics.circle(0, 0, this.radius * 0.8);
    this.graphics.fill({ color: GameConfig.YARD_COLOR, alpha: 0.4 });
    
    // Fence border (multiple rings for wooden look)
    for (let i = 0; i < 3; i++) {
      const ringRadius = this.radius - i * 3;
      this.graphics.circle(0, 0, ringRadius);
      this.graphics.stroke({ 
        color: i === 1 ? 0x8B4513 : GameConfig.YARD_BORDER_COLOR, // Brown for middle ring
        width: i === 1 ? 4 : 2,
        alpha: 0.8 - i * 0.2 
      });
    }
    
    // Draw fence posts around perimeter
    this.drawFencePosts();
    
    // Center indicator (target)
    this.graphics.circle(0, 0, 15);
    this.graphics.fill({ color: 0xFFFFFF, alpha: 0.3 });
    this.graphics.circle(0, 0, 8);
    this.graphics.fill({ color: GameConfig.YARD_BORDER_COLOR, alpha: 0.5 });
  }

  /**
   * Draw decorative fence posts around the perimeter
   */
  private drawFencePosts(): void {
    const postCount = 12;
    const postWidth = 8;
    const postHeight = 20;
    
    for (let i = 0; i < postCount; i++) {
      const angle = (i / postCount) * Math.PI * 2;
      const x = Math.cos(angle) * this.radius;
      const y = Math.sin(angle) * this.radius;
      
      // Draw wooden post
      this.graphics.rect(
        x - postWidth / 2,
        y - postHeight / 2,
        postWidth,
        postHeight
      );
      this.graphics.fill({ color: 0x8B4513, alpha: 0.7 }); // Saddle brown
      
      // Post highlight
      this.graphics.rect(
        x - postWidth / 2 + 1,
        y - postHeight / 2 + 1,
        2,
        postHeight - 2
      );
      this.graphics.fill({ color: 0xD2691E, alpha: 0.5 }); // Lighter brown highlight
    }
  }

  /**
   * Update with subtle pulsing animation
   * Makes the yard more noticeable and inviting
   */
  public update(dt: number): void {
    this.pulseTimer += dt;
    
    // Gentle pulsing effect (0.95 to 1.05 scale)
    const pulseScale = 1.0 + Math.sin(this.pulseTimer * 2) * 0.025;
    this.scale.set(pulseScale);
    
    // Rotate fence posts very slowly for subtle movement
    this.rotation += dt * 0.05;
  }

  /**
   * Check if a point is inside the yard
   */
  public containsPoint(x: number, y: number): boolean {
    const distance = this.distanceToPoint(x, y);
    return distance < this.radius;
  }

  /**
   * Get yard radius
   */
  public getRadius(): number {
    return this.radius;
  }
}