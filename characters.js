/* ============================================================================
 * characters.js — DANH SÁCH 19 VÕ SĨ MEME (DỄ CHỈNH SỬA & THÊM NHÂN VẬT MỚI)
 *
 * Để đổi ảnh nhân vật: bỏ file ảnh (ví dụ: hero.png) vào cùng thư mục Dự án số 1
 * rồi điền avatarImage: 'hero.png' vào nhân vật tương ứng bên dưới!
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.DEFAULT_CHARACTERS = [
  {
    id: 'xanh',
    name: 'Mặt Xanh',
    cardColor: '#ffd21f',
    hp: 100, spd: 2.5, backSpd: 2.1, dmgScale: 1.0,
    q: null,
    spId: 'brick',     spName: 'Quăng gạch',
    ultId: 'wail',     ultName: 'Gào khóc ăn vạ',
    tagline: 'quăng gạch, gào khóc ăn vạ',
    lore: 'Đời vả cho xanh mặt nhưng trong túi lúc nào cũng thủ sẵn cục gạch. Chọc nó điên lên là nó lăn ra gào khóc ăn vạ chấn động cả khu phố.',
    taunt: 'Trả dép đây rồi nói chuyện tiếp!',
    avatarImage: '',
    art: { shape: 'roundBlob', body: '#829c84', accent: '#627a64', ear: 'floppyDark', face: 'grumpyLip', limbs: '#748e76' }
  },
  {
    id: 'do',
    name: 'Anh Đơ',
    cardColor: '#8fb37e',
    hp: 100, spd: 2.8, backSpd: 2.3, dmgScale: 1.0,
    q: null,
    spId: 'heart',     spName: 'Bắn tim',
    ultId: 'village',  ultName: 'Cả làng ra đấm',
    tagline: 'bắn tim, cả làng ra đấm',
    lore: 'Ăn đấm tới tấp mà mặt vẫn tỉnh bơ như không có chuyện gì. Hay thả tim làm màu từ xa, tới lúc căng thì réo cả làng kéo sang ủi phẳng sân.',
    taunt: 'Bình tĩnh đi bạn ơi, mới gọi có nửa xóm thôi.',
    avatarImage: '',
    art: { shape: 'humanoid', body: '#f0c8a8', accent: '#2c4678', ear: 'none', face: 'blankSmile', limbs: '#e3b896' }
  },
  {
    id: 'meo',
    name: 'Mèo Chói',
    cardColor: '#e8a7c4',
    hp: 92, spd: 3.3, backSpd: 2.8, dmgScale: 1.0,
    q: { f: 2, rx: 0.90, dmg: 1.05 },
    spId: 'parry',     spName: 'Giơ mặt phản đòn',
    ultId: 'laser',    ultName: 'Tia sáng chân lý',
    tagline: 'giơ mặt phản đòn, tia sáng chân lý',
    lore: 'Nhỏ con, chạy cực lẹ nhưng tay ngắn. Khỏi cần né cho mệt — cứ giơ mặt hứng đòn rồi vả ngược lại, đủ nộ thì bắn nguyên tia sáng chân lý ngang mặt.',
    taunt: 'Đấm mạnh nữa lên, chưa thấy ngứa luôn á.',
    avatarImage: '',
    art: { shape: 'cat', body: '#f4f2ec', accent: '#48484f', ear: 'catPoint', face: 'squintSmug', limbs: '#e8e5dc' }
  },
  {
    id: 'cam',
    name: 'Mèo Cam',
    cardColor: '#9cc3ea',
    hp: 100, spd: 3.0, backSpd: 2.6, dmgScale: 1.0,
    q: { f: 2, rx: 1.00, dmg: 1.08 },
    spId: 'duckHook',  spName: 'Lách người móc hàm',
    ultId: 'box7',     ultName: 'Bảy cú vào mỏ',
    tagline: 'lách người móc hàm, bảy cú vào mỏ',
    lore: 'Hoàng thượng hệ võ đài, mặt hầm hầm như sắp đòi nợ. Chuyên cúi người né đòn rồi móc thẳng vào cằm, lỡ dính cú đầu chuỗi 7 đấm là ngồi xem phim.',
    taunt: 'Mới dợt nhẹ 7 cái đã nằm rồi sao?',
    avatarImage: '',
    art: { shape: 'cat', body: '#e59246', accent: '#b35c1e', ear: 'catPoint', face: 'fierceCat', limbs: '#d98338', stripe: true }
  },
  {
    id: 'ca',
    name: 'Mèo Cá',
    cardColor: '#c9b6f2',
    hp: 100, spd: 2.7, backSpd: 2.3, dmgScale: 1.0,
    q: null,
    spId: 'longGrab',  spName: 'Tay dài lôi cổ',
    ultId: 'fishSpin', ultName: 'Quẩy cá tơi bời',
    tagline: 'tay dài lôi cổ, quẩy cá tơi bời',
    lore: 'Mặt ngơ ngơ tưởng hiền khô, ai ngờ thò tay dài ngoằng lôi cổ đối thủ từ đầu bên kia sân. Sung sức lên còn ôm nguyên con cá khổng lồ quay như chong chóng.',
    taunt: 'Đứng xa cũng vô ích, tay tôi dài lắm!',
    avatarImage: '',
    art: { shape: 'chibiCat', body: '#fbfcff', accent: '#5aa6e8', ear: 'catRound', face: 'happyDerp', limbs: '#eef3ff', prop: 'miniFish' }
  },
  {
    id: 'ly',
    name: 'Hải Ly',
    cardColor: '#f4a7a0',
    hp: 105, spd: 2.9, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    spId: 'reflect',   spName: 'Thôi xin đấy',
    ultId: 'moneyRain',ultName: 'Đập tiền vào mặt',
    tagline: 'dội ngược đạn, mưa cọc tiền',
    lore: 'Hệ "thôi xin đấy", ném gạch hay bắn tim tới cũng xua tay trả về nơi sản xuất hết. Không thích đấm đá tay chân, giàu thì cứ gọi mưa cọc tiền cho nhàn.',
    taunt: 'Thôi xin đấy, cầm ít tiền về mua dầu gió đi.',
    avatarImage: '',
    art: { shape: 'beaver', body: '#f295a8', accent: '#ffd3dd', ear: 'roundSmall', face: 'unimpressed', limbs: '#e38095' }
  },
  {
    id: 'u',
    name: 'Mèo Ú',
    cardColor: '#f0c9a0',
    hp: 102, spd: 2.2, backSpd: 1.9, dmgScale: 1.0,
    q: null,
    spId: 'taiyaki',   spName: 'Quăng bánh cá',
    ultId: 'roller',   ultName: 'Xe lu mèo ú',
    tagline: 'quăng bánh cá nảy, xe lu mèo ú',
    lore: 'Đi bộ hơi chậm nhưng sức nặng thì khỏi bàn. Ném bánh cá nảy tưng tưng khóa chân, đầy nộ thì cuộn tròn thành quả xe lu lăn qua lăn lại 5 lượt khắp sàn.',
    taunt: 'Tránh ra, tôi đang giảm cân bằng cách lăn!',
    avatarImage: '',
    art: { shape: 'chubbyCat', body: '#fff9ef', accent: '#b87443', ear: 'catRound', face: 'softChubby', limbs: '#f0dec6' }
  },
  {
    id: 'vang',
    name: 'Thỏ Vàng',
    cardColor: '#8fd0c4',
    hp: 106, spd: 3.2, backSpd: 2.7, dmgScale: 1.0,
    q: null,
    spId: 'spinJump',  spName: 'Phi thân xoay vòng',
    ultId: 'truck',    ultName: 'Xe tải mất phanh',
    tagline: 'phi thân xoay vòng, xe tải mất phanh',
    lore: 'Lanh chanh tăng động số một sàn đấu. Phi thân xoay vòng cực gắt, tới lúc nổi máu là gọi hẳn chiếc xe tải màu vàng mất phanh ủi thẳng đối thủ lên trời.',
    taunt: 'Yaha! Bíp bíp, né đường cho xe tải đi qua!',
    avatarImage: '',
    art: { shape: 'rabbit', body: '#fff1b3', accent: '#f7c96e', ear: 'rabbitLong', face: 'chaoticCute', limbs: '#f5e19a' }
  },
  {
    id: 'hong',
    name: 'Thỏ Hồng',
    cardColor: '#a9d97f',
    hp: 103, spd: 2.7, backSpd: 2.3, dmgScale: 1.0,
    q: null,
    spId: 'pointLong', spName: 'Chỉ mặt đặt tên',
    ultId: 'aura',     ultName: 'Hào quang cực gắt',
    tagline: 'chỉ mặt tầm xa, hào quang cực gắt',
    lore: 'Mặt lạnh như tiền nhưng miệng thì khịa xuyên lục địa. Đòn chỉ mặt đặt tên với tới tận 250px, còn tuyệt chiêu bung 4 vòng hào quang nổ banh khu vực xung quanh.',
    taunt: 'Nhìn kỹ lại xem ai mới là vai chính ở đây.',
    avatarImage: '',
    art: { shape: 'rabbit', body: '#f7a5c8', accent: '#e072a4', ear: 'rabbitLong', face: 'deadpanSass', limbs: '#eb8fb7' }
  },
  {
    id: 'cho',
    name: 'Chó Chi',
    cardColor: '#e6b0e0',
    hp: 109, spd: 3.2, backSpd: 2.7, dmgScale: 1.0,
    q: null,
    spId: 'scooter',   spName: 'Tông xe trượt',
    ultId: 'feral',    ultName: 'Chó điên mất xích',
    tagline: 'tông xe trượt, chó điên mất xích',
    lore: 'Mắt lồi nhưng tốc độ chạy và máu trâu đều đáng gờm. Phóng xe trượt tông thẳng mặt rồi xả chuỗi cắn xé liên hoàn không cho đối thủ kịp thở.',
    taunt: 'Gâu gâu! Đứng lại coi ai chạy nhanh hơn!',
    avatarImage: '',
    art: { shape: 'dog', body: '#e8cfa9', accent: '#9c6c46', ear: 'dogWide', face: 'bugEyeDog', limbs: '#d9bc92' }
  },
  {
    id: 'gau',
    name: 'Gấu Trúc',
    cardColor: '#efe9dc',
    hp: 110, spd: 2.9, backSpd: 2.5, dmgScale: 1.0,
    q: { f: 2, rx: 1.05, dmg: 1.08 },
    spId: 'heavySlap', spName: 'Bạt tai',
    ultId: 'slapRush', ultName: 'Vả cho tỉnh ngủ',
    tagline: 'bạt tai cực nặng, vả cho tỉnh ngủ',
    lore: 'Gương mặt biểu cảm huyền thoại, máu dày nhất hội (110 HP). Bước vào tung một phát bạt tai nổ đom đóm, đủ nộ thì liên hoàn vả hai bên má cho tỉnh ngủ.',
    taunt: 'Đánh thế này chán chả buồn khịa.',
    avatarImage: '',
    art: { shape: 'panda', body: '#ffffff', accent: '#1c1c21', ear: 'roundDark', face: 'memePanda', limbs: '#1c1c21' }
  },
  {
    id: 'vit',
    name: 'Vịt Mài Dao',
    cardColor: '#a9bfe0',
    hp: 105, spd: 2.9, backSpd: 2.5, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.06 },
    spId: 'slashWave', spName: 'Chém gió',
    ultId: 'knifeRush',ultName: 'Mài xong rồi đó',
    tagline: 'chém gió tầm xa, mài xong rồi đó',
    lore: 'Bình thường trông tròn trịa dễ thương nhưng tay luôn cầm con dao sáng loáng. Vung kiếm khí chém gió siêu nhanh, xả nộ thì đứng mài dao bất tử rồi lao vào chém liên hoàn.',
    taunt: 'Quạc quạc! Dao mới mài bén lắm đó nha.',
    avatarImage: '',
    art: { shape: 'duck', body: '#ffffff', accent: '#ffb224', ear: 'none', face: 'menacingDuck', limbs: '#ffb224', prop: 'knife' }
  },
  {
    id: 'rach',
    name: 'Chó Rách',
    cardColor: '#d8c39a',
    hp: 104, spd: 2.8, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    passive: 'under30Boost', // +15% sát thương khi máu dưới 30%
    spId: 'slipper',   spName: 'Ném dép tổ ong',
    ultId: 'riceRain', ultName: 'Cả xóm góp gạo',
    tagline: 'dép tổ ong boomerang, dưới 30% máu +15% dmg',
    lore: 'Càng ăn hành càng hăng: dưới 30% máu tự tăng 15% sát thương. Ném chiếc dép tổ ong bay đi rồi vòng ngược lại vả sau gáy, tuyệt chiêu gọi cả xóm thả 10 món tiếp tế.',
    taunt: 'Còn thở là còn gỡ, dưới 30% máu mới là lúc tao gánh!',
    avatarImage: '',
    art: { shape: 'dog', body: '#dfbe83', accent: '#8e6d43', ear: 'dogFlop', face: 'scruffyDog', limbs: '#cfa96c' }
  },
  {
    id: 'que',
    name: 'Que Cười Ẻ',
    cardColor: '#ff9d6b',
    hp: 100, spd: 3.1, backSpd: 2.6, dmgScale: 1.0,
    q: null,
    spId: 'lolWave',   spName: 'Phun chữ LOL',
    ultId: 'lolStorm', ultName: 'Cười ẻ vào mặt',
    tagline: 'phun chữ LOL sóng sin, bão LOL khổng lồ',
    lore: 'Nhìn bản mặt thôi đã thấy cay cú. Phun chữ LOL bay lượn sóng càng xa càng to, đầy nộ thì xả 10 phát LOL liên thanh chốt bằng quả cầu LOL siêu to khổng lồ.',
    taunt: 'HAHAHA LOL! Nhìn mặt bạn kìa cay chưa!',
    avatarImage: '',
    art: { shape: 'stickman', body: '#fffef8', accent: '#1a0f0d', ear: 'none', face: 'trollLaugh', limbs: '#1a0f0d' }
  },
  {
    id: 'ech',
    name: 'Ếch Xanh',
    cardColor: '#b7c0ea',
    hp: 102, spd: 2.8, backSpd: 2.4, dmgScale: 1.0,
    q: { f: 2, rx: 1.05, dmg: 1.08 },
    spId: 'rapid5',    spName: 'Đấm không kịp nhìn',
    ultId: 'scream',   ultName: 'Thét vỡ loa',
    tagline: '5 đấm liên thanh, thét vỡ loa',
    lore: 'Trầm tư ngoài mặt nhưng đánh cận chiến siêu bạo. Có đoạn mở chiêu bất tử trước khi xả 5 cú đấm tốc độ bàn thờ, đầy nộ thì há mồm thét sóng âm dài 290px.',
    taunt: 'Feels Good Man. Đấm phát nào thấm phát đó.',
    avatarImage: '',
    art: { shape: 'frog', body: '#69a84f', accent: '#c95e54', ear: 'none', face: 'frogSadSmug', limbs: '#568c3f' }
  },
  {
    id: 'chill',
    name: 'Chill Guy',
    cardColor: '#9fbcae',
    hp: 106, spd: 2.5, backSpd: 2.2, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.06 },
    spId: 'shrugWalk', spName: 'Kệ',
    ultId: 'lofiSwap', ultName: 'Chill quá mức',
    tagline: 'đi xuyên né đòn, trường lofi đổi bên',
    lore: 'Đút tay túi quần kệ sự đời. Chiêu "Kệ" thản nhiên bước xuyên qua đối thủ húc vai bất tử, xả nộ mở vòng lofi làm choáng rồi nhảy đổi hai bên đá cực mượt.',
    taunt: 'Thắng thua không quan trọng, quan trọng là mình chill.',
    avatarImage: '',
    art: { shape: 'chillDog', body: '#a97e57', accent: '#6b7585', ear: 'dogFlop', face: 'chillSmile', limbs: '#36588c' }
  },
  {
    id: 'ham',
    name: 'Hamster Hai Ngón',
    cardColor: '#b9d3f0',
    hp: 98, spd: 3.1, backSpd: 2.6, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.05 },
    spId: 'seeds',     spName: 'Phun hạt',
    ultId: 'camera',   ultName: 'Chụp hình nào',
    tagline: 'phun 5 hạt liên thanh, nháy flash chụp ảnh',
    lore: 'Nhỏ con nhưng giơ hai ngón chữ V cực cháy. Phun liên thanh 5 hạt hướng dương dồn góc, tuyệt chiêu đếm 1-2-3 rồi nháy 6 phát đèn flash chốt bằng tấm ảnh kỷ niệm.',
    taunt: 'Cười lên nào, tấm ảnh nằm sàn này đẹp lắm!',
    avatarImage: '',
    art: { shape: 'hamster', body: '#d89b62', accent: '#fff2dc', ear: 'roundSmall', face: 'cuteHamster', limbs: '#c4864f' }
  },
  {
    id: 'ngua',
    name: 'Ngựa Dựa Tường',
    cardColor: '#cdbfb0',
    hp: 107, spd: 2.7, backSpd: 2.3, dmgScale: 1.0,
    q: { f: 1, rx: 1.05, dmg: 1.08 },
    spId: 'hairFlip',  spName: 'Hất tóc',
    ultId: 'storm',    ultName: 'Suy',
    tagline: 'hất tóc hủy đạn, mây đen sét đánh',
    lore: 'Đứng dựa tường nhìn xa xăm đầy tâm trạng. Một cú hất tóc xóa sạch mọi đường đạn thường lao tới, xả nộ gọi nguyên đám mây suy bám theo đầu đối thủ rồi giáng sét.',
    taunt: 'Thắng cũng buồn, mà thua thì không phải tao.',
    avatarImage: '',
    art: { shape: 'horse', body: '#63493a', accent: '#2b1e17', ear: 'horseEar', face: 'broodingHorse', limbs: '#4e372a' }
  },
  {
    id: 'tu',
    name: 'Mèo Ba Tư',
    cardColor: '#c9b08e',
    hp: 100, spd: 2.7, backSpd: 2.3, dmgScale: 1.0,
    q: { f: 1, rx: 1.02, dmg: 1.03 },
    spId: 'boxTrap',   spName: 'Quăng thùng',
    ultId: 'qRain',    ultName: 'Ủa gì vậy trời',
    tagline: 'quăng thùng úp đầu choáng, mưa dấu hỏi',
    lore: 'Lông xù trắng muốt nhưng chuyên úp thùng carton thẳng lên đầu đối thủ gây choáng cực lâu. Xả nộ gọi 7 dấu chấm hỏi khổng lồ rơi thẳng xuống đầu đối thủ.',
    taunt: 'Ủa gì vậy trời? Mới chạm nhẹ đã gục rồi?',
    avatarImage: '',
    art: { shape: 'fluffyCat', body: '#f7f5f0', accent: '#d8cfc0', ear: 'catRound', face: 'confusedFluff', limbs: '#ece6da' }
  }
];

// Kho cache ảnh tùy chỉnh của người dùng (nếu có gán avatarImage)
window.GAME.CHAR_IMAGES = {};

window.GAME.preloadCharImage = function (ch) {
  if (!ch || !ch.avatarImage) return;
  if (window.GAME.CHAR_IMAGES[ch.id] && window.GAME.CHAR_IMAGES[ch.id].src === ch.avatarImage) return;
  var img = new Image();
  img.onload = function () {
    window.GAME.CHAR_IMAGES[ch.id] = { img: img, src: ch.avatarImage, ready: true };
    if (window.GAME.onImageReady) window.GAME.onImageReady();
  };
  img.onerror = function () {
    window.GAME.CHAR_IMAGES[ch.id] = { img: null, src: ch.avatarImage, ready: false };
  };
  img.src = ch.avatarImage;
};

window.GAME.loadCharacters = function () {
  var list = window.GAME.cloneDeep(window.GAME.DEFAULT_CHARACTERS);
  try {
    var saved = localStorage.getItem('mdk_custom_chars_v1');
    if (saved) {
      var map = JSON.parse(saved);
      list.forEach(function (ch) {
        if (map[ch.id]) {
          var ov = map[ch.id];
          ['name', 'cardColor', 'hp', 'spd', 'backSpd', 'dmgScale', 'tagline', 'spName', 'ultName', 'taunt', 'avatarImage'].forEach(function (k) {
            if (ov[k] !== undefined) ch[k] = ov[k];
          });
        }
      });
    }
  } catch (e) {}
  window.GAME.CHARS = list;
  window.GAME.CHAR_MAP = {};
  list.forEach(function (c) {
    window.GAME.CHAR_MAP[c.id] = c;
    if (c.avatarImage) window.GAME.preloadCharImage(c);
  });
  return list;
};

window.GAME.loadCharacters();
