// Game entities. Every entity has x,y,w,h (hitbox), update(g) and draw(g,ctx)
// where g is the Game instance.

import { GRAVITY, MAX_FALL, PLAYER, TILE, WORLDS, CREATURES } from './constants.js';
import { getSuit } from './animalSkins.js';

const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function drawSprite(ctx, img, x, y, flip = false) {
  x = Math.round(x); y = Math.round(y);
  if (flip) {
    ctx.save();
    ctx.translate(x + img.width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, x, y);
  }
}

// ---------------------------------------------------------------- Player ---
export class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = PLAYER.W; this.h = PLAYER.H;
    this.vx = 0; this.vy = 0;
    this.face = 1;
    this.onGround = false;
    this.coyote = 0; this.jbuf = 0;
    this.big = false;
    this.hasIndex = false; this.hasMCP = false;
    // creature powers (pure buffs, ids from CREATURES). Not part of the
    // damage chain: hits never strip them, only death (and level restart).
    this.powers = new Set();
    // animal suit: cosmetic look of the LAST creature power grabbed (null =
    // normal character). Powers still stack as buffs; only the look follows.
    this.outfit = null;
    this.airJumps = 0; this.flutters = 0; this.varJump = false;
    this.wjT = 0; // wall-jump trail animation timer
    this.flutterT = 0; // hummingbird wing-blur burst after a flutter
    this.airJumpT = 0; // kangaroo ring burst after an air jump
    this.charging = false; this.sliding = false; this.diving = false; this.gliding = false;
    this.inv = 0; this.shootCd = 0;
    this.dead = false; this.deadT = 0;
    this.anim = 0;
    this.squash = 0;
    this.climbing = false; // riding a data cable
    this.frozen = false; // warps / level clear
  }

  update(g) {
    if (this.dead) {
      this.deadT++;
      this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
      this.y += this.vy;
      return;
    }
    if (this.frozen) return;
    const inp = g.app.input;
    const P = this.powers;
    let maxSpd = this.hasIndex ? PLAYER.MAX_INDEX : PLAYER.MAX_WALK;
    if (P.has('cheetah')) maxSpd = PLAYER.MAX_CHEETAH;
    const acc = this.onGround ? PLAYER.ACCEL : PLAYER.AIR_ACCEL;
    // rhino charge / turtle shell-slide: hold DOWN (charge needs a direction)
    this.charging = P.has('rhino') && this.onGround && inp.held.down
      && (inp.held.left || inp.held.right);
    this.sliding = !this.charging && P.has('turtle') && this.onGround && inp.held.down
      && Math.abs(this.vx) > 0.6;
    if (this.charging) {
      const dir = inp.held.left ? -1 : 1;
      this.face = dir;
      this.vx = dir * PLAYER.CHARGE_SPD;
    }
    else if (inp.held.left) { this.vx = Math.max(this.vx - acc, -maxSpd); this.face = -1; }
    else if (inp.held.right) { this.vx = Math.min(this.vx + acc, maxSpd); this.face = 1; }
    else if (this.onGround) { this.vx *= PLAYER.FRICTION; if (Math.abs(this.vx) < 0.05) this.vx = 0; }

    // climbing data cables: grab on with Up/Down, ride with held Up/Down.
    // ArrowUp also emits "jump", so only a dedicated jump key leaps off.
    const onCable = g.climbAt(this);
    if (!onCable) this.climbing = false;
    else if (inp.pressed.up || inp.pressed.down) this.climbing = true;
    if (this.climbing && inp.pressed.jump && !inp.pressed.up) {
      this.climbing = false;
      this.vy = PLAYER.JUMP_V * 0.72;
      this.coyote = 0; this.jbuf = 0;
      g.app.audio.jump();
    }

    if (!this.climbing) {
      const jumpV = P.has('frog') ? PLAYER.JUMP_V_FROG
        : this.hasIndex ? PLAYER.JUMP_V_INDEX : PLAYER.JUMP_V;
      // variable jump height: release to cut — checked BEFORE new jumps so a
      // jump fired this frame keeps its full velocity
      if (this.varJump && !inp.held.jump && this.vy < -2.4) this.vy = -2.4;
      if (inp.pressed.jump) this.jbuf = PLAYER.JBUF;
      if (this.jbuf > 0 && this.coyote > 0) {
        this.vy = jumpV;
        this.coyote = 0; this.jbuf = 0;
        this.varJump = true; // variable jump height (release to cut)
        g.app.audio.jump();
      } else if (this.jbuf > 0 && !this.onGround) {
        // mid-air creature assists — one per jump press
        if (P.has('kangaroo') && this.airJumps > 0) {
          this.vy = jumpV * 0.92; this.airJumps--; this.jbuf = 0;
          this.varJump = true;
          this.airJumpT = 16; // brief ring burst — the FX marks the jump used
          g.app.audio.jump();
        } else if (P.has('hummingbird') && this.flutters < PLAYER.FLUTTER_MAX) {
          this.vy = PLAYER.FLUTTER_VY; this.flutters++; this.jbuf = 0;
          this.varJump = false;
          this.flutterT = 14; // wing-blur only right after the flutter
          g.spark(this.x + this.w / 2, this.y + this.h, '#22d3ee', 3);
        } else if (P.has('squirrel')) {
          const wd = this.wallSide(g);
          if (wd) {
            this.vy = PLAYER.WALL_JUMP_V;
            this.vx = -wd * PLAYER.WALL_JUMP_VX;
            this.face = -wd; this.jbuf = 0;
            this.varJump = false;
            this.wjT = 12;
            g.dust(this.x + (wd < 0 ? 0 : this.w), this.y + this.h / 2, 3);
          }
        }
      }
      if (this.jbuf > 0) this.jbuf--;
      // eagle: press DOWN mid-air to commit to a dive-bomb swoop
      if (P.has('eagle') && inp.pressed.down && !this.onGround && !this.diving) {
        this.diving = true;
        g.app.audio.shoot();
      }
      if (this.diving) { this.vy = PLAYER.DIVE_VY; this.gliding = false; }
    }

    const vyBefore = this.vy;
    const wasGround = this.onGround;
    if (this.climbing) {
      const cs = PLAYER.CLIMB_SPD;
      this.vy = (inp.held.down ? cs : 0) - (inp.held.up ? cs : 0);
      if (!inp.held.left && !inp.held.right) {
        this.vx = 0; // settle onto the cable's column
        const cc = (Math.floor((this.x + this.w / 2) / TILE) + 0.5) * TILE - (this.x + this.w / 2);
        if (Math.abs(cc) > 0.4) this.x += Math.sign(cc) * Math.min(0.8, Math.abs(cc));
      }
      this.anim += 3;
    } else {
      this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
      // owl: hold JUMP while falling for a slow, steerable glide
      this.gliding = P.has('owl') && !this.onGround && !this.diving
        && this.vy > PLAYER.GLIDE_FALL && inp.held.jump;
      if (this.gliding) this.vy = PLAYER.GLIDE_FALL;
      // eagle dive outruns terminal velocity — re-assert after gravity clamps
      if (this.diving) this.vy = PLAYER.DIVE_VY;
    }
    g.moveEntity(this, true);
    this.coyote = this.climbing ? 0 : (this.onGround ? PLAYER.COYOTE : Math.max(0, this.coyote - 1));

    // fresh airtime: kangaroo regains its jump, hummingbird its flutters.
    // Kept topped up while grounded (a spawn that starts grounded never sees
    // the landing transition).
    if (this.onGround) {
      this.airJumps = P.has('kangaroo') ? 1 : 0;
      this.flutters = 0;
      if (!wasGround) { this.diving = false; this.gliding = false; }
    }

    // game feel: landing squash + dust, run dust
    if (!wasGround && this.onGround && vyBefore > 3.4) {
      this.squash = 8;
      g.dust(this.x + this.w / 2, this.y + this.h, 4);
    }
    if (this.squash > 0) this.squash--;
    if (this.wjT > 0) this.wjT--;
    if (this.flutterT > 0) this.flutterT--;
    if (this.airJumpT > 0) this.airJumpT--;
    if (this.onGround && Math.abs(this.vx) > 1.2 && g.frame % 9 === 0) {
      g.dust(this.x + this.w / 2 - this.face * 6, this.y + this.h, 1);
    }
    // animal-suit motion trail: streaks spawn in world space at the heels and
    // stay there, so they visibly trail behind while running — denser and
    // longer for the "hot" moves (charge, shell-slide, cheetah sprint)
    if (this.outfit && this.onGround) {
      const spd = Math.abs(this.vx);
      const hot = this.charging || this.sliding
        || (this.outfit === 'cheetah' && spd > PLAYER.MAX_WALK);
      if (spd > (hot ? 0.8 : 1.5) && g.frame % (hot ? 2 : 4) === 0) {
        g.streak(this.x + this.w / 2 - this.face * (this.w / 2 + 1),
          this.y + this.h - 2, -this.face, CREATURES[this.outfit].color,
          3 + spd * (hot ? 2.2 : 1.2), hot ? 16 : 12);
      }
    }

    if (this.shootCd > 0) this.shootCd--;
    if (this.hasMCP && inp.pressed.fire && this.shootCd === 0 && g.bolts.length < 2) {
      g.bolts.push(new Bolt(this.x + this.w / 2, this.y + 4, this.face));
      this.shootCd = 16;
      g.app.audio.shoot();
    } else if (!this.hasMCP && P.has('lion') && inp.pressed.fire && this.shootCd === 0) {
      // lion roar: radial burst — pops nearby foes, no MCP required
      this.shootCd = PLAYER.ROAR_CD;
      g.roar(this);
    }
    if (this.inv > 0) this.inv--;
    this.anim += Math.abs(this.vx) * 0.6;
  }

  // Which side is a wall on? -1 left, 1 right, 0 neither (squirrel wall jumps)
  wallSide(g) {
    if (this.onGround) return 0;
    const y0 = Math.floor(this.y / TILE), y1 = Math.floor((this.y + this.h - 1) / TILE);
    const lx = Math.floor((this.x - 1) / TILE), rx = Math.floor((this.x + this.w) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      if (g.solidAt(lx, ty)) return -1;
      if (g.solidAt(rx, ty)) return 1;
    }
    return 0;
  }

  grow(g) {
    if (this.big) return false;
    this.big = true;
    this.y -= 2; this.h = 15;
    return true;
  }

  shrink() {
    if (!this.big) return;
    this.big = false;
    this.y += 2; this.h = PLAYER.H;
  }

  hurt(g) {
    if (this.inv > 0 || this.dead || this.frozen) return;
    if (this.hasMCP) {
      this.hasMCP = false; this.inv = PLAYER.INVULN;
      g.app.audio.hurt();
      g.floatText(this.x, this.y - 12, 'MCP DISCONNECTED', '#a78bfa');
    } else if (this.hasIndex) {
      this.hasIndex = false; this.inv = PLAYER.INVULN;
      g.app.audio.hurt();
      g.floatText(this.x, this.y - 12, 'INDEX DROPPED', '#fde047');
    } else if (this.big) {
      this.shrink();
      this.inv = PLAYER.INVULN;
      g.app.audio.hurt();
      g.floatText(this.x, this.y - 12, 'DOWNSCALED...', '#34d399');
    } else {
      this.die(g);
    }
  }

  die(g) {
    if (this.dead) return;
    this.dead = true; this.deadT = 0;
    this.vy = -6; this.vx = 0;
    this.outfit = null; // ROLLBACK strips the animal suit with the powers
    g.app.audio.die();
    g.floatText(this.x, this.y - 14, 'ROLLBACK...', '#ef4444');
    g.app.onPlayerDead();
  }

  draw(g, ctx) {
    if (this.inv > 0 && this.inv % 6 < 3 && !this.dead) return;
    let S = g.app.sprites.player;
    if (this.outfit && !this.dead) S = getSuit(S, this.outfit); // animal costume
    const runs = S.run || [S.run1, S.run2]; // sheet kids cycle 6, pixel heroes 2
    let img = S.idle;
    if (this.dead) img = S.sad || S.jump;
    else if (this.climbing) img = runs[Math.floor(this.anim / 6) % runs.length];
    else if (!this.onGround) img = this.vy > 1 && S.fall ? S.fall : S.jump;
    else if (Math.abs(this.vx) > 0.3) img = runs[Math.floor(this.anim / 4) % runs.length];
    // sheet-based kids are bottom-anchored and scaled (set.k); the pixel
    // protagonists keep their original 16×16 foot offset
    const kid = S.k !== undefined;
    const dw = kid ? img.width * S.k : 16;
    const dh = kid ? img.height * S.k : 14;
    const dx = this.x + this.w / 2 - dw / 2;
    const dy = this.y + this.h - dh;
    if (this.powers.size) this.drawPowerFx(g, ctx, dx, dy, dw, dh);
    if (this.hasIndex) {
      // static aura (no pulse — nothing animates while the player stands still)
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(dx) - 1, Math.round(dy), Math.round(dw) + 2, Math.round(dh));
      ctx.restore();
    }
    // squash on landing, stretch while rising; bigger when scaled up
    const base = this.big ? 1.3 : 1;
    let sx = base, sy = base;
    if (this.squash > 0) { const k = this.squash / 8; sx = base * (1 + 0.3 * k); sy = base * (1 - 0.35 * k); }
    else if (!this.onGround && this.vy < -2.5) { sx = base * 0.85; sy = base * 1.12; }
    ctx.save();
    ctx.imageSmoothingEnabled = kid; // cartoon downscale wants smoothing
    ctx.translate(Math.round(this.x + this.w / 2), Math.round(this.y + this.h));
    ctx.scale(this.face < 0 ? -sx : sx, sy);
    if (kid) ctx.drawImage(img, -dw / 2, -dh, dw, dh);
    else ctx.drawImage(img, -8, -14);
    ctx.restore();
    if (this.hasMCP) {
      const a = g.frame / 9;
      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(Math.round(dx + dw / 2 + Math.cos(a) * dw * 0.7),
        Math.round(dy + dh * 0.45 + Math.sin(a) * dh * 0.4), 2, 2);
    }
  }

  // Per-power animated effects, all driven by g.frame — and ALL gated to the
  // moment the power is actually being used (standing still shows nothing):
  // glide wings beat, the shell spins, dive wings sweep, flutters/air jumps
  // emit a brief burst. Passive looks live in the animal suit instead
  // (animalSkins.js), and motion trails are world-space streaks (g.streak).
  drawPowerFx(g, ctx, dx, dy, dw, dh) {
    const P = this.powers;
    const f = g.frame;
    const col = id => CREATURES[id].color;
    const cx = dx + dw / 2;
    // owl: wings beat while gliding
    if (P.has('owl') && this.gliding) {
      const flap = Math.sin(f / 4) * 3;
      ctx.save();
      ctx.fillStyle = col('owl');
      ctx.globalAlpha = 0.85;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 3, dy + dh * 0.35);
        ctx.lineTo(cx + s * 9, dy + dh * 0.25 + flap);
        ctx.lineTo(cx + s * 2, dy + dh * 0.55);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    // eagle: swept wings + upward air wash while dive-bombing
    if (P.has('eagle') && this.diving) {
      ctx.save();
      ctx.fillStyle = col('eagle');
      ctx.globalAlpha = 0.85;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 3, dy + dh * 0.3);
        ctx.lineTo(cx + s * 8, dy - 3);
        ctx.lineTo(cx + s * 2, dy + dh * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = col('eagle');
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) {
        const lx = dx + dw * (0.2 + i * 0.3);
        const ly = dy - 2 - ((f * 3 + i * 7) % 9);
        ctx.beginPath();
        ctx.moveTo(lx, ly + 6);
        ctx.lineTo(lx, ly);
        ctx.stroke();
      }
      ctx.restore();
    }
    // hummingbird: wing-blur flicker for a moment right after each flutter
    if (P.has('hummingbird') && this.flutterT > 0) {
      const k = this.flutterT / 14;
      ctx.save();
      ctx.strokeStyle = col('hummingbird');
      ctx.globalAlpha = (0.4 + 0.3 * Math.abs(Math.sin(f * 0.9))) * k;
      ctx.beginPath();
      ctx.arc(cx - this.face * 4, dy + 3, 2.5 + Math.abs(Math.sin(f * 0.9)) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // kangaroo: quick expanding ring burst right after an air jump is spent
    if (P.has('kangaroo') && this.airJumpT > 0) {
      const k = 1 - this.airJumpT / 16;
      ctx.save();
      ctx.strokeStyle = col('kangaroo');
      ctx.globalAlpha = 0.6 * (1 - k);
      ctx.beginPath();
      ctx.ellipse(cx, dy + dh + 2, 3 + k * 7, 1.5 + k * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // frog: kick dashes off the heels on the way up
    if (P.has('frog') && !this.onGround && this.vy < -2) {
      ctx.save();
      ctx.strokeStyle = col('frog');
      ctx.globalAlpha = 0.55;
      const back = this.face < 0 ? dx + dw + 1 : dx - 1;
      for (let i = 0; i < 2; i++) {
        const ly = dy + dh - 2 - i * 3;
        ctx.beginPath();
        ctx.moveTo(back, ly);
        ctx.lineTo(back - this.face * 3, ly + 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    // squirrel: kick-off arc on the wall side right after a wall jump
    if (P.has('squirrel') && this.wjT > 0) {
      const k = this.wjT / 12;
      ctx.save();
      ctx.strokeStyle = col('squirrel');
      ctx.globalAlpha = 0.7 * k;
      const wx = this.face < 0 ? dx + dw : dx;
      const a0 = this.face < 0 ? -1.1 : Math.PI - 1.1;
      ctx.beginPath();
      ctx.arc(wx, dy + dh * 0.5, 4 + (1 - k) * 5, a0, a0 + 2.2);
      ctx.stroke();
      ctx.restore();
    }
    // rhino: horn out front while charging (the churn is world-space streaks)
    if (P.has('rhino') && this.charging) {
      const dir = this.face;
      ctx.save();
      ctx.fillStyle = col('rhino');
      ctx.beginPath();
      ctx.moveTo(cx + dir * dw * 0.5, dy + dh * 0.3);
      ctx.lineTo(cx + dir * (dw * 0.5 + 5), dy + dh * 0.48);
      ctx.lineTo(cx + dir * dw * 0.5, dy + dh * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // turtle: shell spinning over the body while sliding
    if (P.has('turtle') && this.sliding) {
      ctx.save();
      ctx.strokeStyle = col('turtle');
      ctx.fillStyle = col('turtle');
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, dy + dh * 0.6, dw * 0.75, dh * 0.55, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = f / 3 + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * dw * 0.55, dy + dh * 0.62 - Math.abs(Math.sin(a)) * 4, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // chameleon: no always-on pulse — the camo look IS the suit
    // (animalSkins.js), so nothing animates while the player stands still.
  }
}

// --------------------------------------------------------------- enemies ---
class Enemy {
  constructor(x, y, w, h) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.vx = 0; this.vy = 0;
    this.dead = false; this.removed = false;
    this.active = false;
    this.hitWall = false;
    this.t = 0;
    this.stompable = true;
    this.onGround = false;
  }
  get cx() { return this.x + this.w / 2; }
  hits(p) { return !this.dead && overlap(this, p); }
}

export class Blob extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 1, ty * TILE + 4, 14, 12);
    this.dir = -1; this.speed = 0.42;
    this.squashT = 0;
  }
  update(g) {
    this.t++;
    if (this.dead) { if (++this.squashT > 28) this.removed = true; return; }
    this.vx = this.dir * this.speed;
    this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
    this.hitWall = false;
    g.moveEntity(this);
    if (this.hitWall) this.dir *= -1;
    // turn at ledges
    if (this.onGround) {
      const ahead = Math.floor((this.cx + this.dir * 10) / TILE);
      const below = Math.floor((this.y + this.h + 2) / TILE);
      if (!g.solidAt(ahead, below) && g.tileAt(ahead, below) !== '=') this.dir *= -1;
    }
  }
  stomp(g) { this.dead = true; g.app.addScore(100); }
  draw(g, ctx) {
    const S = g.app.sprites.blob;
    if (this.dead) {
      ctx.save(); ctx.globalAlpha = 1 - this.squashT / 28;
      if (S.dead) { // skin: downed wreck, bottom-anchored at the hitbox
        ctx.drawImage(S.dead, Math.round(this.x + this.w / 2 - S.dead.width / 2),
          Math.round(this.y + this.h - S.dead.height));
      } else {
        ctx.drawImage(S[1], Math.round(this.x - 1), Math.round(this.y + 4), 16, 8);
      }
      ctx.restore();
      return;
    }
    const spr = S[Math.floor(this.t / 14) % S.length];
    if (S.skin) { // skin: bottom-align the measured frame, face travel dir
      drawSprite(ctx, spr, this.x + this.w / 2 - spr.width / 2, this.y + this.h - spr.height, this.dir < 0);
    } else {
      drawSprite(ctx, spr, this.x - 1, this.y - 4 + (this.h - 12));
    }
  }
}

export class Snail extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 1, ty * TILE + 4, 14, 12);
    this.dir = -1; this.speed = 0.22;
    this.hp = 2; this.flash = 0;
    this.squashT = 0;
  }
  update(g) {
    this.t++;
    if (this.dead) { if (++this.squashT > 28) this.removed = true; return; }
    if (this.flash > 0) this.flash--;
    this.vx = this.dir * (this.hp === 1 ? this.speed * 2.4 : this.speed);
    this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
    this.hitWall = false;
    g.moveEntity(this);
    if (this.hitWall) this.dir *= -1;
    if (this.onGround) {
      const ahead = Math.floor((this.cx + this.dir * 10) / TILE);
      const below = Math.floor((this.y + this.h + 2) / TILE);
      if (!g.solidAt(ahead, below) && g.tileAt(ahead, below) !== '=') this.dir *= -1;
    }
  }
  stomp(g) {
    this.hp--;
    if (this.hp <= 0) { this.dead = true; g.app.addScore(200); }
    else { this.flash = 30; g.app.addScore(50); }
  }
  draw(g, ctx) {
    const S = g.app.sprites.snail;
    if (this.dead) {
      ctx.save(); ctx.globalAlpha = 1 - this.squashT / 28;
      if (S.dead) { // skin: defeated pose, bottom-anchored at the hitbox
        ctx.drawImage(S.dead, Math.round(this.x + this.w / 2 - S.dead.width / 2),
          Math.round(this.y + this.h - S.dead.height));
      } else {
        ctx.drawImage(S[0], Math.round(this.x - 1), Math.round(this.y + 4), 16, 8);
      }
      ctx.restore();
      return;
    }
    if (this.flash > 0 && this.flash % 6 < 3) return;
    // procedural snail art faces LEFT (flip when moving right); right-facing
    // skins (faceRight) flip the other way
    const flip = S.faceRight ? this.dir < 0 : this.dir > 0;
    const spr = S[Math.floor(this.t / 18) % S.length];
    if (S.skin) drawSprite(ctx, spr, this.x + this.w / 2 - spr.width / 2, this.y + this.h - spr.height, flip);
    else drawSprite(ctx, spr, this.x - 1, this.y - 4 + (this.h - 12), flip);
  }
}

export class Wisp extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 2, ty * TILE + 2, 12, 11);
    this.x0 = this.x; this.y0 = this.y;
  }
  update(g) {
    this.t++;
    if (this.dead) { if (++this.t2 > 20) this.removed = true; return; }
    this.x = this.x0 + Math.sin(this.t * 0.018) * 38;
    this.y = this.y0 + Math.sin(this.t * 0.05) * 9;
  }
  stomp(g) { this.dead = true; this.t2 = 0; g.app.addScore(150); }
  draw(g, ctx) {
    if (this.dead) { ctx.globalAlpha = 1 - this.t2 / 20; }
    const S = g.app.sprites.wisp;
    const flip = Math.cos(this.t * 0.018) > 0;
    const spr = this.dead && S.dead ? S.dead : S[Math.floor(this.t / 12) % S.length];
    ctx.save();
    ctx.globalAlpha *= 0.85 + Math.sin(this.t / 9) * 0.15;
    if (S.skin && !this.dead) drawSprite(ctx, spr, this.x + this.w / 2 - spr.width / 2, this.y + this.h - spr.height, flip);
    else drawSprite(ctx, spr, this.x - 2, this.y - 3, flip);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// Vertical patrol flyer — guards pits and shafts.
export class Drone extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 2, ty * TILE + 2, 12, 11);
    this.y0 = this.y;
  }
  update(g) {
    this.t++;
    if (this.dead) { if (++this.t2 > 20) this.removed = true; return; }
    this.y = this.y0 + Math.sin(this.t * 0.03) * 32;
  }
  stomp(g) { this.dead = true; this.t2 = 0; g.app.addScore(150); }
  draw(g, ctx) {
    if (this.dead) ctx.globalAlpha = 1 - this.t2 / 20;
    const S = g.app.sprites.drone;
    const spr = this.dead && S.dead ? S.dead : S[Math.floor(this.t / 6) % S.length];
    if (S.skin && !this.dead) drawSprite(ctx, spr, this.x + this.w / 2 - spr.width / 2, this.y + this.h - spr.height);
    else drawSprite(ctx, spr, this.x - 2, this.y - 3);
    ctx.globalAlpha = 1;
  }
}

