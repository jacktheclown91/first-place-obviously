export class ScoreSystem {
  constructor(snapshot = null, config = {}) {
    this.config = { starMultiplier: Number(config.starMultiplier ?? 1), comboTimer: Number(config.comboTimer ?? 2.6), comboDecay: Number(config.comboDecay ?? 0.72) };
    this.score = Number(snapshot?.score ?? 0);
    this.multiplier = Number(snapshot?.multiplier ?? 1);
    this.comboTimer = Number(snapshot?.comboTimer ?? 0);
    this.highestMultiplier = Number(snapshot?.highestMultiplier ?? 1);
    this.stars = Number(snapshot?.stars ?? 0);
    this.hits = Number(snapshot?.hits ?? 0);
    this.nearMisses = Number(snapshot?.nearMisses ?? 0);
    this.visitedPlatforms = new Set(snapshot?.visitedPlatforms ?? []);
    this.events = Array.isArray(snapshot?.events) ? snapshot.events.slice(-100) : [];
    this.noHitZones = new Set(snapshot?.noHitZones ?? []);
    this.zoneHitCounts = { ...(snapshot?.zoneHitCounts ?? {}) };
  }

  update(delta) {
    this.comboTimer = Math.max(0, this.comboTimer - delta);
    if (this.comboTimer === 0) this.multiplier = Math.max(1, this.multiplier - delta * this.config.comboDecay);
  }

  addEvent(type, points, detail = {}) {
    const awarded = Math.max(0, Math.round(points));
    this.score += awarded;
    this.events.push({ type, points: awarded, score: this.score, ...detail });
    if (this.events.length > 120) this.events.shift();
    return awarded;
  }

  collectStar(star) {
    this.stars += 1;
    this.comboTimer = this.config.comboTimer;
    this.multiplier = Math.min(8, this.multiplier + 0.36);
    this.highestMultiplier = Math.max(this.highestMultiplier, this.multiplier);
    return this.addEvent('star', (100 + Number(star?.bonus ?? 0)) * this.multiplier * this.config.starMultiplier, { id: star?.id, starMultiplier: this.config.starMultiplier });
  }

  landPlatform(platform) {
    if (!platform || this.visitedPlatforms.has(platform.id)) return 0;
    this.visitedPlatforms.add(platform.id);
    this.comboTimer = Math.max(this.comboTimer, 1.4);
    this.multiplier = Math.min(8, this.multiplier + 0.08);
    this.highestMultiplier = Math.max(this.highestMultiplier, this.multiplier);
    const base = 25 + Number(platform.scoreBonus ?? 0);
    return this.addEvent('new-platform', base * this.multiplier, { id: platform.id, zone: platform.zone });
  }

  nearMiss(hazard) {
    this.nearMisses += 1;
    this.comboTimer = 2.7;
    this.multiplier = Math.min(8, this.multiplier + 0.28);
    this.highestMultiplier = Math.max(this.highestMultiplier, this.multiplier);
    return this.addEvent('near-miss', 75 * this.multiplier, { id: hazard?.id });
  }

  // Clearing a rival feeds the combo, so stars picked up around a fight pay more.
  rivalCombo() {
    this.comboTimer = this.config.comboTimer;
    this.multiplier = Math.min(8, this.multiplier + 0.6);
    this.highestMultiplier = Math.max(this.highestMultiplier, this.multiplier);
  }

  sectionComplete(zoneId, noHit) {
    const base = 1000 + (noHit ? 750 : 0);
    return this.addEvent('section-complete', base, { zone: zoneId, noHit });
  }

  takeHit(zoneId) {
    this.hits += 1;
    this.zoneHitCounts[zoneId] = Number(this.zoneHitCounts[zoneId] ?? 0) + 1;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.score = Math.max(0, this.score - 250);
    this.events.push({ type: 'hit', points: -250, score: this.score, zone: zoneId });
  }

  finish(timeSeconds, ratings, { practice = false } = {}) {
    const timeBonus = practice ? 0 : Math.max(0, Math.round(12000 - timeSeconds * 45));
    const ratingBonus = ratings * 1000;
    const finishBonus = practice ? 1500 : 5000;
    this.addEvent('finish', finishBonus + timeBonus + ratingBonus, { timeBonus, ratingBonus, practice });
    return { timeBonus, ratingBonus, finalScore: this.score };
  }

  snapshot() {
    return {
      score: this.score, multiplier: this.multiplier, comboTimer: this.comboTimer,
      highestMultiplier: this.highestMultiplier, stars: this.stars, hits: this.hits,
      nearMisses: this.nearMisses, visitedPlatforms: [...this.visitedPlatforms],
      events: this.events.slice(-100), zoneHitCounts: this.zoneHitCounts,
    };
  }
}
