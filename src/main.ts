import { Game } from './core/Game';

/**
 * Main entry point for the Herdsman game
 * 
 * Initialization Flow:
 * 1. Wait for DOM to be ready
 * 2. Get game singleton instance
 * 3. Initialize PixiJS and game entities (async)
 * 4. Start game loop
 * 
 * Error Handling:
 * - Catches initialization errors
 * - Provides user feedback via console
 */
async function main() {
  console.log('🎮 Starting Herdsman game...');

  // Get or create game container
  const gameContainer = document.getElementById('game-container') || document.body;

  try {
    // Get game instance (singleton)
    const game = Game.getInstance();

    // Initialize the game (async in PixiJS v8)
    await game.initialize(gameContainer);
    console.log('✅ Game initialized');

    // Start the game loop
    game.start();
    console.log('✅ Game started');
    
    console.log('');
    console.log('🐑 Herdsman - How to Play:');
    console.log('1. Click anywhere to move the red hero');
    console.log('2. Get close to white animals to make them follow you');
    console.log('3. Lead them to the yellow yard to score points');
    console.log('4. Max 5 animals can follow you at once');
    console.log('5. New animals spawn over time');
    console.log('');
    console.log('Good luck, Herdsman! 🎯');

  } catch (error) {
    console.error('❌ Failed to initialize game:', error);
    
    // Display error to user
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(255, 0, 0, 0.9);
      color: white;
      padding: 20px;
      border-radius: 10px;
      font-family: Arial, sans-serif;
      text-align: center;
      z-index: 1000;
    `;
    errorDiv.innerHTML = `
      <h2>Failed to load game</h2>
      <p>${error instanceof Error ? error.message : 'Unknown error'}</p>
      <p>Please refresh the page or check the console for details.</p>
    `;
    document.body.appendChild(errorDiv);
  }
}

// Start the game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}