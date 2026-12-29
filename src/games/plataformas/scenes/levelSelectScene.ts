// Responsabilidad: elegir un nivel desbloqueado antes de empezar a jugar.

import { FONT } from '../config.js';
import { Scene } from '../../../engine/index.js';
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

    const cardWidth = 460;
    const cardHeight = 250;
    const gap = 48;
    const totalWidth = this.levels.length * cardWidth + (this.levels.length - 1) * gap;
    const cardY = 235;

    // Capa 1: fondo y título
    this.addLayer((ctx) => {
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('SELECCIONA NIVEL', this.width / 2, 150);
    });

    // Capa 2: tarjetas de cada nivel
    this.addLayer((ctx) => {
      ctx.textAlign = 'center';
      const firstX = (this.width - totalWidth) / 2;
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

    // Capa 3: instrucciones
    this.addLayer((ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.body;
      ctx.fillText(
        '← / → elegir · Enter jugar · Esc volver',
        this.width / 2,
        this.height - 100
      );
      ctx.fillText(
        'Completa el nivel anterior para desbloquear el siguiente',
        this.width / 2,
        this.height - 52
      );
    });
  }

  private get width(): number {
    return this.engine.viewportWidth;
  }

  private get height(): number {
    return this.engine.viewportHeight;
  }

  update(_dt: number): void {
    const input = this.engine.input;
    if (input.wasPressed('pause')) {
      this.onBack();
      return;
    }

    if (input.wasPressed('left')) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
    } else if (input.wasPressed('right')) {
      this.selectedIndex = Math.min(
        this.levels.length - 1,
        this.selectedIndex + 1
      );
    }

    if (input.wasPressed('start')) {
      if (this.selectedIndex <= this.highestUnlockedLevel) {
        this.onSelectLevel(this.selectedIndex);
      }
    }
  }
}
