import './style.css';
import { Game } from './game';

window.addEventListener('DOMContentLoaded', async () => {
  const canvasContainer = document.getElementById('canvas-container');
  const uiRoot = document.getElementById('ui-root');

  if (!canvasContainer || !uiRoot) {
    console.error('Root containers not found');
    return;
  }

  const game = new Game(canvasContainer, uiRoot);
  await game.init();
});
