import { Container, Graphics, Text, TextStyle } from 'pixi.js';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  radius: number;
  alpha: number;
  lifetime: number;
  maxLifetime: number;
}

interface FloatingText {
  text: Text;
  x: number;
  y: number;
  vy: number;
  lifetime: number;
  maxLifetime: number;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  baseAlpha: number;
  speed: number;
  twinkleSpeed: number;
}

export class ParticleSystem {
  public container: Container;
  public bgContainer: Container;
  private particlesGfx: Graphics;
  private starsGfx: Graphics;
  private textContainer: Container;

  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private stars: Star[] = [];

  constructor(width: number, height: number) {
    this.container = new Container();
    this.bgContainer = new Container();

    this.starsGfx = new Graphics();
    this.bgContainer.addChild(this.starsGfx);

    this.particlesGfx = new Graphics();
    this.textContainer = new Container();
    this.container.addChild(this.particlesGfx);
    this.container.addChild(this.textContainer);

    this.initStars(width, height);
  }

  public initStars(width: number, height: number) {
    this.stars = [];
    const count = 150;
    for (let i = 0; i < count; i++) {
      const baseAlpha = 0.2 + Math.random() * 0.7;
      this.stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() > 0.85 ? 1.8 : (Math.random() > 0.5 ? 1.2 : 0.8),
        alpha: baseAlpha,
        baseAlpha,
        speed: 2 + Math.random() * 6,
        twinkleSpeed: 1 + Math.random() * 3
      });
    }
  }

  public resize(width: number, height: number) {
    this.initStars(width, height);
  }

  public createExplosion(x: number, y: number, color: number, count: number = 16) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      const lifetime = 0.3 + Math.random() * 0.45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        radius: 1.5 + Math.random() * 2.5,
        alpha: 1,
        lifetime,
        maxLifetime: lifetime
      });
    }
  }

  public createMuzzleSpark(x: number, y: number, angle: number, color: number) {
    for (let i = 0; i < 6; i++) {
      const spread = (Math.random() - 0.5) * 0.6;
      const speed = 70 + Math.random() * 90;
      const lifetime = 0.12 + Math.random() * 0.1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed,
        color,
        radius: 1.2 + Math.random() * 1.5,
        alpha: 1,
        lifetime,
        maxLifetime: lifetime
      });
    }
  }

  public createTrail(x: number, y: number, color: number, count: number = 1) {
    for (let i = 0; i < count; i++) {
      const lifetime = 0.15 + Math.random() * 0.1;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        color,
        radius: 1.5 + Math.random() * 1.5,
        alpha: 0.8,
        lifetime,
        maxLifetime: lifetime
      });
    }
  }

  public showFloatingText(x: number, y: number, msg: string, color: string = '#FFD700', fontSize: number = 14) {
    const style = new TextStyle({
      fontFamily: 'monospace, "Courier New", sans-serif',
      fontSize,
      fontWeight: 'bold',
      fill: color,
      stroke: { color: '#000000', width: 3 }
    });
    const text = new Text({ text: msg, style });
    text.anchor.set(0.5);
    text.position.set(x, y);
    this.textContainer.addChild(text);

    this.floatingTexts.push({
      text,
      x,
      y,
      vy: -35,
      lifetime: 0.8,
      maxLifetime: 0.8
    });
  }

  public update(dt: number, width: number, height: number) {
    // 1. Update Stars
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > height) {
        star.y = 0;
        star.x = Math.random() * width;
      }
      star.alpha = star.baseAlpha + Math.sin(Date.now() * 0.003 * star.twinkleSpeed) * 0.2;
    }

    // 2. Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.lifetime -= dt;
      if (p.lifetime <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.alpha = p.lifetime / p.maxLifetime;
    }

    // 3. Update Floating Texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.lifetime -= dt;
      if (ft.lifetime <= 0) {
        this.textContainer.removeChild(ft.text);
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.text.position.set(ft.x, ft.y);
      ft.text.alpha = Math.min(1, ft.lifetime / (ft.maxLifetime * 0.6));
    }
  }

  public render() {
    // Render Stars
    this.starsGfx.clear();
    for (const star of this.stars) {
      this.starsGfx.circle(star.x, star.y, star.radius)
        .fill({ color: 0xFFFFFF, alpha: Math.max(0.1, star.alpha) });
    }

    // Render Particles
    this.particlesGfx.clear();
    for (const p of this.particles) {
      this.particlesGfx.circle(p.x, p.y, p.radius)
        .fill({ color: p.color, alpha: p.alpha });
    }
  }

  public clear() {
    this.particles = [];
    for (const ft of this.floatingTexts) {
      this.textContainer.removeChild(ft.text);
      ft.text.destroy();
    }
    this.floatingTexts = [];
    this.particlesGfx.clear();
  }
}
