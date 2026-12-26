export class CharacterRenderer {
  draw(ctx, player, time, floodDistance, hasGoldSticker = false) {
    const state = player.animationState(floodDistance);
    const runPhase = time * 17;
    let sx = 1;
    let sy = 1;
    let tilt = 0;
    let yOffset = 0;
    let foldLift = 0;
    // A short trail on any fast movement. The ZIP was hard to pick out against
    // stars, hazards, bars and text; a trail gives the eye something to follow.
    const speed = Math.abs(Number(player.vx) || 0) + Math.abs(Number(player.vy) || 0) * 0.5;
    if (state !== 'dash' && speed > 260) {
      const trail = Math.min(3, Math.floor(speed / 260));
      ctx.globalAlpha = 0.16;
      for (let index = 1; index <= trail; index += 1) {
        ctx.fillStyle = '#63c8d8';
        ctx.fillRect(-31 - index * 13, -27 + index, 60, 66);
      }
      ctx.globalAlpha = 1;
    }
    if (state === 'dash') { sx = 1.42; sy = 0.74; tilt = player.facing * -0.13; foldLift = 7; }
    if (state === 'land') { sx = 1.2; sy = 0.76; yOffset = 10; }
    if (state === 'jump') { sx = 0.9; sy = 1.14; tilt = player.facing * 0.09; foldLift = 5; }
    if (state === 'fall') { sx = 1.04; sy = 0.97; tilt = player.facing * -0.06; }
    if (state === 'hit') { sx = 1.12; sy = 0.87; tilt = Math.sin(time * 40) * 0.18; }
    if (state === 'panic') { tilt = Math.sin(time * 27) * 0.075; }
    // Celebration poses. Shared by the menu mascot and stage victories so the
    // character on the title screen is the same one the player controls.
    if (state === 'celebrate') {
      const hop = Math.abs(Math.sin(time * 6));
      sx = 1 - hop * 0.1;
      sy = 1 + hop * 0.2;
      yOffset = -hop * 18;
      tilt = Math.sin(time * 3) * 0.13;
      foldLift = 9;
    }
    if (state === 'dance') {
      const sway = Math.sin(time * 5);
      tilt = sway * 0.24;
      sx = 1 + Math.abs(sway) * 0.07;
      sy = 1 - Math.abs(sway) * 0.06;
      yOffset = -Math.abs(Math.sin(time * 10)) * 8;
      foldLift = 4;
    }

    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2 + yOffset;
    ctx.save();
    ctx.translate(centerX, centerY);
    if (player.facing < 0) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);

    if (state === 'dash') {
      ctx.globalAlpha = 0.32;
      for (let index = 1; index <= 5; index += 1) {
        ctx.fillStyle = index % 2 ? '#63c8d8' : '#e9e3d5';
        ctx.fillRect(-42 - index * 22, -23 + index * 2, 54, 44 - index * 4);
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath();
    ctx.ellipse(0, 42, 37, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyW = 62;
    const bodyH = 68;
    ctx.fillStyle = '#63c4d5';
    ctx.fillRect(-bodyW / 2 - 7, -bodyH / 2 + 7, bodyW, bodyH);
    ctx.fillStyle = '#f1eadb';
    ctx.beginPath();
    ctx.moveTo(-bodyW / 2, -bodyH / 2);
    ctx.lineTo(bodyW / 2 - 20, -bodyH / 2);
    ctx.lineTo(bodyW / 2, -bodyH / 2 + 20 + foldLift);
    ctx.lineTo(bodyW / 2, bodyH / 2);
    ctx.lineTo(-bodyW / 2, bodyH / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#172126';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#c2d3cf';
    ctx.beginPath();
    ctx.moveTo(bodyW / 2 - 20, -bodyH / 2);
    ctx.lineTo(bodyW / 2, -bodyH / 2 + 20 + foldLift);
    ctx.lineTo(bodyW / 2 - 20, -bodyH / 2 + 20 + foldLift);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const zipperWobble = state === 'run' ? Math.sin(runPhase * .5) * 2 : 0;
    ctx.fillStyle = '#26343a';
    ctx.fillRect(-4 + zipperWobble, -31, 8, 51);
    for (let index = 0; index < 5; index += 1) ctx.fillRect(5 + zipperWobble, -26 + index * 11, 10, 5);
    ctx.fillRect(-8 + zipperWobble, 17, 16, 10);

    if (state === 'hit') {
      ctx.strokeStyle = '#26343a';
      ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 18 - 5, -17); ctx.lineTo(side * 18 + 5, -7); ctx.moveTo(side * 18 + 5, -17); ctx.lineTo(side * 18 - 5, -7); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-13, 9); ctx.quadraticCurveTo(0, 0, 13, 9); ctx.stroke();
    } else {
      const eyeHeight = state === 'panic' ? 12 : 8;
      ctx.fillRect(-21, -18, 7, eyeHeight);
      ctx.fillRect(15, -18, 7, eyeHeight);
      if (state === 'panic') { ctx.beginPath(); ctx.arc(1, 7, 8, 0, Math.PI * 2); ctx.stroke(); }
    }

    const legSwing = state === 'run' ? Math.sin(runPhase) * 11 : state === 'jump' ? -7 : state === 'fall' ? 6 : 0;
    ctx.strokeStyle = '#f1eadb';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, 34); ctx.lineTo(-19 + legSwing, 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 34); ctx.lineTo(20 - legSwing, 50); ctx.stroke();
    ctx.strokeStyle = '#172126'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22 + legSwing, 52); ctx.lineTo(-10 + legSwing, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14 - legSwing, 52); ctx.lineTo(26 - legSwing, 52); ctx.stroke();

    if (hasGoldSticker) {
      ctx.fillStyle = '#efc353';
      ctx.strokeStyle = '#6f5514';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-20, 15, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#352909'; ctx.font = '1000 10px ui-monospace, Consolas, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText('#1', -20, 19);
    }

    ctx.restore();
  }
}
