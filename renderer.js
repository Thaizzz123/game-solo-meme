/* ============================================================================
 * renderer.js — HỆ THỐNG RENDER SPRITE 6 TƯ THẾ, HIỆU ỨNG ANIME-COMIC & HUD
 *
 * Nâng cấp mỹ thuật toàn diện cho cả 22 võ sĩ:
 * - Vệt chém/đấm tùy biến theo phong cách từng võ sĩ (Kiếm khí, Móng vuốt,
 *   Gậy Bonk, Sóng nước, Lông gà, Sóng âm, Hạng nặng, Comic).
 * - Toàn bộ đạn, triệu hồi & Tuyệt chiêu của cả 22 nhân vật được vẽ lại chỉn chu
 *   theo phong cách anime-comic tô bóng cel-shading & viền mực đậm (Sóng Onsen
 *   Hokusai + quýt + hơi nước cho Capybara, Xe tải chi tiết, Dân làng nón lá,
 *   Dép tổ ong chuẩn lưới lỗ, Đao kiếm sắc lẹm, Song chưởng Gấu Trúc, Khung máy ảnh...).
 * - Loại bỏ hoàn toàn hình khối thô sơ và hiệu ứng con ma cũ khi K.O.
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.Renderer = (function () {
  var INK = '#1a0f0d';

  function drawStrokeText(ctx, text, x, y, size, fill, stroke, strokeW, align) {
    ctx.save();
    ctx.font = '400 ' + size + 'px "Bungee", Impact, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeW || Math.max(4, size * 0.22);
    ctx.strokeStyle = stroke || INK;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill || '#ffd21f';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // Ánh xạ trạng thái -> ô pose (0..5) trong Sprite Sheet 3x2
  function pickPoseIndex(charDef, pose, mv) {
    if (pose === 'win') return 5;
    if (pose === 'hit' || pose === 'down' || pose === 'ko') return 4;
    if (pose === 'crouch' || pose === 'block' || pose === 'dashB') return 3;
    if (pose === 'dashF') return 1;
    if (pose === 'jump') return 2;
    if (pose === 'atk') {
      if (mv === 'ult') return 5;
      if (mv === 'sp') {
        var sp = charDef.spId;
        if (sp === 'spinJump' || sp === 'scooter') return 2;
        if (sp === 'parry' || sp === 'reflect' || sp === 'taiyaki' || sp === 'heart' || sp === 'tangerine') return 5;
        return 1;
      }
      if (mv === 'sp2') {
        var sp2 = charDef.sp2Id;
        if (sp2 === 'feralPounce' || sp2 === 'hoofLaunch' || sp2 === 'bellySlam' || sp2 === 'gritDash') return 2;
        if (sp2 === 'coffeeSip' || sp2 === 'zenGeyser' || sp2 === 'sassRing' || sp2 === 'flashStep' || sp2 === 'trollDecoy' || sp2 === 'yarnMine' || sp2 === 'deadpanSnap') return 5;
        return 1;
      }
      if (mv === 'sw') return 3;
      if (mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'jk' || mv === 'fk') return 2;
      return 1;
    }
    return 0;
  }

  function drawCharacter(ctx, charDef, x, y, dir, scale, pose, mv, t, opts) {
    opts = opts || {};
    var customEntry = window.GAME.CHAR_IMAGES[charDef.id];
    var sheetEntry = window.GAME.SPRITE_SHEETS[charDef.id];

    ctx.save();
    ctx.translate(x, y);

    // Mèo Ú cuộn tròn thành quả bóng lăn (Ult Xe lu)
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'roller' && t >= 8 && t <= 66) {
      drawRollerBall(ctx, charDef, dir, scale, t);
      ctx.restore();
      return;
    }

    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    else if (opts.inv && opts.inv > 0 && Math.floor(t / 3) % 2 === 0 && pose !== 'atk') {
      ctx.globalAlpha = 0.62;
    }

    ctx.scale(dir * scale, scale);

    // Vòng hào quang nội tại / Siêu giáp / Buff (phía sau nhân vật)
    if (!opts.isTrail) {
      drawFighterAuras(ctx, charDef, t, opts);
    }

    if (customEntry && customEntry.ready && customEntry.img) {
      if (customEntry.isSheet) drawSheetPose(ctx, customEntry.img, charDef, pose, mv, t, opts);
      else drawSingleStickerFighter(ctx, customEntry.img, charDef, pose, mv, t, opts);
      drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
      ctx.restore();
      return;
    }

    if (sheetEntry && sheetEntry.ready && sheetEntry.img) {
      drawSheetPose(ctx, sheetEntry.img, charDef, pose, mv, t, opts);
      drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
      ctx.restore();
      return;
    }

    drawComicFighter(ctx, charDef, pose, mv, t, opts);
    drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
    ctx.restore();
  }

  function drawFighterAuras(ctx, charDef, t, opts) {
    if (opts.armorOn) {
      ctx.save();
      ctx.strokeStyle = '#ffd21f';
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.72 + Math.sin(t * 0.5) * 0.2;
      ctx.beginPath();
      ctx.ellipse(0, -76, 62, 74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (opts.buffT > 0) {
      ctx.save();
      var g = ctx.createRadialGradient(0, -72, 10, 0, -72, 72);
      g.addColorStop(0, 'rgba(180, 140, 255, 0.35)');
      g.addColorStop(1, 'rgba(180, 140, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -72, 72, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (opts.enraged) {
      ctx.save();
      var r = 64 + Math.sin(t * 0.4) * 6;
      var gr = ctx.createRadialGradient(0, -72, 12, 0, -72, r);
      gr.addColorStop(0, 'rgba(255, 89, 94, 0.42)');
      gr.addColorStop(1, 'rgba(255, 89, 94, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, -72, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawSheetPose(ctx, img, charDef, pose, mv, t, opts) {
    var idx = pickPoseIndex(charDef, pose, mv);
    var col = idx % 3;
    var row = Math.floor(idx / 3);
    var cw = img.naturalWidth / 3;
    var ch = img.naturalHeight / 2;

    var sx = 1, sy = 1, ox = 0, oy = 0, rot = 0;
    if (pose === 'idle') {
      var br = Math.sin(t * 0.14);
      sx = 1 + br * 0.025;
      sy = 1 - br * 0.025;
    } else if (pose === 'walk') {
      var stp = Math.sin(t * 0.34);
      oy = -Math.abs(stp) * 7;
      rot = stp * 0.07 + 0.05;
      sx = 1.02; sy = 0.98;
    } else if (pose === 'dashF') {
      sx = 1.12; sy = 0.92; rot = 0.14; ox = 8;
    } else if (pose === 'dashB') {
      sx = 0.94; sy = 1.04; rot = -0.12;
    } else if (pose === 'atk') {
      var snap = t < 4 ? 0.92 : (t < 11 ? 1.10 : 1.0);
      sx = snap; sy = 2 - snap;
      ox = t >= 4 && t <= 14 ? 12 : 0;
      if (mv === 'up' || mv === 'p3') { oy = -10; rot = -0.08; }
      else if (mv === 'sw') { oy = 12; rot = 0.16; }
      else if (mv === 'fk' || (mv === 'jk' && charDef.id === 'gacon')) { rot = 0.22; }
    } else if (pose === 'hit') {
      rot = -0.16; ox = -8; sx = 0.94; sy = 1.06;
    } else if (pose === 'down' || pose === 'ko') {
      oy = -16; rot = -1.25;
    } else if (pose === 'win') {
      oy = -Math.abs(Math.sin(t * 0.18)) * 10;
    }

    var drawSize = 182;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);

    if (opts.flash > 0) ctx.filter = 'brightness(2.2) contrast(1.1)';
    else if (opts.tintColor) ctx.filter = 'brightness(1.3) saturate(1.4)';

    ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawSize * 0.5, -drawSize + 8, drawSize, drawSize);
    ctx.filter = 'none';

    if (pose === 'atk' && t >= 3 && t <= 14 && !opts.isTrail && mv !== 'ult') {
      drawAttackSmear(ctx, charDef, mv, t);
    }
    ctx.restore();
  }

  function drawSingleStickerFighter(ctx, img, charDef, pose, mv, t, opts) {
    var bob = pose === 'idle' ? Math.sin(t * 0.14) * 3 : (pose === 'walk' ? -Math.abs(Math.sin(t * 0.3)) * 8 : 0);
    var sy = (pose === 'crouch' || (pose === 'atk' && mv === 'sw')) ? 0.72 : (pose === 'idle' ? 1 - Math.sin(t * 0.14) * 0.03 : 1);
    var sx = pose === 'atk' ? 1.15 : (pose === 'dashF' ? 1.12 : 1);
    var ox = pose === 'atk' && t >= 4 && t <= 12 ? 18 : 0;
    var rot = pose === 'hit' ? -0.28 : (pose === 'atk' ? 0.16 : (pose === 'down' || pose === 'ko' ? -1.45 : (pose === 'walk' ? Math.sin(t * 0.3) * 0.08 : 0)));

    ctx.save();
    ctx.translate(ox, bob);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    var h = 152;
    var ratio = img.width / Math.max(1, img.height);
    var w = Math.min(168, Math.max(96, h * ratio));
    if (opts.flash > 0) ctx.filter = 'brightness(2.2)';
    ctx.drawImage(img, -w * 0.5, -h, w, h);
    ctx.filter = 'none';
    if (pose === 'atk' && t >= 3 && t <= 14 && !opts.isTrail && mv !== 'ult') drawAttackSmear(ctx, charDef, mv, t);
    ctx.restore();
  }

  // ==================== VỆT CHÉM / ĐẤM ĐỘC BẢN THEO TỪNG VÕ SĨ ====================
  function drawAttackSmear(ctx, charDef, mv, t) {
    ctx.save();
    var style = charDef.hitStyle || 'comic';
    var col = charDef.fxColor || '#ffd21f';
    var prog = Math.min(1, (t - 3) / 11);
    var alpha = Math.max(0.15, 1 - prog * 0.85);
    ctx.globalAlpha = alpha;

    var cy = (mv === 'up' || mv === 'p3') ? -94 : (mv === 'sw' ? -20 : -76);
    var rad = (mv === 'p3' || mv === 'k3' || mv === 'sp' || mv === 'sp2') ? 58 : 46;
    var aStart = (mv === 'up' || mv === 'p3') ? -1.55 : (mv === 'sw' ? -0.35 : -0.85);
    var aEnd = (mv === 'up' || mv === 'p3') ? 0.35 : (mv === 'sw' ? 0.55 : 0.72);

    if (style === 'blade') {
      // Lưỡi kiếm ánh kim xanh băng sắc lẹm (Vịt Mài Dao)
      ctx.fillStyle = col;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(28, cy, rad + 8, aStart, aEnd);
      ctx.arc(16, cy, rad - 8, aEnd, aStart, true);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(28, cy, rad + 3, aStart + 0.15, aEnd - 0.1); ctx.stroke();
    } else if (style === 'claw') {
      // 3 vết cào song song rực lửa (Mèo Cam, Chó Chi, Chó Rách, Mèo Ba Tư)
      for (var c = -1; c <= 1; c++) {
        ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(28 + c * 6, cy + c * 10, rad - 2, aStart, aEnd); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(28 + c * 6, cy + c * 10, rad - 2, aStart + 0.2, aEnd - 0.15); ctx.stroke();
      }
    } else if (style === 'bonk') {
      // Gậy gỗ bóng chày vung tốc độ (Chó Vàng Bonk)
      ctx.strokeStyle = 'rgba(255, 183, 3, 0.75)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(26, cy, rad + 6, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(26, cy, rad + 8, aStart + 0.1, aEnd - 0.1); ctx.stroke();
      // Cán gậy vung chéo
      ctx.save();
      ctx.translate(22, cy + 8);
      ctx.rotate(-0.8 + prog * 1.45);
      ctx.fillStyle = '#c9823c'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(54, -9); ctx.quadraticCurveTo(64, 0, 54, 9); ctx.lineTo(0, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5c3317'; ctx.fillRect(0, -4, 14, 8);
      ctx.restore();
    } else if (style === 'water') {
      // Vệt sóng nước & bọt trắng (Capybara, Mèo Cá)
      ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(30, cy, rad + 4, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = '#e0fbfc'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(32, cy, rad + 7, aStart + 0.15, aEnd - 0.08); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(30 + Math.cos(aEnd) * (rad + 14), cy + Math.sin(aEnd) * (rad + 14), 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (style === 'feathers') {
      // Tia đỏ rực + lông gà tung bay (Gà Trống)
      ctx.strokeStyle = '#ff595e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(30, cy, rad + 4, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(30, cy, rad + 1, aStart + 0.1, aEnd - 0.1); ctx.stroke();
    } else if (style === 'heavy') {
      // Xung kích hạng nặng dày dặn (Gấu Trúc, Mèo Ú, Mặt Xanh)
      ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(30, cy, rad + 5, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(30, cy, rad + 5, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(30, cy, rad + 5, aStart + 0.15, aEnd - 0.15); ctx.stroke();
    } else if (style === 'electric' || style === 'sonic') {
      // Tia sét / sóng âm ziczac (Mèo Chói, Ếch Xanh, Ngựa Dựa Tường)
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var s = 0; s <= 6; s++) {
        var ang = aStart + (aEnd - aStart) * (s / 6);
        var rZig = rad + (s % 2 === 0 ? 8 : -5);
        var px = 30 + Math.cos(ang) * rZig;
        var py = cy + Math.sin(ang) * rZig;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      // Comic / Sass tinh chỉnh sắc nét theo màu nhân vật
      ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(32, cy, rad, aStart, aEnd); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(32, cy, rad, aStart + 0.12, aEnd - 0.12); ctx.stroke();
    }
    ctx.restore();
  }

  function drawRollerBall(ctx, charDef, dir, scale, t) {
    var art = charDef.art || { body: '#fff9ef', accent: '#b87443' };
    ctx.save();
    ctx.translate(0, -56 * scale);
    ctx.scale(scale, scale);
    // Luồng gió tốc độ bao quanh
    ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 64, t * 0.3, t * 0.3 + Math.PI * 1.2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 70, -t * 0.4, -t * 0.4 + Math.PI * 0.8); ctx.stroke();

    ctx.rotate(t * 0.48 * dir);
    var g = ctx.createRadialGradient(-16, -16, 8, 0, 0, 56);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, art.body); g.addColorStop(1, '#dec5a6');
    ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = art.accent;
    ctx.beginPath(); ctx.ellipse(-18, -18, 22, 16, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, 14, 18, 13, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#48484f';
    ctx.beginPath(); ctx.ellipse(14, -24, 14, 10, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ==================== HIỆU ỨNG GẮN LIỀN NHÂN VẬT (ĐỘC BẢN TỪNG CHIÊU) ====================
  function drawAttachedEffects(ctx, charDef, pose, mv, t, opts) {
    if (opts.isTrail) return;
    if (pose === 'atk' && mv === 'sp' && charDef.spId === 'scooter') drawScooter(ctx, t);

    if (pose === 'atk' && mv === 'sp' && (charDef.spId === 'longGrab' || charDef.spId === 'pointLong') && t >= 6 && t <= 22) {
      drawStretchedLimb(ctx, charDef, charDef.spId === 'pointLong', t);
    }
    if (pose === 'atk' && mv === 'sp2' && charDef.sp2Id === 'tongueLash' && t >= 6 && t <= 22) {
      drawFrogTongue(ctx, t);
    }
    if (pose === 'atk' && mv === 'sp2' && charDef.sp2Id === 'fishSlap' && t >= 6 && t <= 22) {
      drawGiantSpinFish(ctx, t * 0.4, true);
    }
    if (pose === 'atk' && mv === 'sp2' && charDef.sp2Id === 'bambooSlam' && t >= 4 && t <= 22) {
      drawBambooStaff(ctx, t);
    }
    if (pose === 'atk' && mv === 'sp2' && charDef.sp2Id === 'coffeeSip' && t >= 4 && t <= 28) {
      drawIcedCoffee(ctx, t);
    }
    if (pose === 'atk' && ((mv === 'sp' && charDef.spId === 'reflect') || (mv === 'sp2' && charDef.sp2Id === 'deadpanSnap')) && t >= 4 && t <= 18) {
      drawEnergyBarrier(ctx, charDef.fxColor || '#9fd0ff', t);
    }
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'fishSpin' && t >= 10 && t <= 54) drawGiantSpinFish(ctx, t, false);
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'laser' && t >= 12 && t <= 50) drawTruthLaser(ctx, t);
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'scream' && t >= 12 && t <= 48) drawSonicScream(ctx, t, '#70e000');
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'crowBoom' && t >= 10 && t <= 54) drawCrowSunburst(ctx, t);
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'wail' && t >= 10 && t <= 56) drawWailTears(ctx, t);

    if (opts.boxHead > 0) drawCardboardBoxHead(ctx, 0, -124);
    if (opts.jailT > 0) drawJailBars(ctx);
  }

  function drawStretchedLimb(ctx, charDef, isPoint, t) {
    var reach = (isPoint ? 225 : 210) * Math.sin(Math.min(1, (t - 5) / 14) * Math.PI);
    var len = Math.max(28, reach);
    ctx.save();
    // Vệt tốc độ dọc tay
    ctx.strokeStyle = charDef.fxColor || '#ffd21f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, -96); ctx.lineTo(20 + len, -96); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -62); ctx.lineTo(20 + len, -62); ctx.stroke();

    ctx.fillStyle = (charDef.art && charDef.art.body) || '#fff8e4';
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(20, -88, len, 18, 9); ctx.fill(); ctx.stroke();
    if (isPoint) {
      // Bàn tay chỉ thẳng mặt cực gắt
      ctx.fillStyle = '#fff0f5';
      ctx.beginPath(); ctx.roundRect(20 + len - 6, -92, 22, 22, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(20 + len + 10, -89, 22, 9, 4); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, 'Ê!', 20 + len + 24, -106, 15, '#ff70a6', INK, 4);
    } else {
      // Bàn chân mèo nắm cổ
      ctx.fillStyle = '#ffe5ec';
      ctx.beginPath(); ctx.arc(22 + len, -79, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9ebb';
      ctx.beginPath(); ctx.arc(26 + len, -79, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawFrogTongue(ctx, t) {
    var reach = 225 * Math.sin(Math.min(1, (t - 5) / 14) * Math.PI);
    var len = Math.max(24, reach);
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(22, -88); ctx.quadraticCurveTo(22 + len * 0.5, -102, 22 + len, -82); ctx.stroke();
    ctx.strokeStyle = '#ff6b9d'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(22, -88); ctx.quadraticCurveTo(22 + len * 0.5, -102, 22 + len, -82); ctx.stroke();
    ctx.strokeStyle = '#ffc2d4'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(26, -90); ctx.quadraticCurveTo(22 + len * 0.5, -104, 22 + len - 4, -84); ctx.stroke();
    ctx.fillStyle = '#ff4d79'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(22 + len, -82, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBambooStaff(ctx, t) {
    var ang = -1.25 + Math.min(1, (t - 4) / 8) * 2.15;
    ctx.save();
    ctx.translate(16, -78);
    ctx.rotate(ang);
    ctx.fillStyle = '#52b788'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-8, -110, 16, 130, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 3;
    for (var seg = -90; seg <= 0; seg += 26) {
      ctx.beginPath(); ctx.moveTo(-8, seg); ctx.lineTo(8, seg); ctx.stroke();
    }
    ctx.fillStyle = '#95d5b2';
    ctx.fillRect(-4, -104, 4, 118);
    ctx.restore();
  }

  function drawIcedCoffee(ctx, t) {
    ctx.save();
    ctx.translate(34, -92 - Math.sin(t * 0.2) * 4);
    // Ly cà phê sữa đá
    ctx.fillStyle = '#d4a373'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(12, -16); ctx.lineTo(9, 14); ctx.lineTo(-9, 14); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff8e4'; ctx.fillRect(-10, -14, 20, 8);
    // Ống hút xanh
    ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(2, -16); ctx.lineTo(7, -30); ctx.stroke();
    // Nốt nhạc lo-fi
    drawStrokeText(ctx, '♪', -22, -26 - (t % 12), 16, '#b48cff', INK, 3);
    drawStrokeText(ctx, '♫', 24, -18 - ((t + 6) % 12), 16, '#ffd21f', INK, 3);
    ctx.restore();
  }

  function drawEnergyBarrier(ctx, color, t) {
    ctx.save();
    var pulse = 1 + Math.sin(t * 0.6) * 0.08;
    ctx.translate(46, -82);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(159, 208, 255, 0.24)';
    ctx.strokeStyle = color; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 48, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
    ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(4, 0, 38, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
    ctx.restore();
  }

  function drawWailTears(ctx, t) {
    ctx.save();
    var wave = Math.sin(t * 0.5) * 6;
    ctx.fillStyle = 'rgba(114, 239, 221, 0.82)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    // Hai dòng nước mắt thác đổ hai bên
    ctx.beginPath();
    ctx.moveTo(-12, -104); ctx.quadraticCurveTo(-55, -110 + wave, -84, -8); ctx.lineTo(-56, -8); ctx.quadraticCurveTo(-36, -86, -8, -96);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, -104); ctx.quadraticCurveTo(60, -110 - wave, 90, -8); ctx.lineTo(62, -8); ctx.quadraticCurveTo(42, -86, 12, -96);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    drawStrokeText(ctx, 'OA OA!!', 0, -152 - (t % 8), 20, '#9fd0ff', INK, 5);
    ctx.restore();
  }

  function drawCrowSunburst(ctx, t) {
    ctx.save();
    ctx.translate(0, -86);
    ctx.rotate(t * 0.05);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 210, 31, 0.36)' : 'rgba(255, 89, 94, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 180, a, a + 0.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    drawSonicScream(ctx, t, '#ffd21f');
  }

  function drawScooter(ctx, t) {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    // Lửa bô phía sau xe trượt
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(-40, -11); ctx.lineTo(-68 - (t % 4) * 4, -15); ctx.lineTo(-56, -7); ctx.lineTo(-64, -3); ctx.lineTo(-40, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(-54, -12); ctx.lineTo(-40, -6); ctx.closePath(); ctx.fill();
    // Khung xe đỏ ánh kim
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.roundRect(-40, -17, 82, 12, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd21f'; ctx.fillRect(-34, -15, 68, 4);
    ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(32, -16); ctx.lineTo(42, -70); ctx.lineTo(26, -70); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(32, -16); ctx.lineTo(42, -70); ctx.lineTo(26, -70); ctx.stroke();
    // Bánh xe có mâm
    [-26, 36].forEach(function (wx) {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(wx, -4, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd21f'; ctx.beginPath(); ctx.arc(wx, -4, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawCardboardBoxHead(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#d4a36a'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillRect(-36, -30, 72, 58); ctx.strokeRect(-36, -30, 72, 58);
    // Bóng đổ góc & băng keo dán nắp
    ctx.fillStyle = '#b5824c'; ctx.fillRect(-36, -30, 72, 12);
    ctx.fillStyle = '#e8c796'; ctx.fillRect(-8, -30, 16, 22); ctx.strokeRect(-8, -30, 16, 22);
    drawStrokeText(ctx, '?', 0, 8, 28, '#ffd21f', INK, 5);
    ctx.restore();
  }

  function drawJailBars(ctx) {
    ctx.save();
    // Ánh đèn nhà giam chiếu từ trên xuống
    ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
    ctx.beginPath(); ctx.moveTo(-40, -168); ctx.lineTo(40, -168); ctx.lineTo(62, 0); ctx.lineTo(-62, 0); ctx.closePath(); ctx.fill();
    // Thanh sắt có đinh tán
    ctx.fillStyle = '#6c757d'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillRect(-56, -162, 112, 14); ctx.strokeRect(-56, -162, 112, 14);
    ctx.fillRect(-56, -10, 112, 10); ctx.strokeRect(-56, -10, 112, 10);
    for (var bx = -44; bx <= 44; bx += 22) {
      ctx.fillStyle = '#495057';
      ctx.fillRect(bx - 3.5, -148, 7, 138); ctx.strokeRect(bx - 3.5, -148, 7, 138);
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(bx - 1.5, -146, 2, 134);
    }
    // Ổ khóa vàng giữa lồng
    ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-10, -86, 20, 18, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -88, 6, Math.PI, 0); ctx.stroke();
    ctx.restore();
  }

  function drawGiantSpinFish(ctx, t, isSlap) {
    ctx.save();
    ctx.translate(isSlap ? 24 : 0, -84);
    ctx.rotate(isSlap ? (-0.7 + Math.min(1, (t - 2) / 6) * 1.5) : (t * 0.52));
    // Vệt nước quanh cá
    ctx.strokeStyle = 'rgba(114, 239, 221, 0.72)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(38, 0, 82, -0.8, 0.8); ctx.stroke();
    // Đuôi cá xòe
    ctx.fillStyle = '#3a86ff'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-48, -30); ctx.quadraticCurveTo(-36, 0, -48, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Thân cá thu ánh bạc xanh
    var fg = ctx.createLinearGradient(0, -30, 0, 30);
    fg.addColorStop(0, '#2b6cb0'); fg.addColorStop(0.5, '#63b3ed'); fg.addColorStop(1, '#e6f7ff');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(50, 0, 74, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Vây lưng & vây bụng
    ctx.fillStyle = '#3a86ff';
    ctx.beginPath(); ctx.moveTo(26, -24); ctx.lineTo(48, -42); ctx.lineTo(66, -25); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Sọc vảy cá
    ctx.strokeStyle = 'rgba(26, 15, 13, 0.35)'; ctx.lineWidth = 2.5;
    for (var s = 10; s <= 75; s += 16) {
      ctx.beginPath(); ctx.arc(s, -6, 14, -0.5, 0.6); ctx.stroke();
    }
    // Mắt cá hài hước
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(96, -7, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(98, -7, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTruthLaser(ctx, t) {
    var pulse = 22 + Math.sin(t * 0.9) * 7;
    ctx.save();
    // Hào quang bùng nổ tại tâm bắn
    var og = ctx.createRadialGradient(28, -102, 4, 28, -102, 54);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#ffd21f'); og.addColorStop(1, 'rgba(255, 210, 31, 0)');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(28, -102, 54, 0, Math.PI * 2); ctx.fill();

    // Thân tia 3 lớp sáng chói
    ctx.fillStyle = 'rgba(255, 183, 3, 0.38)';
    ctx.fillRect(24, -102 - pulse * 1.45, 760, pulse * 2.9);
    ctx.fillStyle = 'rgba(255, 224, 92, 0.82)';
    ctx.fillRect(24, -102 - pulse * 0.95, 760, pulse * 1.9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(24, -102 - pulse * 0.45, 760, pulse * 0.9);
    // Dải năng lượng xoắn ốc
    ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (var lx = 30; lx < 740; lx += 16) {
      var ly = -102 + Math.sin(lx * 0.045 - t * 0.85) * (pulse * 0.95);
      if (lx === 30) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSonicScream(ctx, t, col) {
    ctx.save();
    for (var i = 0; i < 5; i++) {
      var r = 42 + ((t * 14 + i * 62) % 300);
      ctx.strokeStyle = INK; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(28, -88, r, -0.48, 0.48); ctx.stroke();
      ctx.strokeStyle = i % 2 ? (col || '#ffd21f') : '#ffffff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(28, -88, r, -0.48, 0.48); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== FALLBACK COMIC FIGHTER (NẾU THIẾU WEBP) ====================
  function drawComicFighter(ctx, charDef, pose, mv, t, opts) {
    var art = charDef.art || { shape: 'panda', body: '#fff', accent: '#1c1c21', ear: 'roundDark', face: 'memePanda', limbs: '#1c1c21' };
    var bob = pose === 'idle' ? Math.sin(t * 0.14) * 3 : (pose === 'walk' ? -Math.abs(Math.sin(t * 0.3)) * 7 : 0);
    var crouchY = (pose === 'crouch' || (pose === 'atk' && mv === 'sw')) ? 28 : 0;
    var lean = pose === 'walk' ? 0.08 : (pose === 'atk' ? 0.16 : (pose === 'hit' ? -0.26 : (pose === 'block' ? -0.1 : 0)));

    ctx.save();
    ctx.scale(1.24, 1.24);
    if (pose === 'down' || pose === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI * 0.45); }
    else { ctx.translate(0, bob + crouchY); ctx.rotate(lean); }

    ctx.fillStyle = opts.flash > 0 ? '#ffffff' : art.body;
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(0, -56, 30, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(2, -92, 28, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (pose === 'atk' && t >= 3 && t <= 14 && !opts.isTrail && mv !== 'ult') drawAttackSmear(ctx, charDef, mv, t);
    ctx.restore();
  }

  // ==================== 24 ĐẠN & TRIỆU HỒI ANIME-COMIC CHỈN CHU ====================
  function drawProjectile(ctx, p, groundY) {
    var px = p.x, py = groundY + p.y;
    ctx.save(); ctx.translate(px, py);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';

    if (p.kind === 'onsen') {
      // CAPYBARA ULT: ĐẠI SÓNG SUỐI NƯỚC NÓNG HOKUSAI + BỒN GỖ HINOKI + QUÝT + HƠI NƯỚC!
      var dirO = p.vx >= 0 ? 1 : -1;
      ctx.scale(dirO, 1);

      // 1. Hơi nước bốc nghi ngút phía sau sóng
      for (var st = 0; st < 4; st++) {
        var sy = -54 - ((p.t * 1.4 + st * 18) % 44);
        var sx = -44 + st * 28 + Math.sin(p.t * 0.15 + st) * 6;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath(); ctx.arc(sx, sy, 14 + (st % 2) * 4, 0, Math.PI * 2); ctx.fill();
      }

      // 2. Thân sóng uốn lượn phong cách tranh khắc gỗ Nhật (Hokusai wave)
      var wg = ctx.createLinearGradient(0, -68, 0, 62);
      wg.addColorStop(0, '#48cae4'); wg.addColorStop(0.55, '#0096c7'); wg.addColorStop(1, '#023e8a');
      ctx.fillStyle = wg; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-74, 58);
      ctx.quadraticCurveTo(-68, -28, -14, -56);
      ctx.quadraticCurveTo(34, -80, 66, -34);
      ctx.quadraticCurveTo(50, -50, 26, -36);
      ctx.quadraticCurveTo(58, -12, 74, 24);
      ctx.lineTo(74, 58);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 3. Viền sóng phụ & vân nước sáng bên trong
      ctx.strokeStyle = '#90e0ef'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-54, 42); ctx.quadraticCurveTo(-18, -18, 42, -16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-36, 52); ctx.quadraticCurveTo(8, 12, 58, 28); ctx.stroke();

      // 4. Bọt sóng trắng cuộn xoáy đầu ngọn sóng (vẽ 2 lớp liền mạch không đường cắt chéo!)
      var foamPts = [
        [62, -32, 13], [48, -48, 15], [28, -58, 14], [6, -54, 12],
        [72, -12, 11], [68, 10, 12], [52, -26, 10]
      ];
      ctx.fillStyle = INK;
      foamPts.forEach(function (fp) {
        ctx.beginPath(); ctx.arc(fp[0], fp[1], fp[2] + 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#ffffff';
      foamPts.forEach(function (fp) {
        ctx.beginPath(); ctx.arc(fp[0], fp[1], fp[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = '#90e0ef'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(48, -48, 8, 0.2, 2.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(28, -56, 7, 0.4, 2.5); ctx.stroke();

      // 5. Xô gỗ Hinoki & 2 quả quýt chín mọng nổi trên đỉnh sóng!
      ctx.save(); ctx.translate(-18, -18); ctx.rotate(Math.sin(p.t * 0.2) * 0.14);
      ctx.fillStyle = '#d4a373'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-18, -10); ctx.lineTo(18, -10); ctx.lineTo(15, 14); ctx.lineTo(-15, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8d5524'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(16, -2); ctx.moveTo(-15, 6); ctx.lineTo(15, 6); ctx.stroke();
      ctx.restore();

      drawDetailedTangerine(ctx, 18, -28 + Math.sin(p.t * 0.25) * 4, 14);
      drawDetailedTangerine(ctx, -38, 16 + Math.cos(p.t * 0.25) * 3, 11);

    } else if (p.kind === 'geyser') {
      // CAPYBARA SP2: Cột suối nước nóng phun thẳng từ dưới đất!
      if (p.t < 12) {
        // Vòng nước sôi cảnh báo
        var warnR = 26 + p.t * 2;
        ctx.fillStyle = 'rgba(72, 202, 228, 0.45)'; ctx.strokeStyle = '#90e0ef'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, -4, warnR, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (var wb = 0; wb < 4; wb++) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc((wb - 1.5) * 16, -8 - ((p.t * 3 + wb * 7) % 24), 4, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        var fade = Math.max(0, 1 - (p.t - 12) / (p.max - 12));
        var h = 210 * Math.min(1, (p.t - 10) / 5);
        ctx.globalAlpha = Math.min(1, fade * 1.4);
        var gg = ctx.createLinearGradient(-34, 0, 34, 0);
        gg.addColorStop(0, '#0096c7'); gg.addColorStop(0.5, '#90e0ef'); gg.addColorStop(1, '#0096c7');
        ctx.fillStyle = gg; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-34, 2); ctx.lineTo(-24, -h); ctx.lineTo(24, -h); ctx.lineTo(34, 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Mũ bọt nước phun tung tóe trên đỉnh cột (vẽ 2 lớp liền mạch sắc nét!)
        var gFoam = [[-22, -h + 2, 15], [0, -h - 10, 22], [22, -h + 2, 15], [-10, -h - 4, 14], [12, -h - 4, 14]];
        ctx.fillStyle = INK;
        gFoam.forEach(function (gf) { ctx.beginPath(); ctx.arc(gf[0], gf[1], gf[2] + 3, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = '#ffffff';
        gFoam.forEach(function (gf) { ctx.beginPath(); ctx.arc(gf[0], gf[1], gf[2], 0, Math.PI * 2); ctx.fill(); });
        // Đế bọt sóng dưới đất
        ctx.fillStyle = '#caf0f8'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, 48, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawDetailedTangerine(ctx, 0, -h - 24, 12);
      }

    } else if (p.kind === 'tangerine') {
      ctx.rotate(p.t * 0.28);
      drawDetailedTangerine(ctx, 0, 0, 17);

    } else if (p.kind === 'brick') {
      // Gạch ống đỏ 6 lỗ có vát cạnh & bụi đỏ
      ctx.rotate(p.t * 0.3);
      ctx.fillStyle = '#c84b31'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-22, -12, 44, 24, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e06d53'; ctx.fillRect(-20, -10, 40, 6);
      ctx.fillStyle = '#6b2214';
      [-12, 0, 12].forEach(function (hx) {
        ctx.beginPath(); ctx.arc(hx, -2, 3, 0, Math.PI * 2); ctx.arc(hx, 6, 3, 0, Math.PI * 2); ctx.fill();
      });

    } else if (p.kind === 'heart') {
      // Tim hồng bóng 3D kèm hào quang sáng
      var scH = 1 + Math.sin(p.t * 0.35) * 0.08;
      ctx.scale(scH, scH);
      var hg = ctx.createRadialGradient(-4, -6, 3, 0, 0, 22);
      hg.addColorStop(0, '#ff9ebb'); hg.addColorStop(0.55, '#ff4d6d'); hg.addColorStop(1, '#c9184a');
      ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 16);
      ctx.bezierCurveTo(-24, -2, -20, -22, 0, -8);
      ctx.bezierCurveTo(20, -22, 24, -2, 0, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(-7, -8, 4.5, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();

    } else if (p.kind === 'taiyaki') {
      // Bánh cá Taiyaki nướng vàng giòn có hoa văn ô lưới!
      ctx.rotate(p.t * 0.24);
      ctx.fillStyle = '#e09132'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -10); ctx.lineTo(-14, 0); ctx.lineTo(-24, 10); ctx.lineTo(-10, 8);
      ctx.quadraticCurveTo(12, 18, 24, 0); ctx.quadraticCurveTo(12, -18, -10, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9c5616'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(8, 9); ctx.moveTo(4, -9); ctx.lineTo(-4, 9); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(14, -3, 2.3, 0, Math.PI * 2); ctx.fill();

    } else if (p.kind === 'slash') {
      // Kiếm khí trăng khuyết sắc bén của Vịt Mài Dao
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      var sg = ctx.createLinearGradient(-16, 0, 26, 0);
      sg.addColorStop(0, 'rgba(72, 202, 228, 0.2)'); sg.addColorStop(0.5, '#48cae4'); sg.addColorStop(1, '#ffffff');
      ctx.fillStyle = sg; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32, -1.25, 1.25);
      ctx.quadraticCurveTo(6, 0, 10, -30);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(2, 0, 28, -1.0, 1.0); ctx.stroke();

    } else if (p.kind === 'knife') {
      // Dao bếp sáng loáng xoay tít (Vịt Mài Dao SP2)
      ctx.rotate(p.t * 0.55 * (p.vx >= 0 ? 1 : -1));
      ctx.fillStyle = '#e2eef8'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(22, -7); ctx.lineTo(18, 6); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -5, 22, 3);
      ctx.fillStyle = '#6c3c1e';
      ctx.beginPath(); ctx.roundRect(-20, -4, 15, 8, 3); ctx.fill(); ctx.stroke();

    } else if (p.kind === 'slipper') {
      // Dép tổ ong huyền thoại (chuẩn lưới lỗ!)
      ctx.rotate(p.t * 0.45);
      ctx.fillStyle = '#f5ecc1'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e3d598';
      ctx.beginPath(); ctx.ellipse(4, 0, 14, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      [[-2, -4], [4, -4], [10, -4], [1, 2], [7, 2], [4, 6]].forEach(function (h) {
        ctx.beginPath(); ctx.arc(h[0], h[1], 1.8, 0, Math.PI * 2); ctx.fill();
      });

    } else if (p.kind === 'lol' || p.kind === 'lolBig') {
      // Bóng thoại comic bùng nổ chữ LOL
      var isB = p.kind === 'lolBig';
      var rL = isB ? 44 : Math.max(20, p.r * 1.1);
      ctx.fillStyle = isB ? '#ff595e' : '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      drawStarPoly(ctx, 10, rL, rL * 0.72); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, 'LOL', 0, 2, isB ? 36 : Math.round(p.r * 1.05), isB ? '#ffd21f' : '#ffffff', INK, isB ? 6 : 5);

    } else if (p.kind === 'trollSign') {
      // Biển báo Troll gài bẫy dưới sàn (Que Cười Ẻ SP2)
      ctx.fillStyle = '#8d5524'; ctx.fillRect(-4, -8, 8, 30); ctx.strokeRect(-4, -8, 8, 30);
      ctx.save(); ctx.translate(0, -18); ctx.rotate(Math.sin(p.t * 0.25) * 0.08);
      ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(24, 0); ctx.lineTo(0, 24); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, 'XD', 0, 1, 16, '#c4261d', INK, 4);
      ctx.restore();

    } else if (p.kind === 'seed') {
      // Hạt hướng dương sọc trắng đen sắc nét
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#2b241d'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.quadraticCurveTo(2, -7, -10, -4); ctx.lineTo(-10, 4); ctx.quadraticCurveTo(2, 7, 12, 0); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fff8e4'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-7, -1.5); ctx.lineTo(7, -0.5); ctx.moveTo(-7, 2); ctx.lineTo(5, 1.5); ctx.stroke();

    } else if (p.kind === 'acorn') {
      // Hạt dẻ Hamster có mũ kẻ caro
      ctx.rotate(p.t * 0.28);
      ctx.fillStyle = '#d48c46'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 4, 13, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6f4518';
      ctx.beginPath(); ctx.arc(0, -4, 14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(2, -24); ctx.stroke();

    } else if (p.kind === 'box') {
      // Thùng carton úp đầu
      ctx.rotate(p.t * 0.2);
      ctx.fillStyle = '#d4a36a'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.fillRect(-20, -18, 40, 36); ctx.strokeRect(-20, -18, 40, 36);
      ctx.fillStyle = '#e8c796'; ctx.fillRect(-5, -18, 10, 36);
      drawStrokeText(ctx, '?', 0, 2, 18, '#ffd21f', INK, 4);

    } else if (p.kind === 'yarn') {
      // Cuộn len gài bẫy (Mèo Ba Tư SP2)
      ctx.rotate(p.t * 0.14);
      var pulseY = 1 + Math.sin(p.t * 0.3) * 0.08;
      ctx.scale(pulseY, pulseY);
      ctx.fillStyle = '#ff8fab'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9184a'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-4, 0, 14, -1.2, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(5, -3, 14, 1.7, 3.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(0, 8, 16, -6); ctx.stroke();

    } else if (p.kind === 'money' || p.kind === 'cashStack') {
      // Cọc tiền xanh lá băng vàng đại gia Hải Ly
      ctx.rotate(p.kind === 'cashStack' ? p.t * 0.28 : Math.sin(p.t * 0.3) * 0.3);
      ctx.fillStyle = '#2d9d54'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-24, -12, 48, 24, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#52b788'; ctx.fillRect(-20, -8, 40, 16);
      ctx.fillStyle = '#ffd21f'; ctx.fillRect(-7, -12, 14, 24); ctx.strokeRect(-7, -12, 14, 24);
      drawStrokeText(ctx, '$', 0, 1, 15, '#1a0f0d', '#ffd21f', 2);

    } else if (p.kind === 'carrot') {
      // Tên lửa cà rốt tăng tốc của Thỏ Vàng
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      // Lửa đẩy phía sau
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-44 - (p.t % 4) * 4, 0); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Cánh lá xanh
      ctx.fillStyle = '#40916c';
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-30, -16); ctx.lineTo(-10, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(-30, 16); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Thân cà rốt cam sáng
      ctx.fillStyle = '#ff7b00';
      ctx.beginPath(); ctx.moveTo(28, 0); ctx.quadraticCurveTo(4, -14, -18, -9); ctx.lineTo(-18, 9); ctx.quadraticCurveTo(4, 14, 28, 0); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c44900'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(4, 3); ctx.moveTo(-6, -7); ctx.lineTo(-6, 5); ctx.stroke();

    } else if (p.kind === 'bambooWave') {
      // Sóng đất gậy trúc của Gấu Trúc SP2
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      var bg = ctx.createLinearGradient(0, -34, 0, 18);
      bg.addColorStop(0, '#95d5b2'); bg.addColorStop(0.5, '#40916c'); bg.addColorStop(1, '#1b4332');
      ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-36, 18); ctx.quadraticCurveTo(-10, -44, 34, -22); ctx.quadraticCurveTo(18, -4, 36, 18); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.moveTo(-14, 12); ctx.quadraticCurveTo(4, -22, 22, -10); ctx.lineTo(14, 12); ctx.closePath(); ctx.fill();

    } else if (p.kind === 'egg') {
      // Trứng gà nổ bùng có dây cháy chậm (Gà Trống SP2)
      ctx.rotate(p.t * 0.25);
      ctx.fillStyle = '#fff3d6'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 2, 15, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(-5, 4, 4, 0, Math.PI * 2); ctx.arc(6, -3, 3.5, 0, Math.PI * 2); ctx.fill();
      // Ngòi nổ lóe tia lửa đỏ vàng
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.quadraticCurveTo(6, -26, 12, -24); ctx.stroke();
      ctx.fillStyle = p.t % 4 < 2 ? '#ff595e' : '#ffd21f';
      ctx.beginPath(); ctx.arc(13, -24, 5, 0, Math.PI * 2); ctx.fill();

    } else if (p.kind === 'rice') {
      // Bao gạo tiếp tế buộc dây đỏ
      ctx.rotate(p.t * 0.2);
      ctx.fillStyle = '#f4e3c1'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-20, -16, 40, 36, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.fillRect(-12, -19, 24, 6); ctx.strokeRect(-12, -19, 24, 6);
      drawStrokeText(ctx, 'GẠO', 0, 4, 13, '#c4261d', INK, 3);

    } else if (p.kind === 'qmark') {
      drawStrokeText(ctx, '?', 0, 0, 48, '#ffd21f', INK, 8);

    } else if (p.kind === 'runner') {
      // ANH ĐƠ ULT: Dân làng Việt Nam đội nón lá cầm chổi/dép chạy ủi cực hài!
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      var runBob = Math.sin(p.t * 0.6) * 4;
      ctx.translate(0, runBob);
      // Bụi chạy dưới chân
      ctx.fillStyle = 'rgba(255, 248, 228, 0.72)';
      ctx.beginPath(); ctx.arc(-26, 20, 10, 0, Math.PI * 2); ctx.arc(-36, 22, 7, 0, Math.PI * 2); ctx.fill();
      // Chân chạy
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
      var leg = Math.sin(p.t * 0.65) * 12;
      ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(-10 - leg, 26); ctx.moveTo(4, 12); ctx.lineTo(12 + leg, 26); ctx.stroke();
      // Áo bà ba / áo thể thao
      var shirts = ['#2b6cb0', '#c4261d', '#2d9d54'];
      ctx.fillStyle = shirts[p.variant || 0]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
      // Đầu mặt quyết chiến
      ctx.fillStyle = '#f4c7a5';
      ctx.beginPath(); ctx.arc(2, -26, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(8, -28, 2.2, 0, Math.PI * 2); ctx.fill();
      // Nón lá vàng chuẩn Việt Nam!
      ctx.fillStyle = '#f4d35e';
      ctx.beginPath(); ctx.moveTo(-22, -34); ctx.lineTo(2, -52); ctx.lineTo(26, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Tay vung vũ khí (chổi / dép)
      ctx.fillStyle = '#f4c7a5';
      ctx.beginPath(); ctx.roundRect(10, -10, 18, 8, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd21f'; ctx.fillRect(24, -22, 8, 24); ctx.strokeRect(24, -22, 8, 24);

    } else if (p.kind === 'truck') {
      // THỎ VÀNG ULT: Xe tải vàng mất phanh vẽ chi tiết anime-comic!
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      // Khói xả & vệt gió
      ctx.fillStyle = 'rgba(220, 225, 235, 0.72)';
      ctx.beginPath(); ctx.arc(-84, 10, 14, 0, Math.PI * 2); ctx.arc(-100, 4, 10, 0, Math.PI * 2); ctx.fill();
      // Đèn pha sáng quắc phía trước
      ctx.fillStyle = 'rgba(255, 240, 150, 0.35)';
      ctx.beginPath(); ctx.moveTo(70, -4); ctx.lineTo(138, -26); ctx.lineTo(138, 18); ctx.closePath(); ctx.fill();
      // Thùng xe vàng rực
      ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(-72, -52, 96, 68, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.fillRect(-72, -16, 96, 12);
      drawStrokeText(ctx, 'MEME', -24, -30, 16, '#fff8e4', INK, 4);
      // Cabin xe bo tròn
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.roundRect(24, -38, 46, 54, [4, 14, 4, 4]); ctx.fill(); ctx.stroke();
      // Kính chắn gió xanh bóng
      ctx.fillStyle = '#90e0ef';
      ctx.beginPath(); ctx.roundRect(36, -30, 26, 22, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(42, -26); ctx.lineTo(52, -12); ctx.stroke();
      // Cản trước & đèn pha
      ctx.fillStyle = '#dee2e6'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.fillRect(62, 6, 12, 10); ctx.strokeRect(62, 6, 12, 10);
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(64, -6, 7, 10); ctx.strokeRect(64, -6, 7, 10);
      // Bánh xe xoay có mâm hợp kim
      [-42, 44].forEach(function (wx) {
        ctx.save(); ctx.translate(wx, 20); ctx.rotate(p.t * 0.6);
        ctx.fillStyle = '#1d1e22'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dee2e6'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.stroke();
        ctx.restore();
      });

    } else if (p.kind === 'cloud') {
      // NGỰA DỰA TƯỜNG ULT: Đám mây bão tố nhiều lớp liền mạch + mưa + tia sét phân nhánh!
      var cPts = [[-32, 2, 24], [-6, -14, 34], [28, -4, 28], [4, 10, 26]];
      ctx.fillStyle = INK;
      cPts.forEach(function (cp) { ctx.beginPath(); ctx.arc(cp[0], cp[1], cp[2] + 3.5, 0, Math.PI * 2); ctx.fill(); });
      var cg = ctx.createLinearGradient(0, -44, 0, 32);
      cg.addColorStop(0, '#5a667d'); cg.addColorStop(1, '#1a202c');
      ctx.fillStyle = cg;
      cPts.forEach(function (cp) { ctx.beginPath(); ctx.arc(cp[0], cp[1], cp[2], 0, Math.PI * 2); ctx.fill(); });
      // Mưa rơi chéo
      ctx.strokeStyle = '#90e0ef'; ctx.lineWidth = 2.5;
      for (var m = -28; m <= 28; m += 14) {
        var ry = 22 + ((p.t * 6 + m * 3) % 52);
        ctx.beginPath(); ctx.moveTo(m, ry); ctx.lineTo(m - 5, ry + 16); ctx.stroke();
      }
      if (p.strike && p.t >= 44 && p.t <= 56) {
        // Sét giáng chói lòa + nhánh phụ
        ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-22, 92); ctx.lineTo(14, 128); ctx.lineTo(-10, 236); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5; ctx.stroke();
        ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-22, 92); ctx.lineTo(-46, 134); ctx.moveTo(14, 128); ctx.lineTo(42, 170); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawDetailedTangerine(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y);
    var tg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    tg.addColorStop(0, '#ffd166'); tg.addColorStop(0.45, '#ff8c24'); tg.addColorStop(1, '#d95d00');
    ctx.fillStyle = tg; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Điểm sáng bóng vỏ quýt
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.32, r * 0.28, r * 0.15, -0.5, 0, Math.PI * 2); ctx.fill();
    // Cuống & lá xanh mướt
    ctx.fillStyle = '#38b000'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 0.92, r * 0.46, r * 0.22, -0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ==================== HIỆU ỨNG TÁC ĐỘNG COMIC (FX) ====================
  function drawFxItem(ctx, fx, groundY) {
    var x = fx.x, y = groundY + fx.y;
    var prog = fx.t / fx.max;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - prog);

    if (fx.type === 'spark' || fx.type === 'sparkBig') {
      var pts = fx.type === 'sparkBig' ? 10 : 8;
      var rOut = (fx.type === 'sparkBig' ? 48 : 30) * (0.65 + prog * 0.65);
      var rIn = rOut * 0.36;
      ctx.translate(x, y); ctx.rotate(prog * 0.45);
      ctx.fillStyle = fx.color || '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      drawStarPoly(ctx, pts, rOut, rIn); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      drawStarPoly(ctx, pts, rOut * 0.56, rIn * 0.48); ctx.fill();

    } else if (fx.type === 'slashX') {
      // Dấu chém X sắc lẹm (Vịt Mài Dao)
      var lenX = (fx.big ? 58 : 36) * (0.7 + prog * 0.5);
      ctx.translate(x, y);
      [-0.75, 0.75].forEach(function (ang) {
        ctx.save(); ctx.rotate(ang);
        ctx.fillStyle = fx.color || '#48cae4'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-lenX, 0); ctx.quadraticCurveTo(0, -10, lenX, 0); ctx.quadraticCurveTo(0, 10, -lenX, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(-lenX * 0.8, 0); ctx.quadraticCurveTo(0, -4, lenX * 0.8, 0); ctx.quadraticCurveTo(0, 4, -lenX * 0.8, 0); ctx.fill();
        ctx.restore();
      });

    } else if (fx.type === 'clawMark') {
      // 3 vết cào sắc bén (Mèo Cam / Chó Chi / Chó Rách)
      ctx.translate(x, y);
      ctx.scale(fx.dir || 1, 1);
      for (var c = -1; c <= 1; c++) {
        ctx.strokeStyle = fx.color || '#ff595e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-26 + c * 6, -24 + c * 12); ctx.quadraticCurveTo(4 + c * 4, c * 10, 28 + c * 6, 22 + c * 12); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      }

    } else if (fx.type === 'giantPalm') {
      // GẤU TRÚC ULT: Bàn tay gấu khổng lồ vả nổ màn hình!
      var scP = (fx.big ? 1.38 : 1.0) * (1.25 - prog * 0.3);
      ctx.translate(x + (fx.dir || 1) * (1 - prog) * 32, y);
      ctx.scale((fx.dir || 1) * scP, scP);
      ctx.fillStyle = '#fff8e4'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      // Lòng bàn tay + 4 ngón tròn kiểu gấu trúc
      ctx.beginPath(); ctx.arc(0, 6, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      [[-22, -22, 10], [-7, -30, 11], [10, -29, 11], [24, -19, 10]].forEach(function (f) {
        ctx.beginPath(); ctx.arc(f[0], f[1], f[2], 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = '#1c1c21';
      ctx.beginPath(); ctx.ellipse(0, 8, 16, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 44 + prog * 26, 0, Math.PI * 2); ctx.stroke();

    } else if (fx.type === 'cameraFrame') {
      // HAMSTER ULT: Khung ngắm máy ảnh Polaroid + đèn flash!
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.65 * (1 - prog)) + ')';
      ctx.fillRect(-68, -56, 136, 112);
      ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
      // 4 góc khung ngắm
      var bw = 58, bh = 46, cl = 18;
      ctx.beginPath();
      ctx.moveTo(-bw, -bh + cl); ctx.lineTo(-bw, -bh); ctx.lineTo(-bw + cl, -bh);
      ctx.moveTo(bw - cl, -bh); ctx.lineTo(bw, -bh); ctx.lineTo(bw, -bh + cl);
      ctx.moveTo(-bw, bh - cl); ctx.lineTo(-bw, bh); ctx.lineTo(-bw + cl, bh);
      ctx.moveTo(bw - cl, bh); ctx.lineTo(bw, bh); ctx.lineTo(bw, bh - cl);
      ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-40, -34, 5, 0, Math.PI * 2); ctx.fill();
      drawStrokeText(ctx, 'REC', -16, -34, 11, '#ffffff', INK, 3);

    } else if (fx.type === 'waterDrop') {
      ctx.translate(x, y);
      ctx.fillStyle = fx.color || '#4cc9f0'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    } else if (fx.type === 'feather') {
      ctx.translate(x, y); ctx.rotate(fx.rot || 0);
      ctx.fillStyle = fx.color || '#ff595e'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    } else if (fx.type === 'healSpark') {
      ctx.translate(x, y);
      ctx.fillStyle = '#72efdd'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(-3, -10, 6, 20); ctx.fillRect(-10, -3, 20, 6);
      ctx.strokeRect(-3, -10, 6, 20); ctx.strokeRect(-10, -3, 20, 6);

    } else if (fx.type === 'coinPop') {
      ctx.translate(x, y);
      ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, '$', 0, 1, 11, INK, '#ffd21f', 1);

    } else if (fx.type === 'armorPulse') {
      ctx.strokeStyle = fx.color || '#ffd21f'; ctx.lineWidth = 6 * (1 - prog * 0.6);
      ctx.beginPath(); ctx.ellipse(x, y, 42 + prog * 28, 56 + prog * 26, 0, 0, Math.PI * 2); ctx.stroke();

    } else if (fx.type === 'koBurst') {
      // Vụ nổ K.O. comic cực hoành tráng (thay hẳn hình con ma cũ!)
      ctx.translate(x, y);
      var kr = 38 + prog * 95;
      ctx.fillStyle = fx.color || '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      drawStarPoly(ctx, 12, kr, kr * 0.45); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      drawStarPoly(ctx, 12, kr * 0.58, kr * 0.25); ctx.fill();
      drawStrokeText(ctx, 'K.O!', 0, 2, 34, '#c4261d', '#ffffff', 6);

    } else if (fx.type === 'koStar') {
      ctx.translate(x, y); ctx.rotate(prog * 5);
      ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      drawStarPoly(ctx, 5, 11, 5); ctx.fill(); ctx.stroke();

    } else if (fx.type === 'pixelSpark') {
      ctx.fillStyle = fx.color || '#ffd21f';
      ctx.fillRect(x - fx.sz * 0.5, y - fx.sz * 0.5, fx.sz, fx.sz);
    } else if (fx.type === 'redDash') {
      ctx.translate(x, y); ctx.rotate(fx.ang || 0);
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
    } else if (fx.type === 'sweat') {
      ctx.translate(x, y);
      ctx.fillStyle = '#7ec8ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.quadraticCurveTo(8, 2, 0, 8); ctx.quadraticCurveTo(-8, 2, 0, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (fx.type === 'block') {
      ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x, y, 18 + prog * 28, 0, Math.PI * 2); ctx.stroke();
    } else if (fx.type === 'ring') {
      var rr = fx.r + (fx.maxR - fx.r) * prog;
      ctx.strokeStyle = fx.color || '#ffd21f'; ctx.lineWidth = 6.5 * (1 - prog * 0.6);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    } else if (fx.type === 'dust') {
      ctx.fillStyle = 'rgba(255, 248, 228, 0.8)';
      ctx.beginPath();
      ctx.arc(x - 12 * prog, y - 6, 13 * (1 - prog * 0.4), 0, Math.PI * 2);
      ctx.arc(x + 14 * prog, y - 4, 11 * (1 - prog * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStarPoly(ctx, pts, rOut, rIn) {
    ctx.beginPath();
    for (var i = 0; i < pts * 2; i++) {
      var ang = (i / (pts * 2)) * Math.PI * 2;
      var rad = i % 2 === 0 ? rOut : rIn;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
  }

  // ==================== VẼ TOÀN KHUNG HÌNH TRẬN ĐẤU ====================
  function renderWorld(canvas, w) {
    var ctx = canvas.getContext('2d');
    var C = window.GAME.CONFIG;
    var W = canvas.width;
    var H = canvas.height;

    var scale = Math.min(W / C.VIEW_W, H / C.VIEW_H);
    var offX = (W - C.VIEW_W * scale) * 0.5;
    var offY = (H - C.VIEW_H * scale) * 0.5;
    var isPortrait = H > W * 1.05;
    var stageTop = 0;
    var stageH = H;

    if (isPortrait) {
      // Màn hình điện thoại dọc: đóng khung sân đấu lớn đẹp ở nửa trên, khớp nền đường & thoáng bảng điều khiển phía dưới!
      stageTop = Math.round(H * 0.064);
      stageH = Math.min(Math.round(H * 0.61), Math.round(C.VIEW_H * scale + H * 0.21));
      offY = stageTop + stageH - Math.round(C.VIEW_H * scale);
    }

    ctx.clearRect(0, 0, W, H);

    var shakeX = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.5 : 0;
    var shakeY = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.2 : 0;

    if (isPortrait) {
      // Nền console arcade tối phía sau & dưới sân đấu
      var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#0b1026');
      bgGrad.addColorStop(0.6, '#131a3a');
      bgGrad.addColorStop(1, '#090d1e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.save();
    if (isPortrait) {
      ctx.beginPath();
      ctx.rect(0, stageTop, W, stageH);
      ctx.clip();
      ctx.translate(shakeX, stageTop + shakeY);
      window.GAME.drawArena(ctx, w.arena, W, stageH, w.camX, w.frame);
    } else {
      ctx.translate(shakeX, shakeY);
      window.GAME.drawArena(ctx, w.arena, W, H, w.camX, w.frame);
    }
    if (w.dark > 0) {
      ctx.fillStyle = 'rgba(8, 10, 26, 0.64)';
      ctx.fillRect(-20, -20, W + 40, stageH + 40);
    }
    ctx.restore();

    if (isPortrait) {
      // Viền ngăn khung sân đấu phong cách comic cực gọn
      ctx.fillStyle = INK;
      ctx.fillRect(0, stageTop - 4, W, 5);
      ctx.fillRect(0, stageTop + stageH, W, 6);
      ctx.fillStyle = '#ffd21f';
      ctx.fillRect(0, stageTop + stageH + 4, W, 3);
    }

    ctx.save();
    ctx.translate(offX + shakeX, offY + shakeY);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.translate(-w.camX, 0);

    w.f.forEach(function (F) {
      var shadowScale = Math.max(0.45, 1 + F.y / 240);
      ctx.fillStyle = 'rgba(15, 12, 18, 0.45)';
      ctx.beginPath();
      ctx.ellipse(F.x, C.GROUND_Y + 4, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    w.f.forEach(function (F) {
      F.trails.forEach(function (tr) {
        drawCharacter(ctx, F.char, tr.x, C.GROUND_Y + tr.y, tr.dir, 1.0, tr.st, tr.mv, tr.t, {
          alpha: (tr.life / 9) * 0.32, isTrail: true, tintColor: tr.color
        });
      });
    });

    var order = w.f[0].st === 'atk' ? [1, 0] : [0, 1];
    order.forEach(function (idx) {
      var F = w.f[idx];
      var enraged = (F.char.passive === 'under30Boost' && F.hp <= F.maxHp * 0.35);
      drawCharacter(ctx, F.char, F.x, C.GROUND_Y + F.y, F.dir, 1.0, F.st, F.mv, F.t, {
        inv: F.inv, flash: F.flash, boxHead: F.boxHead, jailT: F.jailT,
        armorOn: F.armorOn, buffT: F.buffT, enraged: enraged
      });
    });

    if (w.showHitbox) drawDebugBoxes(ctx, w, C.GROUND_Y);

    w.projs.forEach(function (p) { drawProjectile(ctx, p, C.GROUND_Y); });
    w.fx.forEach(function (fx) { drawFxItem(ctx, fx, C.GROUND_Y); });

    w.banners.forEach(function (b) {
      var alpha = Math.min(1, (b.max - b.t) / 10);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawStrokeText(ctx, b.text, b.x, C.GROUND_Y + b.y, b.big ? 27 : 16, b.color, INK, b.big ? 7 : 5);
      ctx.restore();
    });

    ctx.restore();

    drawHUD(ctx, w, C);

    if (w.dark > 18 && w.darkOwner >= 0) {
      ctx.save();
      ctx.fillStyle = w.darkOwner === 0 ? 'rgba(196, 38, 29, 0.92)' : 'rgba(34, 87, 201, 0.92)';
      ctx.fillRect(-100, 152, C.VIEW_W + 200, 76);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeRect(-100, 152, C.VIEW_W + 200, 76);
      drawStrokeText(ctx, w.darkTitle, C.VIEW_W * 0.5, 191, 30, '#ffd21f', INK, 8);
      ctx.restore();
    }

    if (w.phase === 'vs') {
      ctx.fillStyle = 'rgba(15, 18, 42, 0.72)';
      ctx.fillRect(-100, -100, C.VIEW_W + 200, C.VIEW_H + 200);
      drawStrokeText(ctx, w.f[0].char.name.toUpperCase(), 155, 165, 24, '#ffd21f', INK, 7);
      drawStrokeText(ctx, (w.f[0].char.archetype || '').toUpperCase(), 155, 192, 11, '#fff8e4', INK, 4);
      drawStrokeText(ctx, 'VS', 320, 178, 46, '#fff8e4', '#7d120e', 10);
      drawStrokeText(ctx, w.f[1].char.name.toUpperCase(), 485, 165, 24, '#9fd0ff', INK, 7);
      drawStrokeText(ctx, (w.f[1].char.archetype || '').toUpperCase(), 485, 192, 11, '#fff8e4', INK, 4);
      var ar = window.GAME.ARENAS.find(function (a) { return a.id === w.arena; });
      drawStrokeText(ctx, 'SÀN: ' + (ar ? ar.name : w.arena), 320, 244, 16, '#fff8e4', INK, 5);
    } else if (w.phase === 'intro') {
      var label = w.phaseT < 18 ? 'CHIẾN!' : (w.mode === 'boss' ? ('TRÙM ' + (w.bossStreak + 1)) : ('HIỆP ' + w.round));
      drawStrokeText(ctx, label, C.VIEW_W * 0.5, 185, 52, '#ffd21f', '#7d120e', 11);
    }

    ctx.restore();
  }

  function drawDebugBoxes(ctx, w, groundY) {
    var C = window.GAME.CONFIG;
    w.f.forEach(function (F) {
      var bh = F.st === 'crouch' ? C.BODY_H_CROUCH : C.BODY_H_STAND;
      ctx.strokeStyle = 'rgba(70, 235, 120, 0.9)'; ctx.lineWidth = 2;
      ctx.strokeRect(F.x - 28, groundY + F.y - bh, 56, bh);
      if (F.st === 'atk' && F.mv && C.MOVES[F.mv]) {
        var m = window.GAME.Engine.getMoveData(F, F.mv);
        if (F.t >= m.a0 && F.t <= m.a1) {
          ctx.strokeStyle = 'rgba(255, 70, 70, 0.95)';
          var hx = F.dir === 1 ? F.x : F.x - m.rx;
          ctx.strokeRect(hx, groundY + F.y + m.hy - 30, m.rx, 60);
        }
      }
    });
  }

  function drawHUD(ctx, w, C) {
    var f0 = w.f[0], f1 = w.f[1];
    var barW = 248, barH = 22, topY = 14;

    drawHpBar(ctx, 16, topY, barW, barH, f0.hp / f0.maxHp, f0.trailHp / f0.maxHp, true);
    drawHpBar(ctx, C.VIEW_W - 16 - barW, topY, barW, barH, f1.hp / f1.maxHp, f1.trailHp / f1.maxHp, false);

    ctx.fillStyle = INK; ctx.fillRect(C.VIEW_W * 0.5 - 30, 8, 60, 38);
    var secText = w.timerFrames < 0 ? '∞' : String(Math.ceil(w.timerFrames / 60));
    drawStrokeText(ctx, secText, C.VIEW_W * 0.5, 28, 25, '#fff8e4', INK, 4);

    drawStrokeText(ctx, f0.owner.toUpperCase() + ' · ' + f0.char.name.toUpperCase(), 16, 48, 12, '#fff8e4', INK, 4, 'left');
    drawStrokeText(ctx, f1.char.name.toUpperCase() + ' · ' + f1.owner.toUpperCase(), C.VIEW_W - 16, 48, 12, '#fff8e4', INK, 4, 'right');

    // Hiện gợi ý phím tắt PC (trên điện thoại đã có dải hướng dẫn vuốt riêng phía trên cần gạt!)
    if (!(window.GAME.isTouch && window.GAME.isTouch())) {
      drawStrokeText(ctx, 'H: ' + f0.char.spName + '  |  E: ' + (f0.char.sp2Name || 'Chiêu 2'), 16, C.VIEW_H - 50, 9, '#fff8e4', INK, 3.2, 'left');
    }

    if (w.mode !== 'boss' && w.mode !== 'train') {
      for (var r = 0; r < C.ROUNDS_TO_WIN; r++) {
        drawOrb(ctx, C.VIEW_W * 0.5 - 52 - r * 18, 48, w.wins[0] > r);
        drawOrb(ctx, C.VIEW_W * 0.5 + 52 + r * 18, 48, w.wins[1] > r);
      }
    } else if (w.mode === 'boss') {
      drawStrokeText(ctx, 'ĐÃ HẠ ' + w.bossStreak + ' TRÙM', 16, 66, 12, '#ffd21f', INK, 4, 'left');
    }

    drawRageBar(ctx, 16, C.VIEW_H - 22, 224, 14, f0.rage / C.RAGE_MAX, true, w.frame);
    drawRageBar(ctx, C.VIEW_W - 16 - 224, C.VIEW_H - 22, 224, 14, f1.rage / C.RAGE_MAX, false, w.frame);

    if (f1.combo >= 2 && f1.comboShow > 0) {
      drawStrokeText(ctx, f1.combo + ' HIT', 22, 134, 32, '#ffd21f', '#7d120e', 7, 'left');
      drawStrokeText(ctx, Math.round(f1.comboDmg) + ' MÁU', 22, 162, 14, '#fff8e4', INK, 5, 'left');
    }
    if (f0.combo >= 2 && f0.comboShow > 0) {
      drawStrokeText(ctx, f0.combo + ' HIT', C.VIEW_W - 22, 134, 32, '#ffd21f', '#7d120e', 7, 'right');
      drawStrokeText(ctx, Math.round(f0.comboDmg) + ' MÁU', C.VIEW_W - 22, 162, 14, '#fff8e4', INK, 5, 'right');
    }

    if (w.mode === 'train' && f0.inputLog.length > 0) {
      var hist = f0.inputLog.map(function (it) { return it.sym; }).join(' ');
      drawStrokeText(ctx, hist, C.VIEW_W * 0.5, C.VIEW_H - 54, 11, '#ffd21f', INK, 4);
    }
  }

  function drawHpBar(ctx, x, y, w, h, ratio, trailRatio, alignRight) {
    ratio = Math.max(0, Math.min(1, ratio));
    trailRatio = Math.max(ratio, Math.min(1, trailRatio));
    ctx.fillStyle = '#7d120e'; ctx.fillRect(x, y, w, h);
    var tw = w * trailRatio;
    ctx.fillStyle = '#ff6d2e'; ctx.fillRect(alignRight ? x + (w - tw) : x, y, tw, h);
    var hw = w * ratio;
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffe45e'); g.addColorStop(1, '#f5a600');
    ctx.fillStyle = g; ctx.fillRect(alignRight ? x + (w - hw) : x, y, hw, h);
    ctx.strokeStyle = '#fff8e4'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(x, y, w, h);
  }

  function drawOrb(ctx, x, y, lit) {
    ctx.fillStyle = lit ? '#ffd21f' : '#57463c';
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  function drawRageBar(ctx, x, y, w, h, ratio, isLeft, frame) {
    ratio = Math.max(0, Math.min(1, ratio));
    var full = ratio >= 1;
    var pulse = full && Math.floor(frame / 6) % 2 === 0;
    ctx.fillStyle = '#3d221c'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = full ? (pulse ? '#ffffff' : '#ffd21f') : '#f59e0b';
    var fw = w * ratio;
    ctx.fillRect(isLeft ? x : x + (w - fw), y, fw, h);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    for (var i = 1; i < 4; i++) {
      var sx = x + (w / 4) * i;
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx, y + h); ctx.stroke();
    }
    var label = full ? 'ĐẦY NỘ (L)!' : 'NỘ';
    drawStrokeText(ctx, label, isLeft ? x : x + w, y - 10, 11, full ? '#ffd21f' : '#fff8e4', INK, 4, isLeft ? 'left' : 'right');
  }

  return {
    drawCharacter: drawCharacter,
    renderWorld: renderWorld,
    drawStrokeText: drawStrokeText
  };
})();
