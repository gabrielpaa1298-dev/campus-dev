import Phaser from 'phaser';
import { ROOMS, roomById, type RoomId } from '../data/rooms';
import { bus } from '../lib/bus';
import { sfx } from '../lib/sound';
import { getState, savePos } from '../state/store';
import { TILE, T, buildTileset, buildProps, buildCharacter, buildNpc } from './textures';
import { buildGrid, roomRects, PROPS, MAP_W, MAP_H, MARGIN, ROOM_W, ROOM_H, GAP, roomAt } from './map';

interface Interactable { x: number; y: number; action: string; label: string; room: RoomId; sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite }
interface Light { x: number; y: number; r: number; color: number; a: number; room?: RoomId }

const SPEED = 165;
const DIRS = ['down', 'left', 'right', 'up'] as const;

export class CampusScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private interactables: Interactable[] = [];
  private lamps: Light[] = [];
  private night!: Phaser.GameObjects.RenderTexture;
  private prompt!: Phaser.GameObjects.Container;
  private promptText!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Image;
  private sparkles: Phaser.GameObjects.Image[] = [];
  private facing: (typeof DIRS)[number] = 'down';
  private currentRoom: RoomId | null = null;
  private near: Interactable | null = null;
  private target: { room: RoomId; actions: string[] } | null = null;
  private touchDir = { x: 0, y: 0 };
  private lastSave = 0;
  private modalOpen = false;
  private shadow!: Phaser.GameObjects.Image;
  private brush?: Phaser.GameObjects.Image;
  private glows: Phaser.GameObjects.Image[] = [];

  constructor() { super('campus'); }

  create() {
    buildTileset(this); buildProps(this); buildNpc(this);
    const s = getState();
    buildCharacter(this, 'hero', s.profile.appearance, s.profile.equipped);

    // ---- tilemap
    const map = this.make.tilemap({ data: buildGrid(), tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0)!;
    const layer = map.createLayer(0, tiles, 0, 0)!;
    const solid = [T.hedge, ...ROOMS.flatMap((_, i) => [T.wallTop(i), T.wallFace(i)])];
    layer.setCollision(solid);
    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);

    const statics = this.physics.add.staticGroup();
    const block = (x: number, y: number, w: number, h: number) => {
      const z = this.add.zone(x + w / 2, y + h / 2, w, h);
      statics.add(z);
    };

    // ---- exterior: árvores, bancos e postes
    for (let x = 0; x < MAP_W; x += 3) { this.add.image(x * TILE + 16, -6, 'tree').setOrigin(.5, 0).setDepth(-1); this.add.image(x * TILE + 32, (MAP_H - 2) * TILE - 6, 'tree').setOrigin(.5, 0).setDepth(MAP_H * TILE); }
    for (let y = 2; y < MAP_H; y += 3) { this.add.image(-8, y * TILE, 'tree').setOrigin(0, .5).setDepth(y * TILE); this.add.image((MAP_W - 2) * TILE - 8, y * TILE, 'tree').setOrigin(0, .5).setDepth(y * TILE); }
    const corridorH = [0, 1].map((i) => MARGIN + ROOM_H * (i + 1) + GAP * i); // y inicial de cada corredor horizontal
    const corridorV = [0, 1].map((i) => MARGIN + ROOM_W * (i + 1) + GAP * i);
    for (const cy of corridorH) for (const c of [0, 1, 2]) {
      const bx = (MARGIN + c * (ROOM_W + GAP) + 2) * TILE, by = (cy + 0.2) * TILE;
      this.add.image(bx, by, 'bench').setOrigin(0).setDepth(by + 36); block(bx, by + 4, 80, 24);
      const lx = (MARGIN + c * (ROOM_W + GAP) + 12) * TILE, ly = (cy + GAP - 1.6) * TILE;
      this.add.image(lx, ly, 'streetlamp').setOrigin(0, 0).setDepth(ly + 96); block(lx + 10, ly + 82, 12, 12);
      this.lamps.push({ x: lx + 16, y: ly + 12, r: 170, color: 0xffe08a, a: 0.95 });
    }
    for (const cx of corridorV) for (const r of [0, 1, 2]) {
      const px = (cx + 0.3) * TILE, py = (MARGIN + r * (ROOM_H + GAP) + 3) * TILE;
      this.add.image(px, py, 'plant').setOrigin(0).setDepth(py + 48); block(px + 6, py + 34, 20, 12);
    }

    // ---- salas: placas, mobília, luzes
    for (const r of roomRects) {
      const def = roomById(r.id);
      const ox = (r.x + 1) * TILE, oy = (r.y + 1) * TILE;
      for (const d of r.doors) {
        const label = this.add.text((d.x + 1 + 4.2) * TILE, (d.y + 0.5) * TILE, def.name, { fontFamily: 'Pixelify Sans, monospace', fontSize: '15px', color: '#fff', backgroundColor: '#1a1420cc', padding: { x: 6, y: 2 } }).setOrigin(0, .5).setDepth(9000).setResolution(2);
        label.setStroke(def.accent, 0);
      }
      this.lamps.push({ x: ox + 7 * TILE, y: oy + 4.5 * TILE, r: 230, color: def.light, a: 0.42, room: r.id });
      for (const p of PROPS[r.id]) {
        const x = ox + p.x * TILE, y = oy + p.y * TILE;
        const img = this.add.image(x, y, p.tex).setOrigin(0);
        const flat = p.tex === 'rug' || p.tex === 'window' || p.tex === 'clock';
        img.setDepth(flat ? 1 : y + img.height - 4);
        if (p.body) { const [bx, by, bw, bh] = p.body; block(x + bx * img.width, y + by * img.height, bw * img.width, bh * img.height); }
        if (p.light) this.lamps.push({ x: x + img.width / 2, y: y + 8, r: 140, color: def.light, a: 0.9, room: r.id });
        if (p.glow) {
          const g = this.add.image(x + img.width / 2, y + img.height / 2, 'light').setTint(def.light).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.18).setScale(0.45).setDepth(img.depth + 1);
          this.tweens.add({ targets: g, alpha: { from: 0.1, to: 0.26 }, duration: 1400 + Math.random() * 900, yoyo: true, repeat: -1 });
          this.lamps.push({ x: x + img.width / 2, y: y + img.height / 2, r: 80, color: def.light, a: 0.7, room: r.id });
        }
        if (p.tex === 'server') {
          const led = this.add.image(x, y, 'server_led').setOrigin(0).setDepth(img.depth + 1);
          this.tweens.add({ targets: led, alpha: { from: 1, to: 0.2 }, duration: 300 + Math.random() * 500, yoyo: true, repeat: -1 });
        }
        if (p.action) this.interactables.push({ x: x + img.width / 2, y: y + img.height, action: p.action, label: p.label ?? '', room: r.id, sprite: img });
      }
    }

    // brilho colorido das luzes (aparece conforme escurece)
    for (const l of this.lamps) if (l.a >= 0.9) {
      const g = this.add.image(l.x, l.y, 'light').setTint(l.color).setBlendMode(Phaser.BlendModes.ADD).setScale(l.r / 200).setDepth(9450).setAlpha(0);
      this.glows.push(g);
    }

    // ---- mentora Ada (NPC) no Laboratório de IA
    const ia = roomRects.find((r) => r.id === 'ia')!;
    const ada = this.add.sprite((ia.x + 1 + 6.9) * TILE, (ia.y + 1 + 5.6) * TILE, 'ada', 0).setOrigin(.5, 1);
    ada.setDepth(ada.y);
    this.add.image(ada.x, ada.y, 'shadow').setOrigin(.5, .6).setDepth(ada.y - 1);
    this.tweens.add({ targets: ada, y: ada.y - 2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    block(ada.x - 12, ada.y - 14, 24, 12);
    this.interactables.push({ x: ada.x, y: ada.y, action: 'mentor', label: 'Conversar com a mentora Ada', room: 'ia', sprite: ada });
    this.time.addEvent({ delay: 2600, loop: true, callback: () => ada.setFrame([0, 4, 8, 0][Math.floor(Math.random() * 4)]) });

    // ---- jogador
    const quarto = roomRects[0];
    const start = s.pos ?? { x: (quarto.x + 1 + 7) * TILE, y: (quarto.y + 1 + 6) * TILE };
    this.shadow = this.add.image(start.x, start.y, 'shadow').setOrigin(.5, .6);
    this.player = this.physics.add.sprite(start.x, start.y, 'hero', 0).setOrigin(.5, 1);
    this.player.body!.setSize(20, 12).setOffset(6, 34);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, layer);
    this.physics.add.collider(this.player, statics);
    this.makeAnims();

    // ---- câmera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE).startFollow(this.player, true, 0.12, 0.12).setRoundPixels(true);
    const fitZoom = () => cam.setZoom(Math.max(1, Math.min(2, Math.round((Math.min(this.scale.width / 1100, this.scale.height / 700)) * 4) / 4)));
    fitZoom(); this.scale.on('resize', fitZoom);
    cam.fadeIn(600, 10, 8, 16);

    // ---- UI do mundo
    this.promptText = this.add.text(0, 0, '', { fontFamily: 'Pixelify Sans, monospace', fontSize: '14px', color: '#fff' }).setOrigin(0, .5).setResolution(2);
    const key = this.add.text(0, 0, 'E', { fontFamily: 'Pixelify Sans, monospace', fontSize: '13px', color: '#1a1420', backgroundColor: '#ffd54a', padding: { x: 5, y: 1 } }).setOrigin(1, .5).setResolution(2);
    const bg = this.add.rectangle(0, 0, 10, 26, 0x1a1420, 0.88).setOrigin(0, .5).setStrokeStyle(1, 0xffd54a, .6);
    this.prompt = this.add.container(0, 0, [bg, key, this.promptText]).setDepth(9500).setVisible(false);
    this.arrow = this.add.image(0, 0, 'arrow').setDepth(9600).setVisible(false);
    this.night = this.add.renderTexture(0, 0, this.scale.width, this.scale.height).setOrigin(0).setScrollFactor(0).setDepth(9400);
    this.scale.on('resize', (sz: Phaser.Structs.Size) => this.night.resize(sz.width, sz.height));

    // ---- entrada
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE', false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => this.interact());
    kb.on('keydown-SPACE', () => this.interact());

    // ---- ponte com a interface React
    const offs = [
      bus.on('modal', (open: boolean) => { this.modalOpen = open; kb.enabled = !open; if (open) kb.resetKeys(); }),
      bus.on('target', (t: CampusScene['target']) => { this.target = t; this.refreshSparkles(); }),
      bus.on('appearance', () => { const st = getState(); buildCharacter(this, 'hero', st.profile.appearance, st.profile.equipped); this.player.setTexture('hero', 0); this.makeAnims(true); }),
      bus.on('teleport', (room: RoomId) => this.teleport(room)),
      bus.on('touch-dir', (d: { x: number; y: number }) => { this.touchDir = d; }),
      bus.on('touch-interact', () => this.interact()),
    ];
    this.events.once('shutdown', () => offs.forEach((o) => o()));
    bus.emit('scene-ready');
  }

  private makeAnims(rebuild = false) {
    DIRS.forEach((d, i) => {
      const key = `walk-${d}`;
      if (rebuild && this.anims.exists(key)) this.anims.remove(key);
      if (!this.anims.exists(key)) this.anims.create({ key, frames: [1, 2, 3, 0].map((f) => ({ key: 'hero', frame: i * 4 + f })), frameRate: 9, repeat: -1 });
    });
  }

  private teleport(room: RoomId) {
    const r = roomRects.find((x) => x.id === room)!;
    const d = r.doors[0];
    const x = (d.x + 1) * TILE, y = d.side === 'bottom' ? (d.y - 1) * TILE : (d.y + 3) * TILE;
    this.cameras.main.fadeOut(180, 10, 8, 16);
    this.cameras.main.once('camerafadeoutcomplete', () => { this.player.setPosition(x, y); this.cameras.main.fadeIn(260, 10, 8, 16); });
    sfx('door');
  }

  private interact() {
    if (this.modalOpen || !this.near) return;
    sfx('click');
    bus.emit('interact', { action: this.near.action, room: this.near.room });
  }

  private refreshSparkles() {
    this.sparkles.forEach((s) => s.destroy()); this.sparkles = [];
    if (!this.target) return;
    const seen = new Set<string>();
    for (const it of this.interactables) {
      if (it.room !== this.target.room || !this.target.actions.includes(it.action)) continue;
      const k = `${it.action}`; if (it.action === 'missions' && seen.has(k) && this.sparkles.length >= 3) continue; seen.add(k);
      const sp = this.add.image(it.x, it.y - (it.sprite.height ?? 32) - 6, 'sparkle').setDepth(9550);
      this.tweens.add({ targets: sp, y: sp.y - 6, alpha: { from: 1, to: 0.4 }, angle: 90, duration: 700, yoyo: true, repeat: -1 });
      this.sparkles.push(sp);
    }
  }

  /** próximo ponto do caminho até a sala-alvo, usando os corredores */
  private waypoint(): { x: number; y: number } | null {
    if (!this.target) return null;
    const tr = roomRects.find((r) => r.id === this.target!.room)!;
    const px = this.player.x / TILE, py = (this.player.y - 6) / TILE;
    if (this.currentRoom === tr.id) {
      let best: Interactable | null = null, bd = Infinity;
      for (const it of this.interactables) if (it.room === tr.id && this.target.actions.includes(it.action)) {
        const dd = Phaser.Math.Distance.Between(this.player.x, this.player.y, it.x, it.y); if (dd < bd) { bd = dd; best = it; }
      }
      return best && bd > 70 ? { x: best.x, y: best.y } : null;
    }
    if (this.currentRoom) { // sair pela porta mais adequada
      const cr = roomRects.find((r) => r.id === this.currentRoom)!;
      const door = cr.doors.reduce((a, b) => (Math.abs(b.y - tr.y) < Math.abs(a.y - tr.y) ? b : a));
      return { x: (door.x + 1) * TILE, y: (door.side === 'bottom' ? door.y + 1.5 : door.y - 0.5) * TILE };
    }
    const door = tr.doors.reduce((a, b) => (Math.abs(b.y - py) < Math.abs(a.y - py) ? b : a));
    const mat = { x: door.x + 1, y: door.side === 'bottom' ? door.y + 1.5 : door.y - 0.5 };
    const bandH = [0, 1].map((i) => MARGIN + ROOM_H * (i + 1) + GAP * i);
    const inBand = bandH.some((b) => py >= b - 0.5 && py <= b + GAP + 0.5 && mat.y >= b - 1 && mat.y <= b + GAP + 1);
    if (inBand) return { x: mat.x * TILE, y: mat.y * TILE };
    const vx = [0, 1].map((i) => MARGIN + ROOM_W * (i + 1) + GAP * i + GAP / 2);
    const nearV = vx.reduce((a, b) => (Math.abs(b - px) < Math.abs(a - px) ? b : a));
    if (Math.abs(px - nearV) < 1.2) return { x: nearV * TILE, y: mat.y * TILE };
    return { x: nearV * TILE, y: py * TILE };
  }

  update(time: number) {
    const k = this.keys;
    let vx = 0, vy = 0;
    if (!this.modalOpen) {
      if (k.A.isDown || k.LEFT.isDown) vx -= 1;
      if (k.D.isDown || k.RIGHT.isDown) vx += 1;
      if (k.W.isDown || k.UP.isDown) vy -= 1;
      if (k.S.isDown || k.DOWN.isDown) vy += 1;
      vx += this.touchDir.x; vy += this.touchDir.y;
    }
    const len = Math.hypot(vx, vy) || 1;
    this.player.setVelocity((vx / len) * SPEED * Math.min(1, Math.hypot(vx, vy)), (vy / len) * SPEED * Math.min(1, Math.hypot(vx, vy)));
    if (vx || vy) {
      this.facing = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
      this.player.anims.play(`walk-${this.facing}`, true);
    } else { this.player.anims.stop(); this.player.setFrame(DIRS.indexOf(this.facing) * 4); }
    this.player.setDepth(this.player.y);
    this.shadow.setPosition(this.player.x, this.player.y).setDepth(this.player.y - 1);

    // sala atual
    const room = roomAt(Math.floor(this.player.x / TILE), Math.floor((this.player.y - 4) / TILE))?.id ?? null;
    if (room !== this.currentRoom) { this.currentRoom = room; bus.emit('room', room); if (room) sfx('door'); }

    // objeto interativo mais próximo
    let best: Interactable | null = null, bd = 62;
    for (const it of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y - 10, it.x, it.y - 8);
      if (d < bd) { bd = d; best = it; }
    }
    this.near = best;
    if (best && !this.modalOpen) {
      this.promptText.setText(best.label);
      const w = this.promptText.width + 34;
      const bg = this.prompt.list[0] as Phaser.GameObjects.Rectangle;
      bg.setSize(w, 26).setPosition(-w / 2, 0);
      (this.prompt.list[1] as Phaser.GameObjects.Text).setPosition(-w / 2 + 22, 0);
      this.promptText.setPosition(-w / 2 + 28, 0);
      this.prompt.setPosition(best.x, best.y - best.sprite.height - 18).setVisible(true);
    } else this.prompt.setVisible(false);

    // seta-guia
    const wp = this.waypoint();
    if (wp && !this.modalOpen) {
      const ang = Phaser.Math.Angle.Between(this.player.x, this.player.y - 24, wp.x, wp.y);
      const r = 40 + Math.sin(time / 180) * 4;
      this.arrow.setVisible(true).setPosition(this.player.x + Math.cos(ang) * r, this.player.y - 24 + Math.sin(ang) * r).setRotation(ang - Math.PI / 2);
    } else this.arrow.setVisible(false);

    this.drawNight();

    if (time - this.lastSave > 3000) { this.lastSave = time; savePos(this.player.x, this.player.y); }
  }

  /** escuridão noturna com luzes "recortadas" (iluminação dinâmica) */
  private drawNight() {
    const mode = getState().settings.dayNight;
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    const N = 0.7;
    const dark = mode === 'day' ? 0 : mode === 'night' ? N : h >= 19 || h < 5.5 ? N : h >= 17.5 ? N * (h - 17.5) / 1.5 : h < 7 ? N * (7 - h) / 1.5 : 0;
    const rt = this.night;
    rt.clear();
    this.glows.forEach((g) => g.setAlpha(dark * 0.32));
    if (dark <= 0.01) return;
    const cam = this.cameras.main;
    rt.fill(0x0b0d24, dark);
    const view = cam.worldView;
    const brush = (this.brush ??= this.make.image({ key: 'light', add: false }).setOrigin(0.5).setPosition(0, 0));
    for (const l of this.lamps) {
      const x = (l.x - view.x) * cam.zoom, y = (l.y - view.y) * cam.zoom, r = l.r * cam.zoom;
      if (x < -r || y < -r || x > this.scale.width + r || y > this.scale.height + r) continue;
      brush.setScale(r / 128).setAlpha(l.a);
      rt.erase(brush, x, y);
    }
    brush.setScale((120 * cam.zoom) / 128).setAlpha(0.65);
    rt.erase(brush, (this.player.x - view.x) * cam.zoom, (this.player.y - 20 - view.y) * cam.zoom);
  }
}