// Swooping flyer — hovers, then dives at the player passing below.
export class Daemon extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 2, ty * TILE + 2, 12, 12);
    this.x0 = this.x; this.y0 = this.y;
    this.state = 'hover';
    this.cd = 0;
  }
  update(g) {
    this.t++;
    if (this.dead) { if (++this.t2 > 20) this.removed = true; return; }
    const p = g.player;
    if (this.state === 'hover') {
      this.y = this.y0 + Math.sin(this.t * 0.06) * 4;
      if (this.cd > 0) this.cd--;
      // chameleon power: daemons don't lock on — the player is "invisible"
      else if (!p.dead && !p.powers.has('chameleon')
        && Math.abs(p.x - this.x) < 70 && p.y > this.y + 20) {
        const dx = p.x - this.x, dy = p.y - this.y;
        const len = Math.hypot(dx, dy) || 1;
        this.vx = (dx / len) * 2; this.vy = (dy / len) * 2;
        this.targetY = p.y;
        this.state = 'dive';
      }
    } else if (this.state === 'dive') {
      this.x += this.vx; this.y += this.vy;
      const bx = Math.floor((this.x + 6) / TILE);
      const by = Math.floor((this.y + this.h + 2) / TILE);
      if (this.y >= this.targetY || g.solidAt(bx, by)) this.state = 'return';
    } else { // return to roost
      const dx = this.x0 - this.x, dy = this.y0 - this.y;
      const len = Math.hypot(dx, dy);
      if (len < 2) { this.x = this.x0; this.y = this.y0; this.state = 'hover'; this.cd = 130; }
      else { this.x += (dx / len) * 0.9; this.y += (dy / len) * 0.9; }
    }
  }
  stomp(g) { this.dead = true; this.t2 = 0; g.app.addScore(200); }
  draw(g, ctx) {
    if (this.dead) ctx.globalAlpha = 1 - this.t2 / 20;
    const fast = this.state === 'dive' ? 4 : 9;
    const S = g.app.sprites.daemon;
    if (S.skin) {
      // skin: bottom-aligned, faces travel direction, downed wreck on death
      const spr = this.dead && S.dead ? S.dead : S[Math.floor(this.t / fast) % S.length];
      drawSprite(ctx, spr, this.x + this.w / 2 - spr.width / 2, this.y + this.h - spr.height, this.vx < 0);
    } else {
      drawSprite(ctx, S[Math.floor(this.t / fast) % S.length], this.x - 2, this.y - 2, this.vx > 0 && this.state === 'dive');
    }
    ctx.globalAlpha = 1;
  }
}

