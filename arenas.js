/* ============================================================================
 * arenas.js — 4 SÀN ĐẤU VIỆT NAM (VẼ TRỰC TIẾP BẰNG CANVAS + HỖ TRỢ ẢNH RIÊNG)
 *
 * Nếu muốn thay ảnh nền riêng cho sàn nào: bỏ file ảnh vào thư mục Dự án số 1
 * rồi điền bgImage: 'ten-anh.webp' vào sàn tương ứng.
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.ARENAS = [
  { id: 'cho',   name: 'CHỢ ĐÊM',         note: 'Đèn lồng & xe hủ tiếu', bgImage: '' },
  { id: 'san',   name: 'SÂN THƯỢNG',      note: 'Hoàng hôn phố thị',     bgImage: '' },
  { id: 'net',   name: 'TIỆM NET',        note: 'Màn CRT & trời mưa',    bgImage: '' },
  { id: 'ruong', name: 'RUỘNG BẬC THANG', note: 'Núi rừng & nhà sàn',    bgImage: '' }
];

window.GAME.ARENA_IMAGES = {};

window.GAME.ARENAS.forEach(function (a) {
  if (a.bgImage) {
    var img = new Image();
    img.onload = function () { window.GAME.ARENA_IMAGES[a.id] = img; };
    img.src = a.bgImage;
  }
});

// Vẽ khung nền sàn đấu rộng 1000x400 theo tọa độ camera camX (0..360) và thời gian t
window.GAME.drawArena = function (ctx, arenaId, W, H, camX, t) {
  var customImg = window.GAME.ARENA_IMAGES[arenaId];
  if (customImg) {
    ctx.drawImage(customImg, 0, 0, W, H);
    return;
  }
  ctx.save();
  // Tỷ lệ giữa vùng vẽ WxH và chuẩn 640x400
  var sx = W / 640;
  var sy = H / 400;
  ctx.scale(sx, sy);

  var parFar = -(camX || 0) * 0.25;
  var parMid = -(camX || 0) * 0.6;
  var parFg  = -(camX || 0) * 1.0;

  if (arenaId === 'san') {
    drawSanThuong(ctx, parFar, parMid, parFg, t);
  } else if (arenaId === 'net') {
    drawTiemNet(ctx, parFar, parMid, parFg, t);
  } else if (arenaId === 'ruong') {
    drawRuongBacThang(ctx, parFar, parMid, parFg, t);
  } else {
    drawChoDem(ctx, parFar, parMid, parFg, t);
  }
  ctx.restore();
};

function drawChoDem(ctx, pFar, pMid, pFg, t) {
  // Bầu trời đêm
  var sky = ctx.createLinearGradient(0, 0, 0, 290);
  sky.addColorStop(0, '#0c1330');
  sky.addColorStop(0.65, '#1e2c57');
  sky.addColorStop(1, '#313f68');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 640, 400);

  // Trăng tròn & sao
  ctx.fillStyle = 'rgba(255, 246, 210, 0.14)';
  ctx.beginPath(); ctx.arc(465 + pFar * 0.3, 62, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5ecd2';
  ctx.beginPath(); ctx.arc(465 + pFar * 0.3, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(140, 145, 165, 0.26)';
  ctx.beginPath(); ctx.arc(456 + pFar * 0.3, 55, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(477 + pFar * 0.3, 72, 11, 0, Math.PI * 2); ctx.fill();

  // Dãy nhà phố cổ VN (tầng trung)
  ctx.save();
  ctx.translate(pMid, 0);
  var houses = [
    { x: -40, w: 185, h: 250, c: '#8f7d5e', roof: '#4e3932', win: '#2d5748' },
    { x: 145, w: 190, h: 218, c: '#9e895f', roof: '#593d33', win: '#2c5b4c' },
    { x: 335, w: 170, h: 195, c: '#70685d', roof: '#483834', win: '#254a42' },
    { x: 505, w: 190, h: 242, c: '#8b7b63', roof: '#533c34', win: '#2e584a' },
    { x: 695, w: 185, h: 225, c: '#7b6f58', roof: '#4b362f', win: '#294c40' }
  ];
  houses.forEach(function (b) {
    var topY = 305 - b.h;
    ctx.fillStyle = b.c;
    ctx.strokeStyle = '#1a0f0d';
    ctx.lineWidth = 3;
    ctx.fillRect(b.x, topY, b.w, b.h);
    ctx.strokeRect(b.x, topY, b.w, b.h);

    // Mái ngói
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(b.x - 6, topY + 2);
    ctx.lineTo(b.x + 12, topY - 22);
    ctx.lineTo(b.x + b.w - 12, topY - 22);
    ctx.lineTo(b.x + b.w + 6, topY + 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Cửa sổ lá sách xanh
    for (var wx = b.x + 22; wx < b.x + b.w - 36; wx += 48) {
      ctx.fillStyle = b.win;
      ctx.fillRect(wx, topY + 26, 28, 46);
      ctx.strokeRect(wx, topY + 26, 28, 46);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.35)';
      ctx.fillRect(wx + 4, topY + 32, 20, 14);
    }

    // Mái hiên quán dưới trệt
    ctx.fillStyle = '#334d44';
    ctx.fillRect(b.x + 6, 208, b.w - 12, 16);
    ctx.strokeRect(b.x + 6, 208, b.w - 12, 16);

    // Biển hiệu sáng ấm
    ctx.fillStyle = '#241b1a';
    ctx.fillRect(b.x + 12, 224, b.w - 24, 78);
    ctx.fillStyle = 'rgba(255, 198, 102, 0.22)';
    ctx.fillRect(b.x + 20, 232, b.w - 40, 62);
  });

  // Xe đẩy hủ tiếu & ghế nhựa đỏ xanh
  ctx.fillStyle = '#2b5944';
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 2.5;
  ctx.fillRect(465, 222, 92, 76);
  ctx.strokeRect(465, 222, 92, 76);
  ctx.fillStyle = '#ffe18d';
  ctx.fillRect(475, 234, 72, 34);
  ctx.strokeRect(475, 234, 72, 34);
  // Ghế nhựa đỏ
  [215, 240, 385].forEach(function (sx) {
    ctx.fillStyle = '#c4261d';
    ctx.fillRect(sx, 276, 18, 22);
    ctx.strokeRect(sx, 276, 18, 22);
  });
  ctx.restore();

  // Dây điện & Đèn lồng Hội An đung đưa
  ctx.save();
  ctx.translate(pFg * 0.8, 0);
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-40, 152);
  ctx.quadraticCurveTo(360, 205, 860, 150);
  ctx.stroke();

  for (var i = 0; i < 11; i++) {
    var lx = 25 + i * 76;
    var u = (lx + 40) / 900;
    var ly = 152 + Math.sin(u * Math.PI) * 32;
    var sway = Math.sin(t * 0.04 + i * 0.9) * 3;
    var isGold = i % 2 === 1;
    // Quầng sáng đèn lồng
    var glow = ctx.createRadialGradient(lx + sway, ly + 15, 2, lx + sway, ly + 15, 28);
    glow.addColorStop(0, isGold ? 'rgba(255,215,80,0.55)' : 'rgba(255,88,48,0.5)');
    glow.addColorStop(1, 'rgba(255,100,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx + sway, ly + 15, 28, 0, Math.PI * 2); ctx.fill();

    // Thân đèn
    ctx.fillStyle = isGold ? '#ffbe2e' : '#e03b26';
    ctx.strokeStyle = '#1a0f0d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lx + sway, ly + 14, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a0f0d';
    ctx.fillRect(lx + sway - 5, ly - 1, 10, 4);
    ctx.fillRect(lx + sway - 4, ly + 26, 8, 3);
  }
  ctx.restore();

  // Mặt đường ướt phản chiếu ánh đèn
  var road = ctx.createLinearGradient(0, 300, 0, 400);
  road.addColorStop(0, '#2a3345');
  road.addColorStop(0.5, '#3b485e');
  road.addColorStop(1, '#232a3a');
  ctx.fillStyle = road;
  ctx.fillRect(0, 300, 640, 100);

  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 301); ctx.lineTo(640, 301); ctx.stroke();

  // Vệt phản chiếu trên vũng nước
  ctx.save();
  ctx.translate(pFg, 0);
  for (var r = 0; r < 10; r++) {
    var rx = 50 + r * 92;
    ctx.fillStyle = r % 2 ? 'rgba(255, 210, 75, 0.20)' : 'rgba(235, 70, 45, 0.20)';
    ctx.fillRect(rx, 316 + (r % 3) * 14, 38, 12);
    ctx.fillStyle = 'rgba(130, 175, 255, 0.12)';
    ctx.fillRect(rx + 24, 344, 52, 9);
  }
  ctx.restore();
}

function drawSanThuong(ctx, pFar, pMid, pFg, t) {
  // Bầu trời hoàng hôn cam vàng
  var sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#d95843');
  sky.addColorStop(0.45, '#f2934e');
  sky.addColorStop(0.85, '#ffd778');
  sky.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 640, 400);

  // Mặt trời hoàng hôn to
  ctx.fillStyle = 'rgba(255, 245, 195, 0.35)';
  ctx.beginPath(); ctx.arc(320 + pFar * 0.4, 132, 86, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b8';
  ctx.beginPath(); ctx.arc(320 + pFar * 0.4, 132, 56, 0, Math.PI * 2); ctx.fill();

  // Đường chân trời thành phố xa
  ctx.save();
  ctx.translate(pFar, 0);
  ctx.fillStyle = '#c47163';
  for (var i = 0; i < 24; i++) {
    var bh = 35 + ((i * 29) % 75);
    ctx.fillRect(-30 + i * 38, 220 - bh, 32, bh + 30);
  }
  ctx.restore();

  // Mái nhà lô nhô tầng giữa
  ctx.save();
  ctx.translate(pMid, 0);
  for (var j = 0; j < 14; j++) {
    var mx = -40 + j * 74;
    var mh = 55 + ((j * 37) % 52);
    ctx.fillStyle = j % 2 ? '#8f524a' : '#734548';
    ctx.strokeStyle = '#1a0f0d';
    ctx.lineWidth = 2.5;
    ctx.fillRect(mx, 275 - mh, 68, mh);
    ctx.strokeRect(mx, 275 - mh, 68, mh);
    // Bồn nước inox trên nóc
    if (j % 3 === 1) {
      ctx.fillStyle = '#b9c6d4';
      ctx.fillRect(mx + 14, 255 - mh, 24, 18);
      ctx.strokeRect(mx + 14, 255 - mh, 24, 18);
    }
  }
  // Dây phơi đồ bay trong gió
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(40, 214); ctx.quadraticCurveTo(220, 232, 410, 210); ctx.stroke();
  [90, 145, 210, 270, 330].forEach(function (cx, idx) {
    var wind = Math.sin(t * 0.08 + idx) * 4;
    ctx.fillStyle = ['#fff8e4', '#ffd21f', '#9fd0ff', '#ff9d8a', '#b9e3c6'][idx];
    ctx.beginPath();
    ctx.moveTo(cx, 220); ctx.lineTo(cx + 22, 220);
    ctx.lineTo(cx + 24 + wind, 252); ctx.lineTo(cx + wind, 250);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  });
  ctx.restore();

  // Tường lan can gạch tróc vữa
  ctx.save();
  ctx.translate(pFg * 0.85, 0);
  ctx.fillStyle = '#b8947d';
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.fillRect(-40, 242, 1080, 58);
  ctx.strokeRect(-40, 242, 1080, 58);
  ctx.fillStyle = '#d1ae96';
  ctx.fillRect(-40, 234, 1080, 12);
  ctx.strokeRect(-40, 234, 1080, 12);
  // Mảng gạch lộ ra
  [95, 360, 620, 840].forEach(function (bx) {
    ctx.fillStyle = '#a84732';
    ctx.fillRect(bx, 258, 36, 20);
    ctx.strokeRect(bx, 258, 36, 20);
  });
  ctx.restore();

  // Sàn gạch đỏ sân thượng
  var floor = ctx.createLinearGradient(0, 298, 0, 400);
  floor.addColorStop(0, '#c8603c');
  floor.addColorStop(1, '#8c3926');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 298, 640, 102);

  // Kẻ ô gạch phối cảnh
  ctx.strokeStyle = 'rgba(26, 15, 13, 0.45)';
  ctx.lineWidth = 2;
  for (var row = 0; row < 5; row++) {
    var ry = 300 + row * 22;
    ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(640, ry); ctx.stroke();
  }
  for (var col = -2; col < 18; col++) {
    var xTop = col * 68 + (pFg % 68);
    var xBot = (xTop - 320) * 1.45 + 320;
    ctx.beginPath(); ctx.moveTo(xTop, 300); ctx.lineTo(xBot, 400); ctx.stroke();
  }
}

function drawTiemNet(ctx, pFar, pMid, pFg, t) {
  // Tường tiệm net tối + cửa kính mưa neon
  ctx.fillStyle = '#1b2636';
  ctx.fillRect(0, 0, 640, 300);

  // Cửa sổ kính nhìn ra phố mưa neon
  ctx.fillStyle = '#203247';
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.fillRect(18, 22, 355, 165);
  ctx.strokeRect(18, 22, 355, 165);
  // Biển neon mờ ngoài mưa
  ctx.fillStyle = 'rgba(255, 65, 165, 0.35)';
  ctx.fillRect(46, 66, 78, 24);
  ctx.fillStyle = 'rgba(65, 225, 255, 0.35)';
  ctx.fillRect(160, 48, 92, 22);
  // Hạt mưa rơi chéo
  ctx.strokeStyle = 'rgba(190, 230, 255, 0.35)';
  ctx.lineWidth = 1.5;
  for (var r = 0; r < 26; r++) {
    var rx = 24 + ((r * 37 + t * 2) % 340);
    var ry = 26 + ((r * 29 + t * 4) % 150);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
  }

  // Đèn tuýp trần xanh lạnh
  ctx.fillStyle = '#9ef7ff';
  ctx.fillRect(110, 10, 150, 7);
  ctx.fillRect(410, 10, 150, 7);

  // Tủ lạnh nước ngọt + dãy máy CRT (tầng giữa)
  ctx.save();
  ctx.translate(pMid, 0);

  // Tủ lạnh nước ngọt phát sáng
  ctx.fillStyle = '#2c548a';
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.fillRect(495, 58, 128, 236);
  ctx.strokeRect(495, 58, 128, 236);
  ctx.fillStyle = '#8ad2f5';
  ctx.fillRect(508, 96, 102, 162);
  ctx.strokeRect(508, 96, 102, 162);
  // Lon nước nhiều màu
  for (var sh = 0; sh < 4; sh++) {
    var sy = 108 + sh * 36;
    for (var cn = 0; cn < 6; cn++) {
      ctx.fillStyle = ['#e63946', '#ffd21f', '#38b000', '#3a86ff', '#fb8500', '#c77dff'][(sh + cn) % 6];
      ctx.fillRect(514 + cn * 15, sy, 11, 22);
    }
    ctx.fillStyle = '#1a0f0d';
    ctx.fillRect(508, sy + 24, 102, 3);
  }

  // Bàn máy tính + Màn hình CRT cổ + Ly mì tôm
  ctx.fillStyle = '#5a5f69';
  ctx.fillRect(-40, 212, 920, 16);
  ctx.strokeRect(-40, 212, 920, 16);

  var desks = [20, 185, 345, 650];
  desks.forEach(function (dx, i) {
    // Màn hình CRT
    ctx.fillStyle = '#cfc9b8';
    ctx.fillRect(dx, 134, 98, 72);
    ctx.strokeRect(dx, 134, 98, 72);
    var pulse = 0.8 + Math.sin(t * 0.08 + i) * 0.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 220, 185,' + pulse + ')' : 'rgba(180, 105, 245,' + pulse + ')';
    ctx.fillRect(dx + 10, 144, 78, 50);
    ctx.strokeRect(dx + 10, 144, 78, 50);
    // Dòng chữ code trên màn CRT
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(dx + 16, 154, 42, 4);
    ctx.fillRect(dx + 16, 164, 58, 4);
    ctx.fillRect(dx + 16, 174, 34, 4);

    // Ly mì tôm & chai nước cạnh bàn
    ctx.fillStyle = '#f5e7c4';
    ctx.fillRect(dx + 108, 188, 22, 24);
    ctx.strokeRect(dx + 108, 188, 22, 24);
    ctx.fillStyle = '#d62828';
    ctx.fillRect(dx + 108, 194, 22, 6);

    // Ghế xoay tiệm net
    ctx.fillStyle = '#363b45';
    ctx.fillRect(dx + 18, 206, 62, 54);
    ctx.strokeRect(dx + 18, 206, 62, 54);
    ctx.fillRect(dx + 44, 260, 10, 34);
  });
  ctx.restore();

  // Nền gạch caro đen trắng
  ctx.fillStyle = '#474f5c';
  ctx.fillRect(0, 298, 640, 102);
  var tileW = 54;
  for (var r2 = 0; r2 < 4; r2++) {
    for (var c2 = -2; c2 < 16; c2++) {
      var tx = c2 * tileW + (pFg % (tileW * 2));
      if ((r2 + c2) % 2 === 0) {
        ctx.fillStyle = '#758091';
        ctx.fillRect(tx, 300 + r2 * 26, tileW, 26);
      }
    }
  }
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 299); ctx.lineTo(640, 299); ctx.stroke();
}

function drawRuongBacThang(ctx, pFar, pMid, pFg, t) {
  // Bầu trời xanh trong vùng cao
  var sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#4fa3e3');
  sky.addColorStop(0.6, '#90d2f5');
  sky.addColorStop(1, '#d8f0f7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 640, 400);

  // Mây trắng trôi nhẹ
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  [90, 290, 510].forEach(function (cx, idx) {
    var x = ((cx + t * 0.12 + pFar * 0.5) % 760) - 60;
    var y = 42 + idx * 16;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.arc(x + 22, y - 6, 26, 0, Math.PI * 2);
    ctx.arc(x + 48, y, 20, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dãy núi xanh & ruộng bậc thang
  ctx.save();
  ctx.translate(pFar, 0);
  ctx.fillStyle = '#6c9c8e';
  ctx.beginPath();
  ctx.moveTo(-40, 260); ctx.lineTo(140, 120); ctx.lineTo(310, 190);
  ctx.lineTo(520, 95); ctx.lineTo(740, 190); ctx.lineTo(860, 260);
  ctx.closePath(); ctx.fill();

  // Từng bậc ruộng xanh mướt
  var terraceColors = ['#7cb855', '#95cc62', '#6ea84c', '#aad46a', '#81bc58'];
  for (var b = 0; b < 5; b++) {
    ctx.fillStyle = terraceColors[b];
    ctx.beginPath();
    ctx.ellipse(470, 210 + b * 22, 260 - b * 14, 28, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 74, 34, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Lũy tre, nhà sàn mái tranh & cổng đá
  ctx.save();
  ctx.translate(pMid, 0);

  // Lũy tre đung đưa
  for (var tr = 0; tr < 8; tr++) {
    var tx = 180 + tr * 22;
    var sway = Math.sin(t * 0.04 + tr) * 5;
    ctx.strokeStyle = '#3d6e2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tx, 290);
    ctx.quadraticCurveTo(tx + sway, 170, tx + sway * 2, 65 + (tr % 3) * 18);
    ctx.stroke();
    ctx.fillStyle = '#5da142';
    ctx.beginPath();
    ctx.ellipse(tx + sway * 1.5, 110 + (tr % 3) * 20, 24, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nhà sàn mái lá bên trái
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#825836';
  ctx.fillRect(28, 198, 134, 62); ctx.strokeRect(28, 198, 134, 62);
  ctx.fillRect(38, 260, 12, 38); ctx.fillRect(142, 260, 12, 38);
  // Mái tranh vàng nâu
  ctx.fillStyle = '#c99f57';
  ctx.beginPath();
  ctx.moveTo(8, 202); ctx.lineTo(42, 146); ctx.lineTo(148, 146); ctx.lineTo(182, 202);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Cổng đá cổ bên phải
  ctx.fillStyle = '#8f9285';
  ctx.fillRect(465, 186, 136, 110);
  ctx.strokeRect(465, 186, 136, 110);
  ctx.fillStyle = '#b4dd95';
  ctx.beginPath();
  ctx.arc(533, 250, 38, Math.PI, 0);
  ctx.lineTo(571, 296); ctx.lineTo(495, 296);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Sân đất vàng & bậc đá
  var earth = ctx.createLinearGradient(0, 294, 0, 400);
  earth.addColorStop(0, '#c89e64');
  earth.addColorStop(1, '#996e3b');
  ctx.fillStyle = earth;
  ctx.fillRect(0, 294, 640, 106);

  ctx.save();
  ctx.translate(pFg, 0);
  ctx.fillStyle = '#a3a69b';
  ctx.strokeStyle = '#1a0f0d';
  ctx.lineWidth = 2.5;
  for (var st = 0; st < 12; st++) {
    ctx.fillRect(st * 86, 288, 82, 16);
    ctx.strokeRect(st * 86, 288, 82, 16);
  }
  ctx.restore();
}
