import { Container, Graphics } from 'pixi.js';
import { OrbitConfig } from '../types';
import { polarToCartesian } from '../math';
import { Tower } from './Tower';

export interface OrbitSlot {
  id: string;
  orbitIndex: number;
  slotIndex: number;
  angleOffset: number;
  x: number;
  y: number;
  facingAngle: number;
  tower: Tower | null;
  hovered: boolean;
}

export class Orbit {
  public config: OrbitConfig;
  public currentAngle: number = 0;
  public slots: OrbitSlot[] = [];
  public container: Container;
  private ringGfx: Graphics;
  private slotsGfx: Graphics;

  constructor(config: OrbitConfig) {
    this.config = config;
    this.container = new Container();
    this.ringGfx = new Graphics();
    this.slotsGfx = new Graphics();
    this.container.addChild(this.ringGfx);
    this.container.addChild(this.slotsGfx);

    // Initialize slots
    for (let i = 0; i < config.slotCount; i++) {
      const angleOffset = (i / config.slotCount) * Math.PI * 2;
      this.slots.push({
        id: `slot_${config.index}_${i}`,
        orbitIndex: config.index,
        slotIndex: i,
        angleOffset,
        x: 0,
        y: 0,
        facingAngle: 0,
        tower: null,
        hovered: false
      });
    }
  }

  public update(dt: number, speedMultiplier: number, centerX: number, centerY: number) {
    // Rotate orbit
    const angularSpeed = this.config.baseAngularSpeed * speedMultiplier;
    this.currentAngle += angularSpeed * dt;
    this.currentAngle = this.currentAngle % (Math.PI * 2);

    // Update slot positions and towers
    for (const slot of this.slots) {
      const slotAngle = this.currentAngle + slot.angleOffset;
      const pos = polarToCartesian(centerX, centerY, this.config.radius, slotAngle);
      slot.x = pos.x;
      slot.y = pos.y;
      // Facing angle points outward from the base station
      slot.facingAngle = slotAngle;

      if (slot.tower) {
        slot.tower.updatePosition(slot.x, slot.y, slot.facingAngle);
      }
    }
  }

  public render(centerX: number, centerY: number, selectedSlotId: string | null) {
    // Draw orbit path ring
    this.ringGfx.clear();
    
    // Outer glow / faint ring
    this.ringGfx.circle(centerX, centerY, this.config.radius)
      .stroke({ color: this.config.color, width: 1.5, alpha: 0.35 });

    // Draw directional orbit ticks/markers to show rotation
    const tickCount = 16;
    for (let i = 0; i < tickCount; i++) {
      const tAngle = this.currentAngle + (i / tickCount) * Math.PI * 2;
      const markerPos = polarToCartesian(centerX, centerY, this.config.radius, tAngle);
      const isLead = (i % 4 === 0);
      this.ringGfx.circle(markerPos.x, markerPos.y, isLead ? 2.5 : 1.2)
        .fill({ color: this.config.color, alpha: isLead ? 0.7 : 0.3 });
    }

    // Draw slot anchors
    this.slotsGfx.clear();
    for (const slot of this.slots) {
      const isSelected = selectedSlotId === slot.id;
      const hasTower = slot.tower !== null;

      if (!hasTower) {
        // Empty slot platform anchor
        const radius = isSelected ? 12 : 9;
        const color = isSelected ? 0xFFFFFF : (slot.hovered ? 0x00FFCC : this.config.color);
        const alpha = isSelected ? 0.9 : (slot.hovered ? 0.75 : 0.4);

        // Slot circle
        this.slotsGfx.circle(slot.x, slot.y, radius)
          .stroke({ color, width: isSelected ? 2.5 : 1.5, alpha });
        this.slotsGfx.circle(slot.x, slot.y, radius * 0.45)
          .fill({ color, alpha: alpha * 0.5 });

        // Build plus symbol on hover/selected
        if (slot.hovered || isSelected) {
          const cross = 4;
          this.slotsGfx.moveTo(slot.x - cross, slot.y).lineTo(slot.x + cross, slot.y)
            .stroke({ color: 0xFFFFFF, width: 1.5, alpha: 0.95 });
          this.slotsGfx.moveTo(slot.x, slot.y - cross).lineTo(slot.x, slot.y + cross)
            .stroke({ color: 0xFFFFFF, width: 1.5, alpha: 0.95 });
        }

        // Direction pointer arrow
        const ptrLen = radius + 5;
        const px = slot.x + Math.cos(slot.facingAngle) * ptrLen;
        const py = slot.y + Math.sin(slot.facingAngle) * ptrLen;
        this.slotsGfx.moveTo(slot.x, slot.y).lineTo(px, py)
          .stroke({ color, width: 1.2, alpha: alpha * 0.6 });
      } else {
        // Tower mounted anchor
        if (isSelected) {
          this.slotsGfx.circle(slot.x, slot.y, 20)
            .stroke({ color: 0xFFFFFF, width: 2, alpha: 0.8 });
        }
      }
    }
  }

  public getSlotAt(x: number, y: number, hitRadius: number = 18): OrbitSlot | null {
    for (const slot of this.slots) {
      const dx = slot.x - x;
      const dy = slot.y - y;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return slot;
      }
    }
    return null;
  }
}