// Timed lock gate: solid + harmful while closed, harmless while open.
export class LockGate extends Enemy {
  constructor(tx, ty) {
    super(tx * TILE + 2, ty * TILE + 1, 12, 15);
    this.tx = tx; this.ty = ty;
    this.stompable = false;
    this.cycle = 130 + (tx % 3) * 25;
    this.t = (tx * 37) % this.cycle;
    this.active = true;
  }
  get closed() { return (this.t % (this.cycle * 2)) < this.cycle; }
  update() { this.t++; }
  draw(g, ctx) {
    const S = g.app.sprites;
    const img = this.closed ? S.lockClosed : S.lockOpen;
    ctx.save();
    if (!this.closed) ctx.globalAlpha = 0.55;
    // warn flash right before closing
    const phase = this.t % (this.cycle * 2);
    if (!this.closed && phase > this.cycle * 2 - 30 && g.frame % 8 < 4) ctx.globalAlpha = 0.9;
    drawSprite(ctx, img, this.tx * TILE, this.ty * TILE);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ boss ---
export class Boss extends Enemy {
  constructor(tx, ty, worldIdx) {
    super(tx * TILE, ty * TILE - 16, 28, 28);
    const spec = WORLDS[worldIdx].boss;
    this.name = spec.name;
    this.color = spec.color;
    this.maxHp = spec.hp;
    this.hp = spec.hp;
    this.worldIdx = worldIdx;
    this.dir = -1;
    this.stun = 0;
    this.jumpT = 110;
    this.atkT = 120;  // frames to the next special attack
    this.tele = 0;    // telegraph windup remaining before it fires
    this.stompable = true;
  }
  update(g) {
    this.t++;
    if (this.dead) { this.removed = this.t2++ > 40; return; }
    if (!this.active) return;
    if (this.stun > 0) {
      this.stun--;
      this.vx = 0;
    } else if (this.tele > 0) {
      // winding up: hold position, flash, then commit the attack
      this.vx = 0;
      if (--this.tele <= 0) this.fireAttack(g);
    } else {
      const p = g.player;
      this.dir = p.x + p.w / 2 < this.cx ? -1 : 1;
      const rage = (this.maxHp - this.hp) * 0.13;
      this.vx = this.dir * (0.32 + rage + this.worldIdx * 0.08);
      if (--this.jumpT <= 0 && this.onGround) {
        this.vy = -5.4;
        this.jumpT = 150 - this.worldIdx * 25 - (this.maxHp - this.hp) * 12;
      }
      if (--this.atkT <= 0 && this.onGround) this.beginAttack(g);
    }
    this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
    this.hitWall = false;
    g.moveEntity(this);
    if (this.hitWall) this.dir *= -1;
  }
  // Telegraph the signature attack: stand, name it, then fireAttack() commits.
  beginAttack(g) {
    this.tele = 46;
    this.vx = 0;
    g.floatText(this.cx, this.y - 12,
      ['ACQUIRING LOCK', 'LAG SPIKE', 'DEADLOCK'][this.worldIdx], '#fde047');
    g.app.audio.bump();
  }
  fireAttack(g) {
    const rage = this.maxHp - this.hp;
    const pcx = g.player.x + g.player.w / 2;
    if (this.worldIdx === 0) {
      // TABLE LOCK — slam the floor; twin shockwaves you must jump
      this.vy = -3;
      g.shake = Math.max(g.shake, 9);
      g.app.audio.bosshit();
      const fy = this.y + this.h - 11;
      g.orbs.push(new Shockwave(this.x - 12, fy, -1, this.color));
      g.orbs.push(new Shockwave(this.x + this.w, fy, 1, this.color));
    } else if (this.worldIdx === 1) {
      // REPLICATION LAG — blink across the arena, then an aimed orb
      g.spark(this.cx, this.y + this.h / 2, '#a78bfa', 10);
      const mid = g.W * TILE / 2;
      const minX = 2 * TILE, maxX = (g.W - 2) * TILE - this.w;
      this.x = this.cx < mid ? Math.min(maxX, mid + 50) : Math.max(minX, mid - 50 - this.w);
      g.spark(this.cx, this.y + this.h / 2, '#a78bfa', 10);
      g.app.audio.warp();
      g.orbs.push(new Orb(this.cx, this.y + 6, Math.sign(pcx - this.cx) * 1.6, -3));
    } else {
      // THE DEADLOCK — fast 3-way orb barrage toward the player
      g.app.audio.bump();
      const s = Math.sign(pcx - this.cx) || 1;
      g.orbs.push(new Orb(this.cx, this.y + 6, s * 0.2, -4.6));
      g.orbs.push(new Orb(this.cx, this.y + 6, s * 1.1, -4.0));
      g.orbs.push(new Orb(this.cx, this.y + 6, s * 2.2, -2.6));
    }
    // next attack comes sooner the angrier it gets / the later the world
    this.atkT = Math.max(70, 190 - this.worldIdx * 30 - rage * 14);
  }
  damage(g, n) {
    if (this.dead) return;
    this.hp -= n;
    if (this.hp <= 0) {
      this.dead = true; this.t2 = 0;
      g.app.audio.explode();
      g.app.addScore(1000);
      g.explosion(this.cx, this.y + this.h / 2, this.color === 'red' ? '#ef4444' : this.color === 'violet' ? '#a78bfa' : '#f59e0b');
      g.onBossDead();
    }
  }
  stomp(g) {
    if (this.stun > 0) return;
    this.stun = 50;
    g.app.audio.bosshit();
    g.shake = 14;
    this.damage(g, 1);
  }
  draw(g, ctx) {
    if (this.dead) {
      if (this.t2 % 6 < 3) return;
      ctx.save(); ctx.globalAlpha = 1 - this.t2 / 40;
    }
    if (this.stun > 0 && this.stun % 6 < 3) { if (this.dead) ctx.restore(); return; }
    // telegraph: expanding warning halo + flicker while winding up an attack
    if (this.tele > 0) {
      const k = 1 - this.tele / 46;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(this.tele / 3));
      ctx.strokeStyle = '#fde047';
      ctx.strokeRect(
        Math.round(this.x - 3 - k * 4), Math.round(this.y - 3 - k * 4),
        this.w + 6 + k * 8, this.h + 6 + k * 8,
      );
      ctx.restore();
    }
    const img = g.app.sprites.boss[this.color];
    const sq = this.stun > 0 ? 0.85 : 1;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(this.cx), Math.round(this.y + this.h));
    ctx.scale((this.dir < 0 ? 1 : -1) * 2, 2 * sq);
    ctx.drawImage(img, -8, -16);
    ctx.restore();
    if (this.dead) ctx.restore();
  }
}

