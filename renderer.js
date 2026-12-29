/* ============================================================================
 * renderer.js — HỆ THỐNG RENDER SPRITE 6 TƯ THẾ, HIỆU ỨNG COMIC & HUD TRẬN ĐẤU
 *
 * - Tự động phát hoạt ảnh 6 tư thế mượt mà (Idle, Đấm, Đá, Ngồi/Đỡ, Ăn đòn, Thắng/Chiêu)
 *   từ Sprite Sheet 3x2 (.webp) kèm co giãn (squash-stretch), nhún bước đi,
 *   lướt đà tấn công, vệt chém tốc độ và bóng mờ afterimage.
 * - Hỗ trợ cả ảnh nhân vật riêng lẻ hoặc sprite sheet 3x2 người dùng tự tải lên.
 * - Đầy đủ hiệu ứng comic chuẩn game gốc: vụ nổ sao vàng-trắng viền đen, hạt vuông
 *   vàng, tia đỏ tác động, giọt mồ hôi xanh viền đen, song sắt Bonk, suối nước nóng.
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

  // Ánh xạ trạng thái chiến đấu -> ô pose (0..5) trong lưới 3 cột x 2 hàng
  // 0: Idle | 1: Đấm | 2: Đá | 3: Ngồi/Đỡ | 4: Ăn đòn/KO | 5: Thắng/Chiêu đặc biệt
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
        if (sp === 'parry' || sp === 'reflect' || sp === 'taiyaki' || sp === 'heart') return 5;
        return 1;
      }
      if (mv === 'sw') return 3;
      if (mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'jk' || mv === 'fk') return 2;
      return 1;
    }
    return 0;
  }

  // Vẽ 1 nhân vật (ưu tiên ảnh custom -> sprite sheet 3x2 -> nhân vật comic tô bóng)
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

    // 1. Vẽ bằng ảnh Custom của người dùng (nếu có upload trong Xưởng Tùy Chỉnh)
    if (customEntry && customEntry.ready && customEntry.img) {
      if (customEntry.isSheet) {
        drawSheetPose(ctx, customEntry.img, charDef, pose, mv, t, opts);
      } else {
        drawSingleStickerFighter(ctx, customEntry.img, charDef, pose, mv, t, opts);
      }
      drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
      ctx.restore();
      return;
    }

    // 2. Vẽ bằng Sprite Sheet 3x2 sắc nét (sp-*.webp)
    if (sheetEntry && sheetEntry.ready && sheetEntry.img) {
      drawSheetPose(ctx, sheetEntry.img, charDef, pose, mv, t, opts);
      drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
      ctx.restore();
      return;
    }

    // 3. Fallback: Nhân vật comic tô bóng cel-shading độ chi tiết cao
    drawComicFighter(ctx, charDef, pose, mv, t, opts);
    drawAttachedEffects(ctx, charDef, pose, mv, t, opts);
    ctx.restore();
  }

  function drawSheetPose(ctx, img, charDef, pose, mv, t, opts) {
    var idx = pickPoseIndex(charDef, pose, mv);
    var col = idx % 3;
    var row = Math.floor(idx / 3);
    var cw = img.naturalWidth / 3;
    var ch = img.naturalHeight / 2;

    // Tạo độ "uyển chuyển" sống động bằng squash-stretch, nhún bước, nghiêng người, vung đòn!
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
      else if (mv === 'fk') { rot = 0.12; }
    } else if (pose === 'hit') {
      rot = -0.16;
      ox = -8;
      sx = 0.94; sy = 1.06;
    } else if (pose === 'down' || pose === 'ko') {
      oy = -16;
      rot = -1.25;
    } else if (pose === 'win') {
      oy = -Math.abs(Math.sin(t * 0.18)) * 10;
    }

    // Kích thước chuẩn to, rõ, uy lực như game gốc (~176px trên khung 640x400)
    var drawSize = 182;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);

    if (opts.flash > 0) {
      ctx.filter = 'brightness(2.2) contrast(1.1)';
    } else if (opts.tintColor) {
      ctx.filter = 'brightness(1.3) saturate(1.4)';
    }

    ctx.drawImage(img, col * cw, row * ch, cw, ch, -drawSize * 0.5, -drawSize + 8, drawSize, drawSize);
    ctx.filter = 'none';

    // Vệt chém/đấm comic (smear arc) khi ra đòn cho cảm giác lực cực đã!
    if (pose === 'atk' && t >= 4 && t <= 13 && !opts.isTrail) {
      drawAttackSmear(ctx, mv, t);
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
    if (pose === 'atk' && t >= 4 && t <= 13 && !opts.isTrail) drawAttackSmear(ctx, mv, t);
    ctx.restore();
  }

  function drawAttackSmear(ctx, mv, t) {
    ctx.save();
    var isKick = (mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'sw' || mv === 'jk' || mv === 'fk');
    ctx.strokeStyle = isKick ? 'rgba(159, 208, 255, 0.85)' : 'rgba(255, 224, 92, 0.9)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mv === 'up' || mv === 'p3') {
      ctx.arc(30, -90, 44, -1.5, 0.4);
    } else if (mv === 'sw') {
      ctx.arc(36, -18, 48, -0.35, 0.55);
    } else {
      ctx.arc(34, -76, 46, -0.75, 0.65);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawRollerBall(ctx, charDef, dir, scale, t) {
    var art = charDef.art || { body: '#fff9ef', accent: '#b87443' };
    ctx.translate(0, -56 * scale);
    ctx.rotate(t * 0.48 * dir);
    ctx.scale(scale, scale);
    ctx.fillStyle = art.body; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = art.accent;
    ctx.beginPath(); ctx.arc(-18, -16, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 14, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 1.35); ctx.stroke();
  }

  function drawAttachedEffects(ctx, charDef, pose, mv, t, opts) {
    if (opts.isTrail) return;
    if (pose === 'atk' && mv === 'sp' && charDef.spId === 'scooter') drawScooter(ctx);
    if (pose === 'atk' && mv === 'sp' && (charDef.spId === 'longGrab' || charDef.spId === 'pointLong') && t >= 6 && t <= 22) {
      var reach = (charDef.spId === 'pointLong' ? 220 : 205) * Math.sin(Math.min(1, (t - 5) / 14) * Math.PI);
      ctx.save();
      ctx.fillStyle = (charDef.art && charDef.art.body) || '#fff8e4';
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(22, -88, Math.max(26, reach), 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.arc(22 + Math.max(26, reach), -79, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'fishSpin' && t >= 10 && t <= 54) drawGiantSpinFish(ctx, t);
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'laser' && t >= 12 && t <= 50) drawTruthLaser(ctx, t);
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'scream' && t >= 12 && t <= 48) drawSonicScream(ctx, t);
    if (pose === 'atk' && mv === 'sp' && charDef.spId === 'reflect' && t >= 4 && t <= 18) {
      ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(44, -82, 42, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    }
    if (opts.boxHead > 0) drawCardboardBoxHead(ctx, 0, -124);
    if (opts.jailT > 0) drawJailBars(ctx);
  }

  // ==================== NHÂN VẬT COMIC TÔ BÓNG CEL-SHADING (10 NHÂN VẬT CÒN LẠI) ====================
  function drawComicFighter(ctx, charDef, pose, mv, t, opts) {
    var art = charDef.art || { shape: 'panda', body: '#fff', accent: '#1c1c21', ear: 'roundDark', face: 'memePanda', limbs: '#1c1c21' };
    var bob = pose === 'idle' ? Math.sin(t * 0.14) * 3 : (pose === 'walk' ? -Math.abs(Math.sin(t * 0.3)) * 7 : 0);
    var crouchY = (pose === 'crouch' || (pose === 'atk' && mv === 'sw')) ? 28 : 0;
    var lean = pose === 'walk' ? 0.08 : (pose === 'atk' ? 0.16 : (pose === 'hit' ? -0.26 : (pose === 'block' ? -0.1 : 0)));

    ctx.save();
    ctx.scale(1.24, 1.24); // Phóng to chuẩn tỷ lệ ngang hàng sprite WebP!
    if (pose === 'down' || pose === 'ko') { ctx.translate(0, -18); ctx.rotate(-Math.PI * 0.45); }
    else { ctx.translate(0, bob + crouchY); ctx.rotate(lean); }

    var legSwing = pose === 'walk' ? Math.sin(t * 0.32) * 14 : (pose === 'jump' ? 10 : 0);
    var isKick = pose === 'atk' && (mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'sw' || mv === 'jk' || mv === 'fk');
    var ext = pose === 'atk' ? Math.sin(Math.min(1, t / 8) * Math.PI * 0.72) : 0;
    var fillMain = opts.flash > 0 ? '#ffffff' : art.body;

    // Chân tô bóng
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.fillStyle = art.limbs;
    if (art.shape === 'stickman') {
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-15 - legSwing, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -38);
      if (isKick) ctx.lineTo(54 + ext * 18, mv === 'sw' ? -8 : -46);
      else ctx.lineTo(15 + legSwing, 0);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.roundRect(-22 - legSwing * 0.4, -36, 17, 36, 8); ctx.fill(); ctx.stroke();
      if (isKick) {
        ctx.save(); ctx.translate(8, -28); ctx.rotate(mv === 'sw' ? 0.12 : -0.42);
        ctx.beginPath(); ctx.roundRect(0, -8, 48 + ext * 18, 17, 8); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.roundRect(6 + legSwing * 0.4, -36, 17, 36, 8); ctx.fill(); ctx.stroke();
      }
    }

    // Thân & Đầu theo từng loài với cel-shading + viền sáng
    drawComicBody(ctx, art, fillMain, pose, mv, t);

    // Tay
    drawComicArms(ctx, art, pose, mv, t, ext);
    if (pose === 'atk' && t >= 4 && t <= 13 && !opts.isTrail) drawAttackSmear(ctx, mv, t);
    ctx.restore();
  }

  function fillWithCelShadow(ctx, baseColor, cx, cy, rx, ry) {
    ctx.fillStyle = baseColor;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(26, 15, 13, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.45, cy + ry * 0.35, rx * 0.9, ry * 0.85, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.28, cy - ry * 0.42, rx * 0.35, ry * 0.22, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  function drawComicBody(ctx, art, fillMain, pose, mv, t) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;

    if (art.shape === 'panda') {
      ctx.beginPath(); ctx.ellipse(0, -56, 32, 33, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, '#1c1c21', 0, -56, 32, 33);
      ctx.fillStyle = fillMain;
      ctx.beginPath(); ctx.ellipse(3, -52, 23, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1c21';
      ctx.beginPath(); ctx.arc(-22, -110, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(22, -110, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2, -93, 29, 26, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 2, -93, 29, 26);
      drawComicFace(ctx, 'memePanda', 6, -93, pose);
      return;
    }

    if (art.shape === 'capybara') {
      // Capybara Thờ Ơ với trái quýt cam trên đầu!
      ctx.beginPath(); ctx.ellipse(0, -56, 33, 30, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 0, -56, 33, 30);
      ctx.fillStyle = fillMain;
      ctx.beginPath(); ctx.arc(-16, -110, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -110, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Đầu vuông dài đặc trưng Capybara
      ctx.beginPath(); ctx.roundRect(-24, -114, 58, 38, 16);
      fillWithCelShadow(ctx, fillMain, 5, -95, 29, 19);
      // Trái quýt cam cân bằng trên đỉnh đầu!
      ctx.beginPath(); ctx.arc(4, -124, 12, 0, Math.PI * 2);
      fillWithCelShadow(ctx, '#ff8c24', 4, -124, 12, 12);
      ctx.fillStyle = '#38b000';
      ctx.beginPath(); ctx.ellipse(10, -135, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawComicFace(ctx, 'unimpressed', 12, -95, pose);
      return;
    }

    if (art.shape === 'rooster') {
      // Gà Trống Gáy Sớm đeo băng đô đỏ & kính râm!
      ctx.beginPath(); ctx.ellipse(0, -56, 29, 31, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 0, -56, 29, 31);
      // Mào gà đỏ rực
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(-6, -118, 9, 0, Math.PI * 2);
      ctx.arc(5, -123, 11, 0, Math.PI * 2);
      ctx.arc(16, -117, 8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2, -92, 26, 24, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 2, -92, 26, 24);
      // Băng đô đỏ buộc trán
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-23, -106, 48, 8); ctx.strokeRect(-23, -106, 48, 8);
      // Kính râm đen siêu ngầu
      ctx.fillStyle = '#141418';
      ctx.fillRect(-4, -99, 15, 10); ctx.fillRect(14, -99, 15, 10);
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.moveTo(22, -90); ctx.lineTo(42, -84); ctx.lineTo(22, -77); ctx.closePath(); ctx.fill(); ctx.stroke();
      return;
    }

    if (art.shape === 'stickman') {
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, -76); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2, -94, 29, 25, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 2, -94, 29, 25);
      drawComicFace(ctx, 'trollLaugh', 4, -94, pose);
      return;
    }

    if (art.shape === 'chillDog') {
      ctx.beginPath(); ctx.roundRect(-24, -78, 48, 46, 14);
      fillWithCelShadow(ctx, art.accent, 0, -55, 24, 23);
      ctx.beginPath(); ctx.ellipse(-2, -96, 22, 20, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, -2, -96, 22, 20);
      ctx.beginPath(); ctx.ellipse(22, -94, 18, 12, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 22, -94, 18, 12);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(36, -96, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b6340';
      ctx.beginPath(); ctx.ellipse(-18, -94, 8, 17, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawComicFace(ctx, 'chillSmile', 8, -98, pose);
      return;
    }

    // Vịt Mài Dao, Ếch Xanh, Chó Rách, Hamster, Ngựa
    ctx.beginPath(); ctx.ellipse(0, -56, 30, 30, 0, 0, Math.PI * 2);
    fillWithCelShadow(ctx, fillMain, 0, -56, 30, 30);

    if (art.ear === 'dogFlop') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.ellipse(-24, -92, 9, 17, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(26, -92, 9, 17, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'roundSmall') {
      ctx.fillStyle = fillMain;
      ctx.beginPath(); ctx.arc(-18, -110, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(20, -110, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'horseEar') {
      ctx.fillStyle = fillMain;
      ctx.beginPath(); ctx.moveTo(-6, -110); ctx.lineTo(-2, -128); ctx.lineTo(8, -110); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    if (art.shape === 'frog') {
      ctx.beginPath(); ctx.ellipse(2, -92, 31, 22, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 2, -92, 31, 22);
      ctx.beginPath(); ctx.arc(-6, -108, 11, 0, Math.PI * 2); fillWithCelShadow(ctx, fillMain, -6, -108, 11, 11);
      ctx.beginPath(); ctx.arc(16, -108, 11, 0, Math.PI * 2); fillWithCelShadow(ctx, fillMain, 16, -108, 11, 11);
    } else if (art.shape === 'horse') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.moveTo(-14, -112); ctx.lineTo(-34, -86); ctx.lineTo(-16, -66); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(6, -94, 28, 22, 0.15, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 6, -94, 28, 22);
    } else {
      ctx.beginPath(); ctx.ellipse(2, -92, 28, 24, 0, 0, Math.PI * 2);
      fillWithCelShadow(ctx, fillMain, 2, -92, 28, 24);
    }
    drawComicFace(ctx, art.face, 6, -92, pose);
  }

  function drawComicFace(ctx, face, fx, fy, pose) {
    ctx.save(); ctx.translate(fx, fy);
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 2.6;
    if (pose === 'hit' || pose === 'ko' || pose === 'down') {
      ctx.beginPath();
      ctx.moveTo(-12, -8); ctx.lineTo(-4, 0); ctx.moveTo(-4, -8); ctx.lineTo(-12, 0);
      ctx.moveTo(4, -8); ctx.lineTo(12, 0); ctx.moveTo(12, -8); ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.fillStyle = '#c4261d';
      ctx.beginPath(); ctx.ellipse(0, 10, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore(); return;
    }
    if (face === 'menacingDuck') {
      ctx.beginPath(); ctx.arc(-6, -6, 3.2, 0, Math.PI * 2); ctx.arc(10, -6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.ellipse(15, 4, 16, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (face === 'frogSadSmug') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-10, -16, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(12, -16, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-8, -16, 3, 0, Math.PI * 2); ctx.arc(14, -16, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c95e54';
      ctx.beginPath(); ctx.ellipse(4, 6, 18, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (face === 'trollLaugh' || face === 'memePanda') {
      ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(-4, -7); ctx.moveTo(4, -7); ctx.lineTo(15, -10); ctx.stroke();
      ctx.beginPath(); ctx.arc(-9, -3, 3.2, 0, Math.PI * 2); ctx.arc(9, -3, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(1, 9, 13, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(12, 9); ctx.stroke();
    } else if (face === 'unimpressed' || face === 'chillSmile') {
      ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-3, -5); ctx.moveTo(4, -5); ctx.lineTo(14, -5); ctx.stroke();
      ctx.beginPath();
      if (face === 'chillSmile') ctx.arc(4, 5, 8, 0.1, Math.PI * 0.8);
      else ctx.moveTo(-5, 7); ctx.lineTo(8, 6);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-8, -5, 3.5, 0, Math.PI * 2); ctx.arc(9, -5, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(2, 5, 6, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    ctx.restore();
  }

  function drawComicArms(ctx, art, pose, mv, t, ext) {
    ctx.fillStyle = art.limbs; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    if (pose === 'win') {
      ctx.beginPath(); ctx.roundRect(-36, -108, 14, 42, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(22, -108, 14, 42, 7); ctx.fill(); ctx.stroke();
      return;
    }
    if (pose === 'block') {
      ctx.beginPath(); ctx.roundRect(14, -84, 15, 36, 7); ctx.fill(); ctx.stroke();
      return;
    }
    var isPunch = pose === 'atk' && !(mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'sw' || mv === 'jk' || mv === 'fk');
    if (isPunch) {
      var punchLen = (mv === 'slap' || mv === 'sp') ? 54 : 42;
      var py = (mv === 'up' || mv === 'p3') ? -92 : -68;
      var rot = (mv === 'up' || mv === 'p3') ? -0.65 : 0;
      ctx.save(); ctx.translate(16, py); ctx.rotate(rot);
      ctx.beginPath(); ctx.roundRect(0, -8, punchLen + ext * 16, 16, 8); ctx.fill(); ctx.stroke();
      if (art.prop === 'knife') {
        ctx.fillStyle = '#dce6f2';
        ctx.beginPath(); ctx.moveTo(punchLen, -10); ctx.lineTo(punchLen + 32, -4); ctx.lineTo(punchLen + 4, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.roundRect(12, -70, 22, 13, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-24, -64, 18, 13, 6); ctx.fill(); ctx.stroke();
      if (art.prop === 'knife') {
        ctx.fillStyle = '#dce6f2';
        ctx.beginPath(); ctx.moveTo(30, -70); ctx.lineTo(54, -90); ctx.lineTo(38, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }

  function drawScooter(ctx) {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillStyle = '#ff595e';
    ctx.fillRect(-38, -16, 78, 11); ctx.strokeRect(-38, -16, 78, 11);
    ctx.beginPath(); ctx.moveTo(32, -16); ctx.lineTo(42, -68); ctx.lineTo(28, -68); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-24, -4, 9, 0, Math.PI * 2); ctx.arc(34, -4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCardboardBoxHead(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#c9975b'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillRect(-34, -28, 68, 56); ctx.strokeRect(-34, -28, 68, 56);
    ctx.fillStyle = '#a87842'; ctx.fillRect(-34, -28, 68, 11);
    drawStrokeText(ctx, '?', 0, 5, 26, '#ffd21f', INK, 5);
    ctx.restore();
  }

  function drawJailBars(ctx) {
    ctx.save();
    ctx.fillStyle = '#495057'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillRect(-52, -158, 104, 12); ctx.strokeRect(-52, -158, 104, 12);
    for (var bx = -40; bx <= 40; bx += 20) {
      ctx.fillRect(bx - 3, -146, 6, 146); ctx.strokeRect(bx - 3, -146, 6, 146);
    }
    ctx.restore();
  }

  function drawGiantSpinFish(ctx, t) {
    ctx.save(); ctx.translate(0, -82); ctx.rotate(t * 0.55);
    ctx.fillStyle = '#5ab4f2'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(48, 0, 72, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-48, -26); ctx.lineTo(-48, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(88, -7, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawTruthLaser(ctx, t) {
    var pulse = 20 + Math.sin(t * 0.9) * 6;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 210, 31, 0.48)';
    ctx.fillRect(24, -102 - pulse, 740, pulse * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(24, -102 - pulse * 0.45, 740, pulse * 0.9);
    ctx.restore();
  }

  function drawSonicScream(ctx, t) {
    ctx.save();
    for (var i = 0; i < 4; i++) {
      var r = 46 + ((t * 13 + i * 68) % 280);
      ctx.strokeStyle = i % 2 ? '#ffd21f' : '#ffffff'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.arc(28, -88, r, -0.46, 0.46); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== ĐẠN & HIỆU ỨNG COMIC ====================
  function drawProjectile(ctx, p, groundY) {
    var px = p.x, py = groundY + p.y;
    ctx.save(); ctx.translate(px, py);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;

    if (p.kind === 'brick') {
      ctx.rotate(p.t * 0.3);
      ctx.fillStyle = '#b84028';
      ctx.fillRect(-18, -10, 36, 20); ctx.strokeRect(-18, -10, 36, 20);
    } else if (p.kind === 'heart') {
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath(); ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-20, -2, -18, -20, 0, -7);
      ctx.bezierCurveTo(18, -20, 20, -2, 0, 14);
      ctx.fill(); ctx.stroke();
    } else if (p.kind === 'taiyaki') {
      ctx.rotate(p.t * 0.25);
      ctx.fillStyle = '#d98a36';
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'tangerine') {
      ctx.rotate(p.t * 0.3);
      ctx.fillStyle = '#ff8c24';
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38b000';
      ctx.beginPath(); ctx.ellipse(6, -15, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'onsen') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath(); ctx.arc(0, 10, 56, Math.PI, 0); ctx.lineTo(56, 56); ctx.lineTo(-56, 56); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8c24';
      ctx.beginPath(); ctx.arc(-20, -14, 12, 0, Math.PI * 2); ctx.arc(22, -20, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'slash') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#c8f7ff';
      ctx.beginPath(); ctx.arc(0, 0, 26, -1.1, 1.1); ctx.quadraticCurveTo(6, 0, 12, -23); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'slipper') {
      ctx.rotate(p.t * 0.45);
      ctx.fillStyle = '#f2e8a7';
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      for (var d = -9; d <= 9; d += 9) { ctx.beginPath(); ctx.arc(d, 0, 2.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (p.kind === 'lol' || p.kind === 'lolBig') {
      drawStrokeText(ctx, 'LOL', 0, 0, p.kind === 'lolBig' ? 42 : Math.round(p.r * 1.2), '#ffd21f', INK, 6);
    } else if (p.kind === 'seed') {
      ctx.fillStyle = '#4a3a2c';
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'box') {
      ctx.rotate(p.t * 0.2);
      ctx.fillStyle = '#c9975b';
      ctx.fillRect(-20, -18, 40, 36); ctx.strokeRect(-20, -18, 40, 36);
    } else if (p.kind === 'money') {
      ctx.rotate(Math.sin(p.t * 0.3) * 0.3);
      ctx.fillStyle = '#4ec46a';
      ctx.fillRect(-22, -11, 44, 22); ctx.strokeRect(-22, -11, 44, 22);
      ctx.fillStyle = '#ffd21f'; ctx.fillRect(-6, -11, 12, 22);
    } else if (p.kind === 'rice') {
      ctx.rotate(p.t * 0.22);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, 'GẠO', 0, 0, 12, '#c4261d', INK, 3);
    } else if (p.kind === 'qmark') {
      drawStrokeText(ctx, '?', 0, 0, 46, '#ffd21f', INK, 7);
    } else if (p.kind === 'runner') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#f0c8a8'; ctx.beginPath(); ctx.arc(0, -28, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2c4678'; ctx.fillRect(-12, -13, 24, 28); ctx.strokeRect(-12, -13, 24, 28);
    } else if (p.kind === 'truck') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#ffd21f'; ctx.fillRect(-66, -48, 90, 64); ctx.strokeRect(-66, -48, 90, 64);
      ctx.fillStyle = '#ff9f1c'; ctx.fillRect(24, -34, 42, 50); ctx.strokeRect(24, -34, 42, 50);
      ctx.fillStyle = '#9fd0ff'; ctx.fillRect(36, -26, 24, 20); ctx.strokeRect(36, -26, 24, 20);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-38, 20, 15, 0, Math.PI * 2); ctx.arc(40, 20, 15, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'cloud') {
      ctx.fillStyle = '#3b4259';
      ctx.beginPath(); ctx.arc(-26, 0, 26, 0, Math.PI * 2); ctx.arc(0, -10, 32, 0, Math.PI * 2); ctx.arc(28, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 2.5;
      for (var m = -24; m <= 24; m += 12) { ctx.beginPath(); ctx.moveTo(m, 22); ctx.lineTo(m - 4, 44 + ((p.t * 5 + m) % 42)); ctx.stroke(); }
      if (p.strike && p.t >= 44 && p.t <= 56) {
        ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-20, 98); ctx.lineTo(14, 134); ctx.lineTo(-8, 236); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5; ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFxItem(ctx, fx, groundY) {
    var x = fx.x, y = groundY + fx.y;
    var prog = fx.t / fx.max;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - prog);

    if (fx.type === 'spark' || fx.type === 'sparkBig') {
      // Vụ nổ sao comic vàng-trắng viền đen đậm chuẩn game gốc!
      var pts = fx.type === 'sparkBig' ? 10 : 8;
      var rOut = (fx.type === 'sparkBig' ? 46 : 30) * (0.65 + prog * 0.65);
      var rIn = rOut * 0.36;
      ctx.translate(x, y);
      ctx.rotate(prog * 0.45);
      ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      drawStarPoly(ctx, pts, rOut, rIn);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      drawStarPoly(ctx, pts, rOut * 0.56, rIn * 0.48);
      ctx.fill();
    } else if (fx.type === 'pixelSpark') {
      ctx.fillStyle = '#ffd21f';
      ctx.fillRect(x - fx.sz * 0.5, y - fx.sz * 0.5, fx.sz, fx.sz);
    } else if (fx.type === 'redDash') {
      ctx.translate(x, y); ctx.rotate(fx.ang || 0);
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
    } else if (fx.type === 'sweat') {
      // Giọt mồ hôi xanh hình giọt nước viền đen đậm giống screenshot gốc!
      ctx.translate(x, y);
      ctx.fillStyle = '#7ec8ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(8, 2, 0, 8);
      ctx.quadraticCurveTo(-8, 2, 0, -10);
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
    } else if (fx.type === 'flash') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath(); ctx.arc(x, y, 72 * (1 - prog * 0.3), 0, Math.PI * 2); ctx.fill();
    } else if (fx.type === 'ghost') {
      ctx.fillStyle = 'rgba(240, 248, 255, 0.88)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, 18, Math.PI, 0); ctx.lineTo(x + 18, y + 26);
      ctx.lineTo(x + 6, y + 18); ctx.lineTo(x - 6, y + 26); ctx.lineTo(x - 18, y + 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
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

  // ==================== VẼ TOÀN KHUNG HÌNH TRẬN ĐẤU TRÀN MÀN HÌNH ====================
  function renderWorld(canvas, w) {
    var ctx = canvas.getContext('2d');
    var C = window.GAME.CONFIG;
    var W = canvas.width;
    var H = canvas.height;

    // Tính hệ số co giãn giữ chuẩn sân chơi 640px chiều ngang nhưng nền tràn 100% khung!
    var scale = Math.min(W / C.VIEW_W, H / C.VIEW_H);
    var offX = (W - C.VIEW_W * scale) * 0.5;
    var offY = (H - C.VIEW_H * scale) * 0.5;

    ctx.clearRect(0, 0, W, H);

    // 1. Nền sàn đấu vẽ tay TRÀN FULL MÀN HÌNH (không viền đen!)
    var shakeX = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.5 : 0;
    var shakeY = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.2 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    window.GAME.drawArena(ctx, w.arena, W, H, w.camX, w.frame);
    if (w.dark > 0) {
      ctx.fillStyle = 'rgba(8, 10, 26, 0.64)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.restore();

    // 2. Hệ tọa độ sân đấu 640x400 căn đáy + giữa đẹp mắt
    ctx.save();
    ctx.translate(offX + shakeX, offY + shakeY);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.translate(-w.camX, 0);

    // Bóng tròn mềm dưới chân 2 võ sĩ
    w.f.forEach(function (F) {
      var shadowScale = Math.max(0.45, 1 + F.y / 240);
      ctx.fillStyle = 'rgba(15, 12, 18, 0.45)';
      ctx.beginPath();
      ctx.ellipse(F.x, C.GROUND_Y + 4, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bóng mờ tốc độ (afterimage trails)
    w.f.forEach(function (F) {
      F.trails.forEach(function (tr) {
        drawCharacter(ctx, F.char, tr.x, C.GROUND_Y + tr.y, tr.dir, 1.0, tr.st, tr.mv, tr.t, {
          alpha: (tr.life / 9) * 0.32, isTrail: true, tintColor: tr.color
        });
      });
    });

    // Vẽ 2 võ sĩ
    var order = w.f[0].st === 'atk' ? [1, 0] : [0, 1];
    order.forEach(function (idx) {
      var F = w.f[idx];
      drawCharacter(ctx, F.char, F.x, C.GROUND_Y + F.y, F.dir, 1.0, F.st, F.mv, F.t, {
        inv: F.inv, flash: F.flash, boxHead: F.boxHead, jailT: F.jailT
      });
    });

    if (w.showHitbox) drawDebugBoxes(ctx, w, C.GROUND_Y);

    w.projs.forEach(function (p) { drawProjectile(ctx, p, C.GROUND_Y); });
    w.fx.forEach(function (fx) { drawFxItem(ctx, fx, C.GROUND_Y); });

    w.banners.forEach(function (b) {
      var alpha = Math.min(1, (b.max - b.t) / 10);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawStrokeText(ctx, b.text, b.x, C.GROUND_Y + b.y, b.big ? 28 : 17, b.color, INK, b.big ? 7 : 5);
      ctx.restore();
    });

    ctx.restore(); // hết camX

    // 3. HUD Trận đấu
    drawHUD(ctx, w, C);

    // 4. Banner cắt cảnh Tuyệt chiêu
    if (w.dark > 18 && w.darkOwner >= 0) {
      ctx.save();
      ctx.fillStyle = w.darkOwner === 0 ? 'rgba(196, 38, 29, 0.92)' : 'rgba(34, 87, 201, 0.92)';
      ctx.fillRect(-100, 152, C.VIEW_W + 200, 76);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeRect(-100, 152, C.VIEW_W + 200, 76);
      drawStrokeText(ctx, w.darkTitle, C.VIEW_W * 0.5, 191, 30, '#ffd21f', INK, 8);
      ctx.restore();
    }

    // 5. Màn giới thiệu VS & HIỆP
    if (w.phase === 'vs') {
      ctx.fillStyle = 'rgba(15, 18, 42, 0.72)';
      ctx.fillRect(-100, -100, C.VIEW_W + 200, C.VIEW_H + 200);
      drawStrokeText(ctx, w.f[0].char.name.toUpperCase(), 155, 175, 24, '#ffd21f', INK, 7);
      drawStrokeText(ctx, 'VS', 320, 182, 46, '#fff8e4', '#7d120e', 10);
      drawStrokeText(ctx, w.f[1].char.name.toUpperCase(), 485, 175, 24, '#9fd0ff', INK, 7);
      var ar = window.GAME.ARENAS.find(function (a) { return a.id === w.arena; });
      drawStrokeText(ctx, 'SÀN: ' + (ar ? ar.name : w.arena), 320, 240, 16, '#fff8e4', INK, 5);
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

    drawStrokeText(ctx, f0.owner.toUpperCase(), 16, 49, 14, '#fff8e4', INK, 5, 'left');
    drawStrokeText(ctx, f1.owner.toUpperCase(), C.VIEW_W - 16, 49, 14, '#fff8e4', INK, 5, 'right');

    if (w.mode !== 'boss' && w.mode !== 'train') {
      for (var r = 0; r < C.ROUNDS_TO_WIN; r++) {
        drawOrb(ctx, C.VIEW_W * 0.5 - 52 - r * 18, 48, w.wins[0] > r);
        drawOrb(ctx, C.VIEW_W * 0.5 + 52 + r * 18, 48, w.wins[1] > r);
      }
    } else if (w.mode === 'boss') {
      drawStrokeText(ctx, 'ĐÃ HẠ ' + w.bossStreak + ' TRÙM', 16, 68, 13, '#ffd21f', INK, 5, 'left');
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

    // Lịch sử bấm phím trực tiếp trong Tập Combo (giúp tập ↓→J / ←→J / J-J-J cực dễ!)
    if (w.mode === 'train' && f0.inputLog.length > 0) {
      var hist = f0.inputLog.map(function (it) { return it.sym; }).join(' ');
      drawStrokeText(ctx, hist, C.VIEW_W * 0.5, C.VIEW_H - 36, 12, '#ffd21f', INK, 4);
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
    var label = full ? 'ĐẦY NỘ!' : 'NỘ';
    drawStrokeText(ctx, label, isLeft ? x : x + w, y - 10, 12, full ? '#ffd21f' : '#fff8e4', INK, 4, isLeft ? 'left' : 'right');
  }

  return {
    drawCharacter: drawCharacter,
    renderWorld: renderWorld,
    drawStrokeText: drawStrokeText
  };
})();
