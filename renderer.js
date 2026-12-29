/* ============================================================================
 * renderer.js — VẼ NHÂN VẬT COMIC, CHIÊU THỨC, HIỆU ỨNG VFX & HUD TRẬN ĐẤU
 * Hỗ trợ vẽ 19 nhân vật comic sống động + tự động hiển thị ảnh riêng nếu có.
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

  // ==================== VẼ 1 NHÂN VẬT (ĐỦ TƯ THẾ & BIỂU CẢM) ====================
  // pose: 'idle' | 'walk' | 'crouch' | 'jump' | 'atk' | 'hit' | 'block' | 'down' | 'ko' | 'win'
  function drawCharacter(ctx, charDef, x, y, dir, scale, pose, mv, t, opts) {
    opts = opts || {};
    var customEntry = window.GAME.CHAR_IMAGES[charDef.id];
    var art = charDef.art || { shape: 'roundBlob', body: '#829c84', accent: '#555', ear: 'none', face: 'grumpyLip', limbs: '#777' };

    ctx.save();
    ctx.translate(x, y);

    // Mèo Ú cuộn tròn thành quả bóng lăn (Ult Xe lu)
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'roller' && t >= 8 && t <= 66) {
      ctx.translate(0, -48 * scale);
      ctx.rotate(t * 0.45 * dir);
      ctx.scale(scale, scale);
      ctx.fillStyle = art.body;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.arc(-16, -14, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(18, 12, 14, 0, Math.PI * 2); ctx.fill();
      // Vệt tốc độ
      ctx.strokeStyle = '#ffd21f';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 1.3); ctx.stroke();
      ctx.restore();
      return;
    }

    // Chớp trắng khi bị đánh hoặc nhấp nháy bất tử
    if (opts.inv && opts.inv > 0 && Math.floor(t / 3) % 2 === 0 && pose !== 'atk') {
      ctx.globalAlpha = 0.62;
    }

    ctx.scale(dir * scale, scale);

    // Nếu người dùng đã gắn ảnh nhân vật riêng (avatarImage)
    if (customEntry && customEntry.ready && customEntry.img) {
      drawCustomImageFighter(ctx, customEntry.img, pose, mv, t, opts.flash);
      if (opts.boxHead > 0) drawCardboardBoxHead(ctx, 0, -96);
      ctx.restore();
      return;
    }

    // Biến dạng hoạt ảnh theo trạng thái
    var bob = pose === 'idle' ? Math.sin(t * 0.14) * 2.5 : (pose === 'walk' ? Math.abs(Math.sin(t * 0.28)) * -5 : 0);
    var crouchY = (pose === 'crouch' || (pose === 'atk' && mv === 'sw')) ? 24 : 0;
    var lean = 0;
    if (pose === 'walk') lean = 0.08;
    else if (pose === 'atk') lean = (mv === 'k3' || mv === 'fk' || mv === 'sp') ? 0.18 : 0.12;
    else if (pose === 'hit') lean = -0.26;
    else if (pose === 'block') lean = -0.10;
    else if (pose === 'down' || pose === 'ko') {
      ctx.translate(0, -18);
      ctx.rotate(-Math.PI * 0.46);
    }

    ctx.translate(0, bob + crouchY);
    if (pose !== 'down' && pose !== 'ko') ctx.rotate(lean);

    // Hiệu ứng đặc biệt gắn trên người (xe trượt Chó Chi, cá khổng lồ Mèo Cá, tia sáng Mèo Chói)
    if (pose === 'atk' && mv === 'sp' && charDef.spId === 'scooter') {
      drawScooter(ctx);
    }

    var legSwing = pose === 'walk' ? Math.sin(t * 0.3) * 14 : (pose === 'jump' ? 10 : 0);
    var isKick = pose === 'atk' && (mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'sw' || mv === 'jk' || mv === 'fk');
    var isPunch = pose === 'atk' && !isKick;
    var ext = isPunch || isKick ? Math.sin(Math.min(1, t / 8) * Math.PI * 0.7) : 0;

    // 1. Chân sau & Chân trước
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    drawLegs(ctx, art, legSwing, isKick, mv, ext, pose);

    // 2. Đuôi (nếu là mèo / chó / hải ly / ngựa)
    if (art.shape === 'cat' || art.shape === 'chibiCat' || art.shape === 'chubbyCat' || art.shape === 'fluffyCat') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-26, -30); ctx.quadraticCurveTo(-52, -38 - Math.sin(t * 0.18) * 8, -46, -64); ctx.stroke();
      ctx.strokeStyle = art.body;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (art.shape === 'beaver') {
      ctx.fillStyle = '#9c5a6c'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(-30, -24, 15, 8, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 3. Thân & Đầu theo từng kiểu hình dáng
    drawBodyAndHead(ctx, art, pose, mv, t, opts.flash);

    // 4. Tay (nắm đấm, đỡ, giơ tay chiến thắng, hoặc tay dài Mèo Cá / chỉ mặt Thỏ Hồng)
    drawArms(ctx, charDef, art, pose, mv, t, ext);

    // 5. Hộp carton úp đầu (chiêu của Mèo Ba Tư)
    if (opts.boxHead > 0) {
      drawCardboardBoxHead(ctx, 0, -96);
    }

    // 6. Hiệu ứng vũ khí/chùm tia gắn liền đòn đánh
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'fishSpin' && t >= 10 && t <= 54) {
      drawGiantSpinFish(ctx, t);
    }
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'laser' && t >= 12 && t <= 50) {
      drawTruthLaser(ctx, t);
    }
    if (pose === 'atk' && mv === 'ult' && charDef.ultId === 'scream' && t >= 12 && t <= 48) {
      drawSonicScream(ctx, t);
    }
    if (pose === 'atk' && mv === 'sp' && charDef.spId === 'reflect' && t >= 4 && t <= 18) {
      ctx.strokeStyle = '#9fd0ff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(36, -68, 34, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    }

    ctx.restore();
  }

  function drawCustomImageFighter(ctx, img, pose, mv, t, flash) {
    var bob = pose === 'idle' ? Math.sin(t * 0.14) * 3 : (pose === 'walk' ? Math.abs(Math.sin(t * 0.28)) * -6 : 0);
    var sy = (pose === 'crouch' || (pose === 'atk' && mv === 'sw')) ? 0.72 : 1;
    var sx = pose === 'atk' ? 1.12 : 1;
    var rot = pose === 'hit' ? -0.25 : (pose === 'atk' ? 0.12 : (pose === 'down' || pose === 'ko' ? -1.45 : 0));
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    var h = 114;
    var ratio = img.width / Math.max(1, img.height);
    var w = Math.min(126, Math.max(72, h * ratio));
    ctx.drawImage(img, -w * 0.5, -h, w, h);
    if (flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(-w * 0.5, -h, w, h);
    }
    ctx.restore();
  }

  function drawLegs(ctx, art, swing, isKick, mv, ext, pose) {
    ctx.fillStyle = art.limbs;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;

    if (art.shape === 'stickman') {
      ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-14 - swing, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -38);
      if (isKick) ctx.lineTo(52 + ext * 18, mv === 'sw' ? -8 : -44);
      else ctx.lineTo(14 + swing, 0);
      ctx.stroke();
      return;
    }

    // Chân trụ (sau)
    ctx.beginPath();
    ctx.roundRect(-22 - swing * 0.4, -34, 16, 34, 7);
    ctx.fill(); ctx.stroke();

    // Chân trước (đá ra nếu isKick)
    if (isKick) {
      ctx.save();
      ctx.translate(8, -28);
      ctx.rotate(mv === 'sw' ? 0.12 : (mv === 'k1' ? -0.55 : -0.35));
      ctx.beginPath();
      ctx.roundRect(0, -8, 46 + ext * 18, 16, 8);
      ctx.fill(); ctx.stroke();
      // Hiệu ứng vệt đá
      ctx.strokeStyle = '#ffd21f';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(46 + ext * 14, 0, 12, -0.9, 0.9); ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.roundRect(6 + swing * 0.4, -34, 16, 34, 7);
      ctx.fill(); ctx.stroke();
    }
  }

  function drawBodyAndHead(ctx, art, pose, mv, t, flash) {
    var bodyFill = flash > 0 ? '#ffffff' : art.body;
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;

    if (art.shape === 'roundBlob') {
      // Mặt Xanh: thân tròn vo đáng yêu
      ctx.beginPath(); ctx.ellipse(0, -64, 42, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Tai cụp đen
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(-26, -98, 13, 6, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(24, -99, 13, 6, 0.35, 0, Math.PI * 2); ctx.fill();
      drawFace(ctx, art.face, 4, -68, pose, mv, t);
      return;
    }

    if (art.shape === 'stickman') {
      // Que Cười Ẻ: thân que + đầu meme to
      ctx.strokeStyle = INK; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, -76); ctx.stroke();
      ctx.fillStyle = bodyFill; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(2, -94, 28, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawFace(ctx, art.face, 4, -94, pose, mv, t);
      return;
    }

    if (art.shape === 'humanoid') {
      // Anh Đơ: thân trần + quần đùi xanh navy
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.roundRect(-20, -78, 40, 46, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.roundRect(-21, -48, 42, 20, 5); ctx.fill(); ctx.stroke();
      // Đầu trọc nhẵn bóng
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.ellipse(2, -98, 20, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawFace(ctx, art.face, 6, -98, pose, mv, t);
      return;
    }

    if (art.shape === 'panda') {
      // Gấu Trúc huyền thoại: thân trắng đai vai đen + đầu tròn tai đen
      ctx.fillStyle = '#1c1c21';
      ctx.beginPath(); ctx.ellipse(0, -56, 31, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.ellipse(2, -52, 23, 24, 0, 0, Math.PI * 2); ctx.fill();
      // Tai gấu đen
      ctx.fillStyle = '#1c1c21';
      ctx.beginPath(); ctx.arc(-22, -108, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(22, -108, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Đầu trắng
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.ellipse(2, -92, 28, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawFace(ctx, art.face, 6, -92, pose, mv, t);
      return;
    }

    if (art.shape === 'chillDog') {
      // Chill Guy: áo len xám + quần jean xanh + mặt chó dài điềm tĩnh
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.roundRect(-24, -78, 48, 46, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = bodyFill;
      // Đầu chó mõm dài
      ctx.beginPath(); ctx.ellipse(-2, -96, 22, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(22, -94, 18, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Mũi đen tròn
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(36, -96, 6, 0, Math.PI * 2); ctx.fill();
      // Tai cụp
      ctx.fillStyle = '#8b6340';
      ctx.beginPath(); ctx.ellipse(-18, -94, 8, 17, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawFace(ctx, art.face, 8, -98, pose, mv, t);
      return;
    }

    // Các nhân vật thú meme dễ thương còn lại (Mèo, Thỏ, Chó, Vịt, Ếch, Hải Ly, Hamster, Ngựa)
    var wBody = (art.shape === 'chubbyCat' || art.shape === 'hamster' || art.shape === 'fluffyCat') ? 34 : 27;
    ctx.fillStyle = bodyFill;
    ctx.beginPath(); ctx.ellipse(0, -56, wBody, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Bụng sáng hoặc vằn
    if (art.shape === 'beaver' || art.shape === 'hamster') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.ellipse(4, -52, 18, 19, 0, 0, Math.PI * 2); ctx.fill();
    } else if (art.stripe) {
      ctx.strokeStyle = art.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(-2, -62); ctx.moveTo(-16, -52); ctx.lineTo(-4, -50); ctx.stroke();
    } else if (art.shape === 'chubbyCat') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.arc(-16, -58, 12, 0, Math.PI * 2); ctx.fill();
    }

    // Vẽ Tai theo loại
    drawEars(ctx, art, bodyFill);

    // Vẽ Đầu
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    if (art.shape === 'horse') {
      ctx.beginPath(); ctx.ellipse(6, -94, 28, 22, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Bờm ngựa bay
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.moveTo(-14, -112); ctx.lineTo(-32, -88); ctx.lineTo(-16, -68); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (art.shape === 'frog') {
      ctx.beginPath(); ctx.ellipse(2, -92, 31, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Mắt lồi ếch
      ctx.beginPath(); ctx.arc(-6, -108, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -108, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.shape === 'fluffyCat') {
      // Mèo Ba Tư đầu bông xù
      for (var fl = 0; fl < 8; fl++) {
        var ang = (fl / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(2 + Math.cos(ang) * 20, -92 + Math.sin(ang) * 16, 13, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(2, -92, 29, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(2, -92, 28, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Kẹp tóc cá nhỏ của Mèo Cá
    if (art.prop === 'miniFish') {
      ctx.fillStyle = art.accent; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(18, -110, 9, 5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    drawFace(ctx, art.face, 6, -92, pose, mv, t);
  }

  function drawEars(ctx, art, bodyFill) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    if (art.ear === 'catPoint') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.moveTo(-20, -106); ctx.lineTo(-16, -128); ctx.lineTo(-2, -112); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -112); ctx.lineTo(22, -128); ctx.lineTo(24, -104); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'catRound') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.arc(-16, -112, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(18, -112, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'rabbitLong') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.ellipse(-10, -128, 8, 22, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(14, -128, 8, 22, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'dogWide') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.moveTo(-18, -104); ctx.lineTo(-36, -118); ctx.lineTo(-24, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -104); ctx.lineTo(38, -118); ctx.lineTo(26, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'dogFlop') {
      ctx.fillStyle = art.accent;
      ctx.beginPath(); ctx.ellipse(-24, -92, 9, 17, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(26, -92, 9, 17, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'roundSmall') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.arc(-18, -110, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(20, -110, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (art.ear === 'horseEar') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.moveTo(-6, -110); ctx.lineTo(-2, -128); ctx.lineTo(8, -110); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawFace(ctx, face, fx, fy, pose, mv, t) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 2.6;

    // Khi bị ăn đòn hoặc KO -> mặt xỉu X_X
    if (pose === 'hit' || pose === 'ko' || pose === 'down') {
      ctx.beginPath();
      ctx.moveTo(-12, -8); ctx.lineTo(-4, 0); ctx.moveTo(-4, -8); ctx.lineTo(-12, 0);
      ctx.moveTo(4, -8); ctx.lineTo(12, 0); ctx.moveTo(12, -8); ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.fillStyle = '#c4261d';
      ctx.beginPath(); ctx.ellipse(0, 10, 8, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      return;
    }

    if (face === 'grumpyLip') {
      // Mắt lờ đờ + môi dày bĩu cực hề của Mặt Xanh
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-10, -8, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(10, -8, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-9, -8, 2.5, 0, Math.PI * 2); ctx.arc(11, -8, 2.5, 0, Math.PI * 2); ctx.fill();
      // Mũi đen
      ctx.beginPath(); ctx.ellipse(0, -1, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
      // Môi bĩu hồng
      ctx.fillStyle = '#f2cdc4';
      ctx.beginPath(); ctx.ellipse(0, 10, 11, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(6, 10); ctx.stroke();
    } else if (face === 'menacingDuck') {
      // Mỏ vịt cam + mắt nhìn xéo nguy hiểm
      ctx.beginPath(); ctx.arc(-6, -6, 3.2, 0, Math.PI * 2); ctx.arc(10, -6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.ellipse(14, 4, 15, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (face === 'frogSadSmug') {
      // Mắt ếch + môi đỏ mọng
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-10, -16, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(12, -16, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-8, -16, 3, 0, Math.PI * 2); ctx.arc(14, -16, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c95e54';
      ctx.beginPath(); ctx.ellipse(4, 6, 18, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (face === 'trollLaugh' || face === 'memePanda') {
      // Khuôn mặt meme huyền thoại (lông mày nhíu + miệng cười ngoác)
      ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-4, -7); ctx.moveTo(4, -7); ctx.lineTo(14, -10); ctx.stroke();
      ctx.beginPath(); ctx.arc(-9, -3, 3, 0, Math.PI * 2); ctx.arc(9, -3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(1, 9, 12, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, 9); ctx.lineTo(11, 9); ctx.stroke();
    } else if (face === 'squintSmug' || face === 'unimpressed' || face === 'deadpanSass' || face === 'chillSmile') {
      // Mắt híp / mặt lạnh khinh bỉ
      ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-4, -5); ctx.moveTo(4, -5); ctx.lineTo(13, -5); ctx.stroke();
      ctx.beginPath();
      if (face === 'chillSmile') ctx.arc(4, 5, 8, 0.1, Math.PI * 0.8);
      else ctx.moveTo(-5, 7); ctx.lineTo(7, 6);
      ctx.stroke();
    } else {
      // Mắt tròn sinh động + miệng biểu cảm
      ctx.beginPath(); ctx.arc(-8, -5, 3.5, 0, Math.PI * 2); ctx.arc(9, -5, 3.5, 0, Math.PI * 2); ctx.fill();
      if (pose === 'atk') {
        ctx.fillStyle = '#c4261d';
        ctx.beginPath(); ctx.arc(2, 8, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(2, 5, 6, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawArms(ctx, charDef, art, pose, mv, t, ext) {
    ctx.fillStyle = art.limbs;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;

    // Tư thế giơ 2 tay ăn mừng
    if (pose === 'win') {
      ctx.beginPath(); ctx.roundRect(-36, -108, 14, 42, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(22, -108, 14, 42, 7); ctx.fill(); ctx.stroke();
      return;
    }

    // Tư thế đỡ đòn
    if (pose === 'block') {
      ctx.beginPath(); ctx.roundRect(14, -84, 15, 36, 7); ctx.fill(); ctx.stroke();
      return;
    }

    // Chiêu tay dài lôi cổ (Mèo Cá) hoặc Chỉ mặt đặt tên (Thỏ Hồng)
    if (pose === 'atk' && mv === 'sp' && (charDef.spId === 'longGrab' || charDef.spId === 'pointLong') && t >= 6 && t <= 22) {
      var reach = (charDef.spId === 'pointLong' ? 215 : 195) * Math.sin(Math.min(1, (t - 5) / 14) * Math.PI);
      ctx.beginPath(); ctx.roundRect(14, -76, Math.max(24, reach), 14, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.arc(14 + Math.max(24, reach), -69, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      return;
    }

    // Đòn đấm / móc / tát
    var isPunch = pose === 'atk' && !(mv === 'k1' || mv === 'k2' || mv === 'k3' || mv === 'sw' || mv === 'jk' || mv === 'fk');
    var armBaseY = art.shape === 'roundBlob' ? -52 : -68;
    if (isPunch) {
      var punchLen = (mv === 'slap' || mv === 'sp') ? 54 : 42;
      var py = (mv === 'up' || mv === 'p3') ? armBaseY - 20 : armBaseY;
      var rot = (mv === 'up' || mv === 'p3') ? -0.65 : 0;
      ctx.save();
      ctx.translate(art.shape === 'roundBlob' ? 28 : 16, py);
      ctx.rotate(rot);
      ctx.beginPath(); ctx.roundRect(0, -8, punchLen + ext * 16, 16, 8); ctx.fill(); ctx.stroke();
      // Cầm dao cho Vịt Mài Dao
      if (art.prop === 'knife') {
        ctx.fillStyle = '#dce6f2';
        ctx.beginPath(); ctx.moveTo(punchLen, -10); ctx.lineTo(punchLen + 30, -4); ctx.lineTo(punchLen + 4, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    } else {
      // Tư thế thủ quyền bình thường
      var restX = art.shape === 'roundBlob' ? 24 : 12;
      ctx.beginPath(); ctx.roundRect(restX, armBaseY - 2, 22, 13, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(art.shape === 'roundBlob' ? -44 : -24, armBaseY + 4, 18, 13, 6); ctx.fill(); ctx.stroke();
      if (art.prop === 'knife') {
        ctx.fillStyle = '#dce6f2';
        ctx.beginPath(); ctx.moveTo(30, -70); ctx.lineTo(52, -88); ctx.lineTo(38, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }

  function drawScooter(ctx) {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.fillStyle = '#ff595e';
    ctx.fillRect(-30, -14, 66, 9); ctx.strokeRect(-30, -14, 66, 9);
    ctx.beginPath(); ctx.moveTo(26, -14); ctx.lineTo(34, -56); ctx.lineTo(22, -56); ctx.stroke();
    ctx.fillStyle = '#1a0f0d';
    ctx.beginPath(); ctx.arc(-20, -4, 8, 0, Math.PI * 2); ctx.arc(28, -4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCardboardBoxHead(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#c9975b';
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.fillRect(-32, -26, 64, 52); ctx.strokeRect(-32, -26, 64, 52);
    ctx.fillStyle = '#a87842';
    ctx.fillRect(-32, -26, 64, 10);
    drawStrokeText(ctx, '?', 0, 4, 24, '#ffd21f', INK, 5);
    ctx.restore();
  }

  function drawGiantSpinFish(ctx, t) {
    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(t * 0.55);
    ctx.fillStyle = '#5ab4f2'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(42, 0, 62, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-42, -22); ctx.lineTo(-42, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(76, -6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawTruthLaser(ctx, t) {
    var pulse = 18 + Math.sin(t * 0.9) * 5;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 210, 31, 0.45)';
    ctx.fillRect(20, -92 - pulse, 720, pulse * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(20, -92 - pulse * 0.45, 720, pulse * 0.9);
    ctx.restore();
  }

  function drawSonicScream(ctx, t) {
    ctx.save();
    for (var i = 0; i < 4; i++) {
      var r = 40 + ((t * 12 + i * 65) % 260);
      ctx.strokeStyle = i % 2 ? '#ffd21f' : '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(24, -76, r, -0.45, 0.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== VẼ ĐẠN & HIỆU ỨNG ====================
  function drawProjectile(ctx, p, groundY) {
    var px = p.x;
    var py = groundY + p.y;
    ctx.save();
    ctx.translate(px, py);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    if (p.kind === 'brick') {
      ctx.rotate(p.t * 0.3);
      ctx.fillStyle = '#b84028';
      ctx.fillRect(-16, -9, 32, 18); ctx.strokeRect(-16, -9, 32, 18);
    } else if (p.kind === 'heart') {
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-18, -2, -16, -18, 0, -6);
      ctx.bezierCurveTo(16, -18, 18, -2, 0, 12);
      ctx.fill(); ctx.stroke();
    } else if (p.kind === 'taiyaki') {
      ctx.rotate(p.t * 0.25);
      ctx.fillStyle = '#d98a36';
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'slash') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#c8f7ff';
      ctx.beginPath(); ctx.arc(0, 0, 24, -1.1, 1.1); ctx.quadraticCurveTo(6, 0, 11, -21); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'slipper') {
      ctx.rotate(p.t * 0.45);
      ctx.fillStyle = '#f2e8a7';
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      for (var d = -8; d <= 8; d += 8) { ctx.beginPath(); ctx.arc(d, 0, 2, 0, Math.PI * 2); ctx.fill(); }
    } else if (p.kind === 'lol' || p.kind === 'lolBig') {
      var sz = p.kind === 'lolBig' ? 38 : Math.round(p.r * 1.15);
      drawStrokeText(ctx, 'LOL', 0, 0, sz, '#ffd21f', INK, 6);
    } else if (p.kind === 'seed') {
      ctx.fillStyle = '#4a3a2c';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (p.kind === 'box') {
      ctx.rotate(p.t * 0.2);
      ctx.fillStyle = '#c9975b';
      ctx.fillRect(-18, -16, 36, 32); ctx.strokeRect(-18, -16, 36, 32);
    } else if (p.kind === 'money') {
      ctx.rotate(Math.sin(p.t * 0.3) * 0.3);
      ctx.fillStyle = '#4ec46a';
      ctx.fillRect(-20, -10, 40, 20); ctx.strokeRect(-20, -10, 40, 20);
      ctx.fillStyle = '#ffd21f'; ctx.fillRect(-6, -10, 12, 20);
    } else if (p.kind === 'rice') {
      ctx.rotate(p.t * 0.22);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 8); ctx.fill(); ctx.stroke();
      drawStrokeText(ctx, 'GẠO', 0, 0, 11, '#c4261d', INK, 3);
    } else if (p.kind === 'qmark') {
      drawStrokeText(ctx, '?', 0, 0, 44, '#ffd21f', INK, 7);
    } else if (p.kind === 'runner') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#f0c8a8';
      ctx.beginPath(); ctx.arc(0, -24, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2c4678';
      ctx.fillRect(-10, -11, 20, 24); ctx.strokeRect(-10, -11, 20, 24);
    } else if (p.kind === 'truck') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = '#ffd21f';
      ctx.fillRect(-62, -46, 86, 60); ctx.strokeRect(-62, -46, 86, 60);
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(24, -32, 38, 46); ctx.strokeRect(24, -32, 38, 46);
      ctx.fillStyle = '#9fd0ff';
      ctx.fillRect(34, -24, 22, 18); ctx.strokeRect(34, -24, 22, 18);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-36, 18, 14, 0, Math.PI * 2); ctx.arc(38, 18, 14, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'cloud') {
      // Mây đen Suy + tia sét
      ctx.fillStyle = '#3b4259';
      ctx.beginPath();
      ctx.arc(-24, 0, 24, 0, Math.PI * 2);
      ctx.arc(0, -10, 30, 0, Math.PI * 2);
      ctx.arc(26, 0, 24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Hạt mưa buồn
      ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 2;
      for (var m = -24; m <= 24; m += 12) {
        ctx.beginPath(); ctx.moveTo(m, 22); ctx.lineTo(m - 4, 42 + ((p.t * 5 + m) % 40)); ctx.stroke();
      }
      if (p.strike && p.t >= 44 && p.t <= 56) {
        ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-18, 95); ctx.lineTo(14, 130); ctx.lineTo(-8, 230); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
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
      var pts = fx.type === 'sparkBig' ? 10 : 7;
      var rOut = (fx.type === 'sparkBig' ? 38 : 24) * (0.6 + prog * 0.7);
      var rIn = rOut * 0.42;
      ctx.translate(x, y);
      ctx.rotate(prog * 0.6);
      ctx.fillStyle = fx.type === 'sparkBig' ? '#ffd21f' : '#fff8e4';
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var i = 0; i < pts * 2; i++) {
        var ang = (i / (pts * 2)) * Math.PI * 2;
        var rad = i % 2 === 0 ? rOut : rIn;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (fx.type === 'block') {
      ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, y, 16 + prog * 24, 0, Math.PI * 2); ctx.stroke();
    } else if (fx.type === 'ring') {
      var rr = fx.r + (fx.maxR - fx.r) * prog;
      ctx.strokeStyle = fx.color || '#ffd21f'; ctx.lineWidth = 6 * (1 - prog * 0.6);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    } else if (fx.type === 'dust') {
      ctx.fillStyle = 'rgba(255, 248, 228, 0.75)';
      ctx.beginPath(); ctx.arc(x - 10 * prog, y - 6, 12 * (1 - prog * 0.4), 0, Math.PI * 2);
      ctx.arc(x + 12 * prog, y - 4, 10 * (1 - prog * 0.4), 0, Math.PI * 2); ctx.fill();
    } else if (fx.type === 'sweat') {
      ctx.fillStyle = '#9fd0ff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (fx.type === 'flash') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath(); ctx.arc(x, y, 65 * (1 - prog * 0.3), 0, Math.PI * 2); ctx.fill();
    } else if (fx.type === 'ghost') {
      // Hồn lìa khỏi xác lúc bị KO
      ctx.fillStyle = 'rgba(240, 248, 255, 0.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, 16, Math.PI, 0); ctx.lineTo(x + 16, y + 24);
      ctx.lineTo(x + 6, y + 16); ctx.lineTo(x - 6, y + 24); ctx.lineTo(x - 16, y + 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== VẼ TOÀN BỘ KHUNG HÌNH TRẬN ĐẤU ====================
  function renderWorld(canvas, w) {
    var ctx = canvas.getContext('2d');
    var C = window.GAME.CONFIG;
    var W = canvas.width;
    var H = canvas.height;
    var scaleX = W / C.VIEW_W;
    var scaleY = H / C.VIEW_H;
    var scale = Math.min(scaleX, scaleY);
    var offX = (W - C.VIEW_W * scale) * 0.5;
    var offY = (H - C.VIEW_H * scale) * 0.5;

    ctx.clearRect(0, 0, W, H);
    // Phủ nền sàn đấu mờ phía sau để không bị viền đen thô trên màn hình vuông/dọc
    ctx.save();
    window.GAME.drawArena(ctx, w.arena, W, H, w.camX, w.frame);
    ctx.fillStyle = 'rgba(9, 13, 30, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.save();
    // Khung chữ nhật khớp khung logic 640x400 (hoặc fill toàn màn hình gọn gàng)
    var shakeX = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.4 : 0;
    var shakeY = w.shake > 0 ? (Math.random() - 0.5) * w.shake * 1.1 : 0;
    ctx.translate(offX + shakeX, offY + shakeY);
    ctx.beginPath();
    ctx.rect(0, 0, C.VIEW_W * scale, C.VIEW_H * scale);
    ctx.clip();
    ctx.scale(scale, scale);

    // 1. Nền sàn đấu
    window.GAME.drawArena(ctx, w.arena, C.VIEW_W, C.VIEW_H, w.camX, w.frame);

    // Màn tối lúc xả Tuyệt chiêu
    if (w.dark > 0) {
      ctx.fillStyle = 'rgba(10, 12, 28, 0.62)';
      ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    }

    // 2. Không gian thế giới (theo camera)
    ctx.save();
    ctx.translate(-w.camX, 0);

    // Bóng tròn dưới chân 2 nhân vật
    w.f.forEach(function (F) {
      var shadowScale = Math.max(0.45, 1 + F.y / 220);
      ctx.fillStyle = 'rgba(15, 12, 18, 0.42)';
      ctx.beginPath();
      ctx.ellipse(F.x, C.GROUND_Y + 4, 38 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Vẽ 2 nhân vật (ưu tiên người đang ra đòn lên trên)
    var order = w.f[0].st === 'atk' ? [1, 0] : [0, 1];
    order.forEach(function (idx) {
      var F = w.f[idx];
      drawCharacter(ctx, F.char, F.x, C.GROUND_Y + F.y, F.dir, 1.0, F.st, F.mv, F.t, {
        inv: F.inv, flash: F.flash, boxHead: F.boxHead
      });
    });

    // Khung Hitbox/Hurtbox (nếu bật trong Tập combo hoặc Xưởng tùy chỉnh)
    if (w.showHitbox) {
      drawDebugBoxes(ctx, w, C.GROUND_Y);
    }

    // Đạn & Hiệu ứng
    w.projs.forEach(function (p) { drawProjectile(ctx, p, C.GROUND_Y); });
    w.fx.forEach(function (fx) { drawFxItem(ctx, fx, C.GROUND_Y); });

    // Chữ nổi (PHẢN ĐÒN!, DỘI ĐẠN!, HẠ GỤC!)
    w.banners.forEach(function (b) {
      var alpha = Math.min(1, (b.max - b.t) / 10);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawStrokeText(ctx, b.text, b.x, C.GROUND_Y + b.y, b.big ? 28 : 18, b.color, INK, b.big ? 7 : 5);
      ctx.restore();
    });

    ctx.restore(); // hết camX

    // 3. HUD Trận đấu (Máu, Giờ, Chấm hiệp, Nộ, Combo)
    drawHUD(ctx, w, C);

    // 4. Banner cắt cảnh Tuyệt chiêu
    if (w.dark > 18 && w.darkOwner >= 0) {
      ctx.save();
      ctx.fillStyle = w.darkOwner === 0 ? 'rgba(196, 38, 29, 0.92)' : 'rgba(34, 87, 201, 0.92)';
      ctx.fillRect(0, 152, C.VIEW_W, 74);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeRect(-2, 152, C.VIEW_W + 4, 74);
      drawStrokeText(ctx, w.darkTitle, C.VIEW_W * 0.5, 190, 30, '#ffd21f', INK, 8);
      ctx.restore();
    }

    // 5. Màn giới thiệu VS & HIỆP 1 / TRÙM 1
    if (w.phase === 'vs') {
      ctx.fillStyle = 'rgba(15, 18, 42, 0.72)';
      ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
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
      ctx.strokeStyle = 'rgba(70, 235, 120, 0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(F.x - 24, groundY + F.y - bh, 48, bh);
      if (F.st === 'atk' && F.mv && C.MOVES[F.mv]) {
        var m = window.GAME.Engine.getMoveData(F, F.mv);
        if (F.t >= m.a0 && F.t <= m.a1) {
          ctx.strokeStyle = 'rgba(255, 70, 70, 0.95)';
          var hx = F.dir === 1 ? F.x : F.x - m.rx;
          ctx.strokeRect(hx, groundY + F.y + m.hy - 28, m.rx, 56);
        }
      }
    });
  }

  function drawHUD(ctx, w, C) {
    var f0 = w.f[0], f1 = w.f[1];
    var barW = 248, barH = 22, topY = 14;

    // --- Thanh máu P1 (rút từ trái vào giữa giống bản gốc) ---
    drawHpBar(ctx, 16, topY, barW, barH, f0.hp / f0.maxHp, f0.trailHp / f0.maxHp, true);
    // --- Thanh máu P2 (rút từ phải vào giữa) ---
    drawHpBar(ctx, C.VIEW_W - 16 - barW, topY, barW, barH, f1.hp / f1.maxHp, f1.trailHp / f1.maxHp, false);

    // --- Đồng hồ giữa ---
    ctx.fillStyle = INK;
    ctx.fillRect(C.VIEW_W * 0.5 - 30, 8, 60, 38);
    var secText = w.timerFrames < 0 ? '∞' : String(Math.ceil(w.timerFrames / 60));
    drawStrokeText(ctx, secText, C.VIEW_W * 0.5, 28, 25, '#fff8e4', INK, 4);

    // --- Tên 2 bên ---
    drawStrokeText(ctx, f0.owner.toUpperCase(), 16, 49, 14, '#fff8e4', INK, 5, 'left');
    drawStrokeText(ctx, f1.owner.toUpperCase(), C.VIEW_W - 16, 49, 14, '#fff8e4', INK, 5, 'right');

    // --- Chấm thắng hiệp (ẩn ở Boss & Training) ---
    if (w.mode !== 'boss' && w.mode !== 'train') {
      for (var r = 0; r < C.ROUNDS_TO_WIN; r++) {
        drawOrb(ctx, C.VIEW_W * 0.5 - 52 - r * 18, 48, w.wins[0] > r);
        drawOrb(ctx, C.VIEW_W * 0.5 + 52 + r * 18, 48, w.wins[1] > r);
      }
    } else if (w.mode === 'boss') {
      drawStrokeText(ctx, 'ĐÃ HẠ ' + w.bossStreak + ' TRÙM', 16, 68, 13, '#ffd21f', INK, 5, 'left');
    }

    // --- Thanh NỘ 4 nấc ở dưới đáy ---
    drawRageBar(ctx, 16, C.VIEW_H - 22, 224, 14, f0.rage / C.RAGE_MAX, true, w.frame);
    drawRageBar(ctx, C.VIEW_W - 16 - 224, C.VIEW_H - 22, 224, 14, f1.rage / C.RAGE_MAX, false, w.frame);

    // --- Bộ đếm COMBO ("3 HIT / 16 MÁU") ---
    if (f1.combo >= 2 && f1.comboShow > 0) {
      drawStrokeText(ctx, f1.combo + ' HIT', 22, 136, 30, '#ffd21f', '#7d120e', 7, 'left');
      drawStrokeText(ctx, Math.round(f1.comboDmg) + ' MÁU', 22, 162, 14, '#fff8e4', INK, 5, 'left');
    }
    if (f0.combo >= 2 && f0.comboShow > 0) {
      drawStrokeText(ctx, f0.combo + ' HIT', C.VIEW_W - 22, 136, 30, '#ffd21f', '#7d120e', 7, 'right');
      drawStrokeText(ctx, Math.round(f0.comboDmg) + ' MÁU', C.VIEW_W - 22, 162, 14, '#fff8e4', INK, 5, 'right');
    }
  }

  function drawHpBar(ctx, x, y, w, h, ratio, trailRatio, alignRight) {
    ratio = Math.max(0, Math.min(1, ratio));
    trailRatio = Math.max(ratio, Math.min(1, trailRatio));
    ctx.fillStyle = '#7d120e';
    ctx.fillRect(x, y, w, h);

    // Thanh cam tụt dần (trailing damage)
    var tw = w * trailRatio;
    ctx.fillStyle = '#ff6d2e';
    ctx.fillRect(alignRight ? x + (w - tw) : x, y, tw, h);

    // Thanh vàng máu thật
    var hw = w * ratio;
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffe45e');
    g.addColorStop(1, '#f5a600');
    ctx.fillStyle = g;
    ctx.fillRect(alignRight ? x + (w - hw) : x, y, hw, h);

    // Viền trắng + đen đậm
    ctx.strokeStyle = '#fff8e4'; ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.strokeRect(x, y, w, h);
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

    ctx.fillStyle = '#3d221c';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = full ? (pulse ? '#ffffff' : '#ffd21f') : '#f59e0b';
    var fw = w * ratio;
    ctx.fillRect(isLeft ? x : x + (w - fw), y, fw, h);

    // Chia 4 nấc
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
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