// ----------------------------------------------------------- projectiles ---
export class Bolt {
  constructor(x, y, dir) {
    this.x = x; this.y = y; this.w = 10; this.h = 5;
    this.dir = dir; this.t = 0; this.removed = false;
  }
  update(g) {
    this.t++;
    this.x += this.dir * 4.4;
    this.y += Math.sin(this.t / 3) * 0.6;
    const tx = Math.floor((this.x + (this.dir > 0 ? this.w : 0)) / TILE);
    const ty = Math.floor((this.y + this.h / 2) / TILE);
    if (this.t > 80 || g.solidAt(tx, ty)) {
      this.removed = true;
      g.spark(this.x + this.w / 2, this.y, '#22d3ee', 4);
    }
  }
  draw(g, ctx) {
    drawSprite(ctx, g.app.sprites.bolt, this.x, this.y, this.dir < 0);
  }
}

export class Orb {
  constructor(x, y, vx, vy) {
    this.x = x; this.y = y; this.w = 8; this.h = 7;
    this.vx = vx; this.vy = vy;
    this.removed = false; this.t = 0;
  }
  update(g) {
    this.t++;
    this.vy = Math.min(this.vy + GRAVITY * 0.5, 5);
    this.x += this.vx; this.y += this.vy;
    const tx = Math.floor((this.x + this.w / 2) / TILE);
    const ty = Math.floor((this.y + this.h) / TILE);
    if (g.solidAt(tx, ty) || this.t > 240) {
      this.removed = true;
      g.spark(this.x + 4, this.y + 4, '#ef4444', 5);
    }
  }
  draw(g, ctx) {
    drawSprite(ctx, g.app.sprites.orb, this.x, this.y + Math.sin(this.t / 4));
  }
}

