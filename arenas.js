/* ============================================================================
 * arenas.js — 4 SÀN ĐẤU VIỆT NAM VẼ TAY SẮC NÉT (.WEBP) + HIỆU ỨNG ĐỘNG
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.ARENAS = [
  { id: 'cho',   name: 'CHỢ ĐÊM',         note: 'Đèn lồng & xe hủ tiếu', bgImage: 'bg-cho.webp' },
  { id: 'san',   name: 'SÂN THƯỢNG',      note: 'Hoàng hôn phố thị',     bgImage: 'bg-san.webp' },
  { id: 'net',   name: 'TIỆM NET',        note: 'Màn CRT & trời mưa',    bgImage: 'bg-net.webp' },
  { id: 'ruong', name: 'RUỘNG BẬC THANG', note: 'Núi rừng & nhà sàn',    bgImage: 'bg-ruong.webp' }
];

window.GAME.ARENA_IMAGES = {};

window.GAME.ARENAS.forEach(function (a) {
  if (!a.bgImage) return;
  var img = new Image();
  img.onload = function () {
    window.GAME.ARENA_IMAGES[a.id] = img;
    if (window.GAME.onAssetLoaded) window.GAME.onAssetLoaded();
  };
  img.src = a.bgImage;
});

// Vẽ nền sàn đấu tràn khung WxH, trượt parallax theo camX (0..360) + hiệu ứng môi trường nhẹ
window.GAME.drawArena = function (ctx, arenaId, W, H, camX, t) {
  var img = window.GAME.ARENA_IMAGES[arenaId];
  ctx.save();

  if (img && img.complete && img.naturalWidth > 0) {
    // Phóng rộng thêm ~28% theo chiều ngang để khi di chuyển 2 bên sân có cảm giác trượt camera siêu mượt
    var iw = img.naturalWidth;
    var ih = img.naturalHeight;
    var coverScale = Math.max((W * 1.24) / iw, H / ih);
    var drawW = iw * coverScale;
    var drawH = ih * coverScale;
    var panRatio = Math.max(0, Math.min(1, (camX || 0) / 360));
    var ox = -(drawW - W) * panRatio;
    var oy = (H - drawH) * 0.65;
    ctx.drawImage(img, ox, oy, drawW, drawH);
  } else {
    // Nền dự phòng gọn đẹp trong vài mili-giây ảnh đang tải
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    if (arenaId === 'san') { grad.addColorStop(0, '#d95843'); grad.addColorStop(0.7, '#f2934e'); grad.addColorStop(1, '#8c3926'); }
    else if (arenaId === 'net') { grad.addColorStop(0, '#162030'); grad.addColorStop(0.72, '#243447'); grad.addColorStop(1, '#474f5c'); }
    else if (arenaId === 'ruong') { grad.addColorStop(0, '#4fa3e3'); grad.addColorStop(0.68, '#7cb855'); grad.addColorStop(1, '#996e3b'); }
    else { grad.addColorStop(0, '#0d1433'); grad.addColorStop(0.72, '#2a3759'); grad.addColorStop(1, '#232a3a'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  // Lớp hiệu ứng không khí động nhẹ nhàng để sàn đấu cực kỳ có hồn
  var tm = t || 0;
  if (arenaId === 'net') {
    // Hạt mưa lướt nhẹ ngoài cửa kính + ánh đèn neon mờ
    ctx.strokeStyle = 'rgba(185, 232, 255, 0.16)';
    ctx.lineWidth = 1.5;
    for (var r = 0; r < 22; r++) {
      var rx = ((r * 57 + tm * 2.2) % (W + 40)) - 20;
      var ry = ((r * 39 + tm * 5.2) % (H * 0.56));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
    }
  } else if (arenaId === 'cho') {
    // Đom đóm / ánh đèn lồng lung linh nhẹ
    for (var l = 0; l < 6; l++) {
      var lx = ((l * 137 + 60) % W);
      var ly = H * 0.28 + Math.sin(tm * 0.04 + l) * 6;
      var alpha = 0.08 + Math.sin(tm * 0.07 + l * 1.4) * 0.05;
      var g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42);
      g.addColorStop(0, l % 2 ? 'rgba(255,215,90,' + alpha + ')' : 'rgba(255,95,45,' + alpha + ')');
      g.addColorStop(1, 'rgba(255,100,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, ly, 42, 0, Math.PI * 2); ctx.fill();
    }
  } else if (arenaId === 'san') {
    // Ánh nắng hoàng hôn ấm nhẹ
    var sun = ctx.createRadialGradient(W * 0.5, H * 0.24, 10, W * 0.5, H * 0.24, W * 0.45);
    sun.addColorStop(0, 'rgba(255, 240, 175, 0.14)');
    sun.addColorStop(1, 'rgba(255, 160, 70, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);
  } else if (arenaId === 'ruong') {
    // Lá tre bay nhẹ trong gió
    ctx.fillStyle = 'rgba(130, 200, 82, 0.45)';
    for (var lf = 0; lf < 6; lf++) {
      var fx = ((lf * 140 + tm * 1.1) % (W + 40)) - 20;
      var fy = ((lf * 73 + Math.sin(tm * 0.05 + lf) * 28 + tm * 0.4) % (H * 0.72));
      ctx.beginPath(); ctx.ellipse(fx, fy, 6, 2.5, Math.sin(tm * 0.08 + lf), 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();
};
