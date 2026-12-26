export class PlayerController {
  constructor({ startX = 360, startY = 6700 } = {}) {
    this.width = 66;
    this.height = 82;
    this.ratings = 3;
    this.airDashAvailable = true;
    this.airJumpAvailable = true;
    // Changed only by Today's Theme.
    this.tuning = { gravity: 1, grip: 1, speed: 1 };
    this.respawn(startX, startY);
  }

  respawn(x, y) {
    this.x = x;
    this.y = y;
    this.previousY = y;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    // Widened while the player is using on-screen controls. See requestJump.
    this.touchAssist = false;
    this.stun = 0;
    this.dashTimer = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.celebrateTimer = 0;
    this.landTimer = 0;
    this.facing = 1;
    this.landedPlatformId = null;
    this.currentPlatformId = null;
    this.airJumpAvailable = true;
    this.workTimer = 0;
    this.workDuration = 0;
    this.workKind = null;
    // Scripted scenes pose the character directly rather than through the
    // physics state. Set to an animation name to hold it; null to release.
    this.posedState = null;
    // How far through that pose, for scenes that drive their own clock. Null
    // means fall back to the work timer.
    this.posedProgress = null;
  }

  /**
   * Act 4's gathering swings. The kind maps to an animation state rather than a
   * material, because the pick and the pull share a pose and the tree and the
   * rock do not.
   *
   * Duration comes from the harvest profile's cooldown, so the animation and the
   * input lockout are the same length by construction — an animation shorter
   * than its cooldown reads as input lag, and one longer gets cut off mid-swing.
   */
  startWork(kind, duration) {
    this.workKind = kind;
    this.workDuration = Math.max(0.01, Number(duration) || 0.01);
    this.workTimer = this.workDuration;
  }

  /**
   * Poses the character at an explicit point in an animation.
   *
   * Scripted scenes own their own clock and do not call `update`, so the work
   * timer never advances inside one. Without this a scene can select a pose but
   * not move through it, and the ZIP holds the first frame of a throw for the
   * entire beat.
   */
  poseAt(state, progress) {
    this.posedState = state;
    this.posedProgress = state === null ? null : Math.max(0, Math.min(1, Number(progress) || 0));
  }

  /** 0 at the start of a swing, 1 at the end. Drives the work poses. */
  get workProgress() {
    // A scene-driven pose wins: its clock is the authority while it is running.
    if (this.posedState && this.posedProgress !== null && this.posedProgress !== undefined) {
      return this.posedProgress;
    }
    if (!this.workDuration || this.workTimer <= 0) return 1;
    return 1 - this.workTimer / this.workDuration;
  }

  /**
   * Jump buffering. A finger is worse than a key: a touch player presses a
   * fraction late far more often than a keyboard player, and on a control
   * surface they cannot feel, a dropped jump reads as the game ignoring them.
   * The window widens on touch and the difficulty does not change — the jump
   * itself is identical, it is only listened for slightly longer.
   */
  /** Grace after walking off a ledge. Longer on touch, same jump either way. */
  get coyoteWindow() { return this.touchAssist ? 0.2 : 0.13; }

  requestJump(assist = false) { this.jumpBuffer = assist ? 0.26 : 0.16; }

  // A swing only lands during its brief active window, so timing matters rather
  // than holding the button. Cooldown keeps it from being mashed continuously.
  // Held for a fixed spell after a win so the victory reads on the character
  // before any dialog covers it.
  celebrate(seconds) {
    this.celebrateTimer = Math.max(this.celebrateTimer, Number(seconds) || 0);
    this.vx = 0;
    return true;
  }

  requestAttack() {
    if (this.stun > 0 || this.attackCooldown > 0) return false;
    this.attackTimer = 0.22;
    this.attackCooldown = 0.42;
    return true;
  }

  isAttacking() { return this.attackTimer > 0; }

  requestDash(direction = this.facing) {
    if (!this.airDashAvailable || this.stun > 0) return false;
    this.airDashAvailable = false;
    this.dashTimer = 0.14;
    this.vx = (direction || this.facing || 1) * 760;
    this.vy = Math.min(this.vy, -150);
    return true;
  }

  update(delta, input, platforms) {
    this.previousY = this.y;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - delta);
    this.coyote = Math.max(0, this.coyote - delta);
    this.stun = Math.max(0, this.stun - delta);
    this.dashTimer = Math.max(0, this.dashTimer - delta);
    this.attackTimer = Math.max(0, this.attackTimer - delta);
    this.celebrateTimer = Math.max(0, this.celebrateTimer - delta);
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);
    this.landTimer = Math.max(0, this.landTimer - delta);
    this.workTimer = Math.max(0, this.workTimer - delta);

    const move = this.stun > 0 ? 0 : input.horizontal;
    if (Math.abs(move) > 0.05) this.facing = Math.sign(move);
    const { gravity, grip, speed } = this.tuning;
    const target = move * (this.dashTimer > 0 ? 690 : 390) * speed;
    const accel = (this.grounded ? 2600 * grip : 2250) * speed;
    this.vx += Math.max(-accel * delta, Math.min(accel * delta, target - this.vx));
    if (Math.abs(move) < 0.05 && this.dashTimer <= 0) this.vx *= Math.pow(0.0012, delta * (this.grounded ? grip : 1));

    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0 || this.airJumpAvailable)) {
      const wasAirJump = !this.grounded && this.coyote <= 0;
      if (wasAirJump) this.airJumpAvailable = false;
      this.vy = wasAirJump ? -720 : -835;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.currentPlatformId = null;
    }

    this.vy += (this.dashTimer > 0 ? 700 : 2050) * gravity * delta;
    this.vy = Math.min(this.vy, 980);
    this.x += this.vx * delta;
    this.y += this.vy * delta;
    // The vertical world is exactly one screen wide, so the player was clamped
    // to it. A side-scrolling level is wider than the screen, and that clamp
    // silently teleported the player back to the right-hand edge. worldWidth
    // defaults to the single-screen bound so the climb and descent are unchanged.
    const rightBound = (Number(this.worldWidth) || 1280) - this.width - 4;
    if (this.x < 4) { this.x = 4; this.vx = Math.max(0, this.vx); }
    if (this.x > rightBound) { this.x = rightBound; this.vx = Math.min(0, this.vx); }

    // Side collision, only for platforms that declare themselves solid walls.
    // Everything else resolves landings alone, which is correct for the vertical
    // climb but means a wall cannot exist: the LOAD MORE gates were reported as
    // solid and the player walked straight through them.
    for (const platform of platforms) {
      if (!platform.blocking || platform.active === false) continue;
      const px = platform.runtimeX ?? platform.x;
      const py = platform.runtimeY ?? platform.y;
      const ph = platform.height ?? 46;
      if (this.y + this.height <= py || this.y >= py + ph) continue;
      if (this.x + this.width <= px || this.x >= px + platform.width) continue;
      // Push out along whichever side the player is closest to leaving.
      const overlapLeft = (this.x + this.width) - px;
      const overlapRight = (px + platform.width) - this.x;
      if (overlapLeft < overlapRight) { this.x = px - this.width; this.vx = Math.min(0, this.vx); }
      else { this.x = px + platform.width; this.vx = Math.max(0, this.vx); }
    }

    const wasGrounded = this.grounded;
    const previousPlatformId = this.currentPlatformId;
    this.grounded = false;
    this.landedPlatformId = null;
    this.currentPlatformId = null;
    if (this.vy >= 0) {
      const previousBottom = this.previousY + this.height;
      const currentBottom = this.y + this.height;
      for (const platform of platforms) {
        if (platform.active === false) continue;
        const px = platform.runtimeX ?? platform.x;
        const py = platform.runtimeY ?? platform.y;
        if (this.x + this.width * 0.72 < px || this.x + this.width * 0.28 > px + platform.width) continue;
        if (previousBottom <= py + 14 && currentBottom >= py && currentBottom <= py + 52) {
          this.y = py - this.height;
          this.vy = 0;
          this.grounded = true;
          this.coyote = this.coyoteWindow;
          this.airDashAvailable = true;
          this.airJumpAvailable = true;
          this.landedPlatformId = platform.id;
          this.currentPlatformId = platform.id;
          if (!wasGrounded || previousPlatformId !== platform.id) this.landTimer = 0.16;
          break;
        }
      }
    }
    if (wasGrounded && !this.grounded) this.coyote = Math.max(this.coyote, this.coyoteWindow);
    return {
      landed: (!wasGrounded || previousPlatformId !== this.currentPlatformId) && this.grounded,
      platformId: this.landedPlatformId,
      previousPlatformId,
    };
  }

  bounce(power = 940) {
    this.vy = -power;
    this.grounded = false;
    this.airDashAvailable = true;
    this.currentPlatformId = null;
  }

  takeHit(respawnPoint) {
    this.ratings -= 1;
    this.respawn(respawnPoint.x, respawnPoint.y);
    this.stun = 0.82;
    return this.ratings <= 0;
  }

  animationState(floodDistance = 999) {
    // A scripted pose outranks everything, including damage: during a cutscene
    // the scene decides what the character is doing, not the physics.
    if (this.posedState) return this.posedState;
    if (this.stun > 0) return 'hit';
    // Work outranks everything except being hit. A swing that gets overridden
    // by 'run' because the player drifted is the animation not landing.
    if (this.workTimer > 0 && this.workKind) return this.workKind;
    if (this.celebrateTimer > 0) return 'celebrate';
    if (this.dashTimer > 0) return 'dash';
    if (this.landTimer > 0) return 'land';
    if (floodDistance < 230) return 'panic';
    if (!this.grounded && this.vy < 0) return 'jump';
    if (!this.grounded) return 'fall';
    if (Math.abs(this.vx) > 45) return 'run';
    return 'idle';
  }
}