// Ground shockwave from a boss slam — rides along the floor; jump it.
export class Shockwave {
  constructor(x, y, dir, color = '#f59e0b') {
    this.x = x; this.y = y; this.w = 12; this.h = 11;
    this.dir = dir; this.color = color;
    this.t = 0; this.removed = false;
  }
  update(g) {
    this.t++;
    this.x += this.dir * 3.1;
    const lead = Math.floor((this.x + (this.dir > 0 ? this.w : 0)) / TILE);
    const ty = Math.floor((this.y + this.h - 2) / TILE);
    if (this.t > 110 || g.solidAt(lead, ty) || this.x < TILE || this.x > (g.W - 1) * TILE) {
      this.removed = true;
      g.spark(this.x + this.w / 2, this.y + this.h, this.color, 4);
    } else if (g.frame % 4 === 0) {
      g.spark(this.x + this.w / 2, this.y + this.h, this.color, 1);
    }
  }
  draw(g, ctx) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(this.t / 3));
    ctx.fillStyle = this.color;
    const x = Math.round(this.x), y = Math.round(this.y);
    ctx.fillRect(x, y + 5, this.w, this.h - 5);                       // base
    ctx.fillRect(x + (this.dir > 0 ? this.w - 4 : 0), y + 1, 4, this.h - 1); // crest
    ctx.restore();
  }
}

