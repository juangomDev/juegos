// Responsabilidad: elegir un nivel desbloqueado antes de empezar a jugar.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';
import type { KeyboardState } from '../input/keyboard.js';
import type { LevelDefinition } from '../world/levelData.js';

export class LevelSelectScene extends Scene {
  levels: readonly LevelDefinition[];
  highestUnlockedLevel: number;
  onSelectLevel: (index: number) => void;
  onBack: () => void;
  selectedIndex: number;

  constructor({
    levels,
    highestUnlockedLevel,
    onSelectLevel,
    onBack,
  }: {
    levels: readonly LevelDefinition[];
    highestUnlockedLevel: number;
    onSelectLevel: (index: number) => void;
    onBack: () => void;
  }) {
    super({ blocking: true });
    this.levels = levels;
    this.highestUnlockedLevel = highestUnlockedLevel;
    this.onSelectLevel = onSelectLevel;
    this.onBack = onBack;
    this.selectedIndex = Math.min(
      highestUnlockedLevel,
      this.levels.length - 1
    );

    // Métricas compartidas por las capas de tarjetas y textos
    const cardWidth = 460;
    const cardHeight = 250;
    const gap = 48;
    const totalWidth = this.levels.length * cardWidth + (this.levels.length - 1) * gap;
    const firstX = (WIDTH - totalWidth) / 2;
    const cardY = 235;

    // Capa 1: fondo y título
    this.addLayer((ctx) => {
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('SELECCIONA NIVEL', WIDTH / 2, 150);
    });

    // Capa 2: tarjetas de cada nivel (caja, borde y estados)
    this.addLayer((ctx) => {
      ctx.textAlign = 'center';
      this.levels.forEach((level, index) => {
        const x = firstX + index * (cardWidth + gap);
        const unlocked = index <= this.highestUnlockedLevel;
        const selected = index === this.selectedIndex;

        ctx.fillStyle = unlocked ? '#293845' : '#242434';
        ctx.fillRect(x, cardY, cardWidth, cardHeight);
        ctx.strokeStyle = selected ? '#ffd166' : '#c5c6d0';
        ctx.lineWidth = selected ? 6 : 3;
        ctx.strokeRect(x, cardY, cardWidth, cardHeight);

        ctx.fillStyle = unlocked ? '#ffffff' : '#9292a0';
        ctx.font = FONT.title;
        ctx.fillText(`Nivel ${index + 1}`, x + cardWidth / 2, cardY + 88);

        ctx.font = FONT.body;
        ctx.fillText(level.name, x + cardWidth / 2, cardY + 145);
        ctx.fillText(
          unlocked ? 'Disponible' : 'Bloqueado',
          x + cardWidth / 2,
          cardY + 198
        );
      });
    });

    // Capa 3: instrucciones de abajo
    this.addLayer((ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.body;
      ctx.fillText(
        '← / → elegir · Enter jugar · Esc volver',
        WIDTH / 2,
        HEIGHT - 100
      );
      ctx.fillText(
        'Completa el nivel anterior para desbloquear el siguiente',
        WIDTH / 2,
        HEIGHT - 52
      );
    });
  }

  update(keyboard: KeyboardState): void {
    if (keyboard.pausePressed) {
      keyboard.pausePressed = false;
      this.onBack();
      return;
    }

    if (keyboard.leftPressed) {
      keyboard.leftPressed = false;
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
    } else if (keyboard.rightPressed) {
      keyboard.rightPressed = false;
      this.selectedIndex = Math.min(
        this.levels.length - 1,
        this.selectedIndex + 1
      );
    }

    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      if (this.selectedIndex <= this.highestUnlockedLevel) {
        this.onSelectLevel(this.selectedIndex);
      }
    }
  }
}
