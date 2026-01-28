/**
 * Game Configuration Constants
 * Contains all game-wide constants and settings for the Herdsman game
 */

export const GameConfig = {
  // === Movement Speeds ===
  HERO_SPEED: 150, // Hero movement speed (pixels per second)
  ANIMAL_PATROL_SPEED: 50, // Animal speed when patrolling (pixels per second)
  ANIMAL_FOLLOW_SPEED: 80, // Animal speed when following hero (pixels per second)
  
  // === Distances & Radii ===
  FOLLOW_DISTANCE: 100, // Distance at which animals start following hero
  HERD_SPACING: 40, // Minimum distance animals maintain from each other in herd
  COLLECT_RADIUS: 50, // Radius for yard collection detection
  
  // === Limits ===
  MAX_HERD_SIZE: 5, // Maximum number of animals that can follow hero
  INITIAL_ANIMAL_COUNT: 8, // Number of animals spawned at game start
  MAX_TOTAL_ANIMALS: 15, // Maximum total animals that can exist
  
  // === Spawn System ===
  SPAWN_INTERVAL_MIN: 3000, // Minimum time between spawns (ms)
  SPAWN_INTERVAL_MAX: 7000, // Maximum time between spawns (ms)
  SPAWN_MARGIN: 50, // Minimum distance from screen edges for spawning
  
  // === Entity Sizes ===
  HERO_RADIUS: 20,
  ANIMAL_RADIUS: 15,
  YARD_RADIUS: 80,
  
  // === Colors ===
  BACKGROUND_COLOR: 0x2E7D32, // Green background (darker green)
  HERO_COLOR: 0xFF0000, // Red
  ANIMAL_COLOR: 0xFFFFFF, // White
  YARD_COLOR: 0xFFEB3B, // Yellow
  YARD_BORDER_COLOR: 0xFBC02D, // Darker yellow for border
  
  // === Patrol Behavior ===
  PATROL_CHANGE_DIRECTION_TIME: 2000, // Time before changing direction (ms)
  PATROL_MIN_DISTANCE: 100, // Minimum distance for patrol waypoints
  PATROL_MAX_DISTANCE: 200, // Maximum distance for patrol waypoints
  
  // === UI ===
  UI_PADDING: 20,
  UI_FONT_SIZE: 42,
  UI_FONT_FAMILY: 'Arial Black, Arial, sans-serif',
  UI_TEXT_COLOR: 0xFFFFFF,
  UI_BUTTON_COLOR: 0x4CAF50,
  UI_BUTTON_HOVER_COLOR: 0x66BB6A,
  UI_BUTTON_TEXT_COLOR: 0xFFFFFF,
  
  // === Animations ===
  SCORE_BOUNCE_SCALE: 1.3, // Scale multiplier for score bounce
  SCORE_BOUNCE_DURATION: 300, // Duration of bounce animation (ms)
  ANIMAL_SQUASH_AMOUNT: 0.15, // Amount of squash/stretch (0.0 - 1.0)
  
  // === Sound ===
  BG_MUSIC_VOLUME: 0.3, // Background music volume (0.0 - 1.0)
  SFX_VOLUME: 0.5, // Sound effects volume (0.0 - 1.0)
  
  // === Assets ===
  ASSETS: {
    SPINE_HERO: 'assets/spine/spineboy.json',
    SOUNDS: {
      BG_MUSIC: 'assets/sounds/bg_music.mp3',
      COLLECT: 'assets/sounds/collect.mp3',
      SCORE: 'assets/sounds/score.mp3',
    },
  },
  
  // === Default Canvas Size ===
  DEFAULT_WIDTH: 1024,
  DEFAULT_HEIGHT: 768,
} as const;

// Type for the config to ensure type safety
export type GameConfigType = typeof GameConfig;