// ----------------------------------------------------------------- items ---
function grantPower(g, x, y, kind) {
  g.app.audio.powerup();
  if (kind === 'index') {
    g.player.hasIndex = true;
    g.floatText(x, y - 10, 'INDEX! queries run faster', '#fde047');
  } else if (kind === 'scale') {
    if (g.player.grow(g)) g.floatText(x, y - 10, 'VERTICAL SCALING! server upgraded', '#34d399');
    else g.floatText(x, y - 10, 'already at max capacity +500', '#34d399');
  } else if (CREATURES[kind]) {
    const c = CREATURES[kind];
    g.player.powers.add(kind);
    g.floatText(x, y - 10, c.text + ' +500', c.color);
    g.spark(x + 7, y + 7, c.color, 8);
    g.rings.push(new Ring(x + 7, y + 7, c.color, 20, 16));
  } else {
    g.player.hasMCP = true;
    g.floatText(x, y - 10, 'MCP AGENT ONLINE — press X', '#a78bfa');
  }
  g.app.addScore(500);
}

export class ItemPickup {
  constructor(tx, ty, kind) {
    this.x = tx * TILE; this.y = ty * TILE;
    this.w = 14; this.h = 14;
    this.kind = kind; // 'index' | 'scale' | 'mcp' | creature id (CREATURES)
    this.t = 0; this.removed = false;
    this.riseFrom = this.y + 14;
  }
  update(g) {
    this.t++;
    if (overlap(this, g.player) && this.t > 12 && !g.player.dead) {
      this.removed = true;
      grantPower(g, this.x, this.y, this.kind);
    }
  }
  draw(g, ctx) {
    const rise = Math.min(1, this.t / 18);
    const y = this.riseFrom + (this.y - this.riseFrom) * rise + (rise === 1 ? Math.sin(this.t / 12) * 2 : 0);
    const img = { index: g.app.sprites.indexItem, scale: g.app.sprites.scaleItem, mcp: g.app.sprites.mcpItem }[this.kind]
      || g.app.sprites.creatureItems[this.kind];
    drawSprite(ctx, img, this.x + 1, y);
  }
}

// Boss-arena care package: a power-up parachuting down from the ceiling.
// Drifts slowly, lands on the first solid tile, despawns if ignored too long.
export class SkyDrop {
  constructor(tx, kind) {
    this.x = tx * TILE + 1; this.y = -16;
    this.w = 14; this.h = 14;
    this.kind = kind;
    this.t = 0; this.removed = false;
    this.landed = false;
  }
  update(g) {
    this.t++;
    if (!this.landed) {
      this.y += 1.1;
      const ty = Math.floor((this.y + this.h) / TILE);
      const tx0 = Math.floor(this.x / TILE), tx1 = Math.floor((this.x + this.w - 1) / TILE);
      if (g.solidAt(tx0, ty) || g.solidAt(tx1, ty)) {
        this.landed = true;
        this.y = ty * TILE - this.h;
        g.dust(this.x + this.w / 2, this.y + this.h, 2);
      }
      if (this.y > g.H * TILE + 20) this.removed = true; // drifted into a pit
    } else if (this.t > 1200) {
      this.removed = true;
    }
    if (!g.player.dead && overlap(this, g.player)) {
      this.removed = true;
      grantPower(g, this.x, this.y, this.kind);
    }
  }
  draw(g, ctx) {
    if (this.landed && this.t > 1050 && this.t % 8 < 4) return; // about to despawn
    const img = { index: g.app.sprites.indexItem, scale: g.app.sprites.scaleItem, mcp: g.app.sprites.mcpItem }[this.kind]
      || g.app.sprites.creatureItems[this.kind];
    const sway = this.landed ? 0 : Math.sin(this.t / 16) * 2;
    drawSprite(ctx, img, this.x + 1 + sway, this.y);
    if (!this.landed) {
      const cx = this.x + this.w / 2 + sway;
      ctx.save();
      ctx.strokeStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(cx, this.y - 3, 8, Math.PI, 0);
      ctx.stroke();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(cx - 8, this.y - 3); ctx.lineTo(this.x + 3 + sway, this.y + 3);
      ctx.moveTo(cx + 8, this.y - 3); ctx.lineTo(this.x + this.w - 3 + sway, this.y + 3);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// Hidden collectible: one of the 27 "plugins" scattered across the worlds.
export class Plugin {
  constructor(tx, ty, idx) {
    this.x = tx * TILE + 1; this.y = ty * TILE + 3;
    this.w = 14; this.h = 10;
    this.idx = idx;
    this.t = idx * 20;
    this.removed = false;
  }
  update(g) {
    this.t++;
    if (!g.player.dead && overlap(this, g.player)) {
      this.removed = true;
      g.pluginsGot.push(this.idx);
      g.app.audio.plugin();
      g.app.addScore(500);
      g.floatText(this.x + 7, this.y - 8, 'PLUGIN SALVAGED', '#a78bfa');
      g.spark(this.x + 7, this.y + 4, '#a78bfa', 8);
    }
  }
  draw(g, ctx) {
    const bob = Math.sin(this.t / 14) * 2;
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(this.t / 9) * 0.08;
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(this.x + 7, this.y + 4 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawSprite(ctx, g.app.sprites.plugin, this.x, this.y + bob);
  }
}

// ------------------------------------------------------------- particles ---
// World-space motion streak: stays where it spawns (no velocity) so it trails
// behind the runner as they move away from it. Game draws these BEHIND the
// player (see Game.draw).
export class Streak {
  constructor(x, y, dir, color, len, life = 12) {
    Object.assign(this, { x, y, dir, color, len, life, t: 0, removed: false });
  }
  update() {
    this.t++;
    if (this.t >= this.life) this.removed = true;
  }
  draw(g, ctx) {
    const k = this.t / this.life;
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - k);
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 1.5;
    const grow = 1 + k * 0.8;
    const y = Math.round(this.y - k * 2); // slight lift as it fades
    ctx.beginPath();
    ctx.moveTo(Math.round(this.x), y);
    ctx.lineTo(Math.round(this.x + this.dir * this.len * grow), y);
    ctx.stroke();
    ctx.restore();
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, life = 26, size = 2) {
    Object.assign(this, { x, y, vx, vy, color, life, t: 0, size, removed: false });
  }
  update() {
    this.t++;
    this.x += this.vx; this.y += this.vy;
    this.vy += 0.12;
    if (this.t >= this.life) this.removed = true;
  }
  draw(g, ctx) {
    ctx.save();
    ctx.globalAlpha = 1 - this.t / this.life;
    ctx.fillStyle = this.color;
    ctx.fillRect(Math.round(this.x), Math.round(this.y), this.size, this.size);
    ctx.restore();
  }
}

export class Ring {
  constructor(x, y, color, maxR, life = 18) {
    Object.assign(this, { x, y, color, maxR, life, t: 0, removed: false });
  }
  update() { this.t++; if (this.t >= this.life) this.removed = true; }
  draw(g, ctx) {
    const k = this.t / this.life;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3 + (this.maxR - 3) * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export class FloatText {
  constructor(x, y, text, color) {
    Object.assign(this, { x, y, text, color, t: 0, removed: false });
  }
  update() { this.t++; this.y -= 0.45; if (this.t > 70) this.removed = true; }
  draw(g, ctx) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (70 - this.t) / 20);
    ctx.font = '7px monospace';
    ctx.fillStyle = this.color;
    ctx.textAlign = 'center';
    ctx.fillText(this.text, Math.round(this.x), Math.round(this.y));
    ctx.restore();
  }
}

export { overlap };
