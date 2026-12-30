/* ============================================================================
 * characters.js — 22 VÕ SĨ MEME ĐỘC BẢN (22 BỘ CHIÊU, 22 NỘI TẠI, 22 SP1 + 22 SP2 + 22 ULT)
 *
 * - Tất cả 22 võ sĩ đều có Sprite Sheet 6 tư thế sắc nét (sp-*.webp).
 * - Mỗi võ sĩ có Hệ phái riêng, Nội tại riêng, Đòn thường & Combo tùy biến (moveMods),
 *   Màu & Kiểu hiệu ứng chém/đấm riêng (fxColor / hitStyle), 2 Chiêu riêng (SP1 & SP2)
 *   và 1 Tuyệt chiêu độc bản.
 * - Tương thích hoàn toàn với Xưởng Tùy Chỉnh & kéo thả phẳng lên GitHub Pages.
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.DEFAULT_CHARACTERS = [
  {
    id: 'xanh',
    name: 'Mặt Xanh',
    archetype: 'Đấu Sĩ Đường Phố',
    cardColor: '#ffd21f',
    fxColor: '#76c893',
    hitStyle: 'heavy',
    spriteSheet: 'sp-xanh.webp',
    hp: 104, spd: 2.7, backSpd: 2.2, dmgScale: 1.02,
    q: null,
    passive: 'grudgeRage',
    passiveName: 'Cay Cú Tích Nộ',
    passiveDesc: 'Ăn đòn hồi thêm +35% thanh Nộ.',
    moveMods: {
      p3: { label: 'THIẾT ĐẦU CÔNG', a0: 7, a1: 13, end: 30, dmg: 10, rx: 104, step: 5.0, kb: 4.2, lift: 9.6, armor: true },
      k3: { label: 'ĐÁ HẤT GẠCH', dmg: 10, rx: 118, kb: 9.0, lift: 5.8 }
    },
    spId: 'brick',      spName: 'Quăng gạch',
    sp2Id: 'headbutt',  sp2Name: 'Thiết Đầu Húc',
    ultId: 'wail',      ultName: 'Gào khóc ăn vạ',
    comboGuide: 'J-J-J (giáp) → E (Húc) → H (Quăng gạch)',
    tagline: 'quăng gạch, húc đầu có giáp, gào khóc ăn vạ',
    lore: 'Đời vả cho xanh mặt nhưng trong túi lúc nào cũng thủ sẵn cục gạch. Càng bị đấm càng nhanh đầy nộ, lao đầu húc xuyên đòn rồi lăn ra gào khóc chấn động cả khu phố.',
    taunt: 'Trả dép đây rồi nói chuyện tiếp!',
    avatarImage: '',
    art: { shape: 'roundBlob', body: '#829c84', accent: '#627a64', ear: 'floppyDark', face: 'grumpyLip', limbs: '#748e76' }
  },
  {
    id: 'do',
    name: 'Anh Đơ',
    archetype: 'Võ Sư Mặt Lạnh',
    cardColor: '#8fb37e',
    fxColor: '#ff6b9d',
    hitStyle: 'comic',
    spriteSheet: 'sp-do.webp',
    hp: 102, spd: 3.0, backSpd: 2.5, dmgScale: 1.0,
    q: null,
    passive: 'stoneFace',
    passiveName: 'Mặt Đơ Bất Biến',
    passiveDesc: 'Giảm 15% mọi sát thương nhận vào.',
    moveMods: {
      p2: { label: 'CHƯỞNG TỈNH BƠ', rx: 108, step: 3.8, dmg: 5.5 },
      k2: { label: 'ĐÁ LẠNH LÙNG', rx: 116, step: 4.0, next: { p: 'p3', k: 'k3' } },
      fk: { label: 'ĐÁ BAY MẶT ĐƠ', dmg: 11.5, rx: 108, kb: 7.4 }
    },
    spId: 'heart',        spName: 'Bắn tim',
    sp2Id: 'deadpanSnap', sp2Name: 'Chưởng Đẩy Khí',
    ultId: 'village',     ultName: 'Cả làng ra đấm',
    comboGuide: 'J-K-K (đá văng) hoặc J-J-H (Bắn tim) / E (Đẩy khí)',
    tagline: 'giảm 15% sát thương, bắn tim, chưởng khí, gọi cả làng',
    lore: 'Ăn đấm tới tấp mà mặt vẫn tỉnh bơ như không có chuyện gì nhờ lớp da mặt dày giảm 15% sát thương. Hay thả tim làm màu từ xa, áp sát thì phất tay đẩy khí rồi réo cả làng kéo sang.',
    taunt: 'Bình tĩnh đi bạn ơi, mới gọi có nửa xóm thôi.',
    avatarImage: '',
    art: { shape: 'humanoid', body: '#f0c8a8', accent: '#2c4678', ear: 'none', face: 'blankSmile', limbs: '#e3b896' }
  },
  {
    id: 'meo',
    name: 'Mèo Chói',
    archetype: 'Sát Thủ Phản Đòn',
    cardColor: '#e8a7c4',
    fxColor: '#ffe45e',
    hitStyle: 'electric',
    spriteSheet: 'sp-meo.webp',
    hp: 95, spd: 3.45, backSpd: 2.95, dmgScale: 1.0,
    q: { f: 2, rx: 0.96, dmg: 1.05 },
    passive: 'flashCounter',
    passiveName: 'Phản Quang Chói Mắt',
    passiveDesc: 'Đòn Phản Đòn (Counter) tăng +40% sát thương.',
    moveMods: {
      p1: { label: 'VẢ CHỚP NHOÁNG', a0: 2, a1: 6, end: 13, dmg: 4.5, rx: 98, step: 3.2 },
      p2: { label: 'TÁT ÁNH SÁNG', a0: 3, a1: 7, end: 15, dmg: 5.5, rx: 104, step: 3.8 }
    },
    spId: 'parry',      spName: 'Giơ mặt phản đòn',
    sp2Id: 'flashStep', sp2Name: 'Tốc Biến Sau Lưng',
    ultId: 'laser',     ultName: 'Tia sáng chân lý',
    comboGuide: 'E (Tốc biến sau lưng) → J-J-J → H (Phản đòn)',
    tagline: 'tốc biến sau lưng, phản đòn cực đau, tia sáng chân lý',
    lore: 'Nhỏ con, chạy cực lẹ. Chuyên tốc biến chớp mắt ra sau lưng đối thủ hoặc giơ mặt hứng đòn rồi vả ngược cực đau, đủ nộ thì bắn tia sáng chân lý xuyên màn hình.',
    taunt: 'Đấm mạnh nữa lên, chưa thấy ngứa luôn á.',
    avatarImage: '',
    art: { shape: 'cat', body: '#f4f2ec', accent: '#48484f', ear: 'catPoint', face: 'squintSmug', limbs: '#e8e5dc' }
  },
  {
    id: 'cam',
    name: 'Mèo Cam',
    archetype: 'Quyền Vương Cận Chiến',
    cardColor: '#9cc3ea',
    fxColor: '#ff7b29',
    hitStyle: 'claw',
    spriteSheet: 'sp-cam.webp',
    hp: 100, spd: 3.15, backSpd: 2.6, dmgScale: 1.02,
    q: { f: 2, rx: 1.04, dmg: 1.08 },
    passive: 'comboHeat',
    passiveName: 'Quyền Càng Đánh Càng Nóng',
    passiveDesc: 'Mỗi hit nối combo tăng thêm +6% sát thương.',
    moveMods: {
      p1: { label: 'JAB HOÀNG THƯỢNG', a0: 3, a1: 7, end: 14, dmg: 4.5, step: 3.8 },
      p2: { label: 'CROSS CÀO MẶT', a0: 3, a1: 7, end: 15, dmg: 6, step: 4.4 },
      p3: { label: 'MÓC LỬA CẰM', a0: 5, a1: 11, end: 25, dmg: 9.5, step: 5.4, lift: 10.6, jumpCancel: true }
    },
    spId: 'duckHook',    spName: 'Lách người móc hàm',
    sp2Id: 'tigerUpper', sp2Name: 'Thăng Long Móc Hàm',
    ultId: 'box7',       ultName: 'Bảy cú vào mỏ',
    comboGuide: 'J-J-J → H (Lách móc) → E (Thăng Long) → L (7 cú)',
    tagline: 'combo càng dài càng đau, lách móc hàm, thăng long cằm',
    lore: 'Hoàng thượng hệ võ đài, mặt hầm hầm như sắp đòi nợ. Chuyên lách né móc thẳng cằm hoặc tung Thăng Long bất tử chống nhảy, dính chuỗi 7 cú vào mỏ là ngồi xem phim.',
    taunt: 'Mới dợt nhẹ 7 cái đã nằm rồi sao?',
    avatarImage: '',
    art: { shape: 'cat', body: '#e59246', accent: '#b35c1e', ear: 'catPoint', face: 'fierceCat', limbs: '#d98338', stripe: true }
  },
  {
    id: 'ca',
    name: 'Mèo Cá',
    archetype: 'Khống Chế Tầm Xa',
    cardColor: '#c9b6f2',
    fxColor: '#5ab4f2',
    hitStyle: 'water',
    spriteSheet: 'sp-ca.webp',
    hp: 100, spd: 2.8, backSpd: 2.35, dmgScale: 1.0,
    q: null,
    passive: 'elasticReach',
    passiveName: 'Tay Dài Co Giãn',
    passiveDesc: 'Đòn đấm tay có tầm với dài hơn +25%.',
    moveMods: {
      p2: { label: 'VẢ TAY DÀI', rx: 136, step: 2.8, dmg: 5.5, kb: 1.2 },
      p3: { label: 'KÉO CỔ HẤT CÁ', rx: 148, step: 2.4, dmg: 8.5, kb: -2.6, lift: 9.2, jumpCancel: true }
    },
    spId: 'longGrab',  spName: 'Tay dài lôi cổ',
    sp2Id: 'fishSlap', sp2Name: 'Quất Cá Đẩy Lùi',
    ultId: 'fishSpin', ultName: 'Quẩy cá tơi bời',
    comboGuide: 'H (Lôi cổ) → J-J-J (tay dài) → E (Quất cá)',
    tagline: 'tay dài +25% tầm đánh, lôi cổ, quất cá, quẩy cá khổng lồ',
    lore: 'Mặt ngơ ngơ tưởng hiền khô, ai ngờ cả đòn thường lẫn chiêu đều thò tay dài ngoằng lôi cổ từ đầu bên kia sân. Sung sức lên còn ôm nguyên con cá khổng lồ quay như chong chóng.',
    taunt: 'Đứng xa cũng vô ích, tay tôi dài lắm!',
    avatarImage: '',
    art: { shape: 'chibiCat', body: '#fbfcff', accent: '#5aa6e8', ear: 'catRound', face: 'happyDerp', limbs: '#eef3ff', prop: 'miniFish' }
  },
  {
    id: 'ly',
    name: 'Hải Ly',
    archetype: 'Đại Gia Kiểm Soát',
    cardColor: '#f4a7a0',
    fxColor: '#52b788',
    hitStyle: 'comic',
    spriteSheet: 'sp-ly.webp',
    hp: 106, spd: 2.9, backSpd: 2.5, dmgScale: 1.0,
    q: null,
    passive: 'richTax',
    passiveName: 'Thu Thuế Đại Gia',
    passiveDesc: 'Đánh trúng cướp 4 điểm Nộ của đối thủ.',
    moveMods: {
      p3: { label: 'XUA TAY ĐUỔI KHÁCH', rx: 122, dmg: 8.5, kb: 9.4, lift: 4.5 },
      k2: { label: 'ĐÁ GIỮ KHOẢNG CÁCH', rx: 124, kb: 6.4 }
    },
    spId: 'reflect',    spName: 'Thôi xin đấy',
    sp2Id: 'cashVault', sp2Name: 'Ném Vali Tiền',
    ultId: 'moneyRain', ultName: 'Đập tiền vào mặt',
    comboGuide: 'H (Dội đạn) → E (Ném cọc tiền) → J-J-J (xua tay)',
    tagline: 'cướp nộ đối thủ, dội ngược đạn, ném cọc tiền, mưa tiền',
    lore: 'Hệ đại gia "thôi xin đấy", vừa đánh vừa thu thuế cướp thanh Nộ đối thủ. Gạch hay tim bay tới đều xua tay trả về nơi sản xuất, rảnh thì quăng cọc tiền và gọi mưa tiền phủ sân.',
    taunt: 'Thôi xin đấy, cầm ít tiền về mua dầu gió đi.',
    avatarImage: '',
    art: { shape: 'beaver', body: '#f295a8', accent: '#ffd3dd', ear: 'roundSmall', face: 'unimpressed', limbs: '#e38095' }
  },
  {
    id: 'u',
    name: 'Mèo Ú',
    archetype: 'Xe Tăng Hạng Nặng',
    cardColor: '#f0c9a0',
    fxColor: '#f4a261',
    hitStyle: 'heavy',
    spriteSheet: 'sp-u.webp',
    hp: 112, spd: 2.45, backSpd: 2.05, dmgScale: 1.06,
    q: null,
    passive: 'chubbyPoise',
    passiveName: 'Mỡ Đàn Hồi Siêu Giáp',
    passiveDesc: 'Đòn nặng (J cuối / K cuối) có Giáp Siêu Cứng không bị ngắt.',
    moveMods: {
      p3: { label: 'ỦI BỤNG MÈO Ú', a0: 7, a1: 14, end: 32, dmg: 11, rx: 114, step: 5.0, kb: 7.4, lift: 8.8, armor: true },
      k3: { label: 'ĐÈ BẸP ĐẤT', a0: 8, a1: 14, end: 31, dmg: 11.5, rx: 120, kb: 9.2, lift: 6.4, armor: true },
      sw: { label: 'LĂN QUÉT BỤNG', rx: 126, dmg: 7.5 }
    },
    spId: 'taiyaki',    spName: 'Quăng bánh cá',
    sp2Id: 'bellySlam', sp2Name: 'Nhảy Đè Chấn Địa',
    ultId: 'roller',    ultName: 'Xe lu mèo ú',
    comboGuide: 'H (Bánh cá nảy) → E (Nhảy đè) → J-J-J (ủi bụng siêu giáp)',
    tagline: 'siêu giáp đòn nặng, bánh cá nảy, nhảy đè đất, xe lu 5 lượt',
    lore: 'Đi bộ hơi chậm nhưng sức nặng và lớp mỡ đàn hồi giúp ủi xuyên đòn đối thủ. Ném bánh cá nảy khóa chân, nhảy đè rung sàn rồi cuộn tròn thành quả xe lu lăn 5 lượt.',
    taunt: 'Tránh ra, tôi đang giảm cân bằng cách lăn!',
    avatarImage: '',
    art: { shape: 'chubbyCat', body: '#fff9ef', accent: '#b87443', ear: 'catRound', face: 'softChubby', limbs: '#f0dec6' }
  },
  {
    id: 'vang',
    name: 'Thỏ Vàng',
    archetype: 'Không Chiến Tăng Động',
    cardColor: '#8fd0c4',
    fxColor: '#ffd21f',
    hitStyle: 'comic',
    spriteSheet: 'sp-vang.webp',
    hp: 104, spd: 3.35, backSpd: 2.85, dmgScale: 1.0,
    q: null,
    passive: 'doubleJump',
    passiveName: 'Bật Nhảy 2 Lần',
    passiveDesc: 'Có thể bấm W nhảy thêm 1 nhịp nữa giữa không trung!',
    moveMods: {
      jp: { label: 'ĐẤM LÒ XO KHÔNG TRUNG', dmg: 7.5, rx: 104, lift: 4.5 },
      jk: { label: 'ĐÁ XOÁY KHÔNG TRUNG', dmg: 8.5, rx: 112, kb: 4.2, lift: 3.6 },
      up: { label: 'BẬT CAO TUNG TRỜI', dmg: 9, lift: 11.4, jumpCancel: true }
    },
    spId: 'spinJump',      spName: 'Phi thân xoay vòng',
    sp2Id: 'carrotRocket', sp2Name: 'Tên Lửa Cà Rốt',
    ultId: 'truck',        ultName: 'Xe tải mất phanh',
    comboGuide: '↓+J → W → J-K → W (nhảy lần 2) → E (Tên lửa cà rốt)',
    tagline: 'nhảy 2 lần trên không, phi thân xoay, tên lửa cà rốt, xe tải',
    lore: 'Lanh chanh tăng động số một sàn đấu với khả năng nhảy 2 nhịp trên không trung. Phóng tên lửa cà rốt, phi thân xoay vòng rồi gọi hẳn chiếc xe tải vàng mất phanh ủi phẳng sân.',
    taunt: 'Yaha! Bíp bíp, né đường cho xe tải đi qua!',
    avatarImage: '',
    art: { shape: 'rabbit', body: '#fff1b3', accent: '#f7c96e', ear: 'rabbitLong', face: 'chaoticCute', limbs: '#f5e19a' }
  },
  {
    id: 'hong',
    name: 'Thỏ Hồng',
    archetype: 'Pháp Sư Khịa Tầm Trung',
    cardColor: '#a9d97f',
    fxColor: '#ff70a6',
    hitStyle: 'sass',
    spriteSheet: 'sp-hong.webp',
    hp: 102, spd: 2.85, backSpd: 2.45, dmgScale: 1.0,
    q: null,
    passive: 'sassBurn',
    passiveName: 'Khịa Cay Bỏng Mặt',
    passiveDesc: 'Chiêu riêng trúng gây hiệu ứng Cay Bỏng (rút 3 HP theo giây).',
    moveMods: {
      p2: { label: 'CHỌC KHỊA TẦM XA', rx: 130, dmg: 5.5, kb: 3.6 },
      p3: { label: 'BÚNG TRÁN CHẤN ĐỘNG', rx: 138, dmg: 9, kb: 6.2, lift: 8.6 }
    },
    spId: 'pointLong', spName: 'Chỉ mặt đặt tên',
    sp2Id: 'sassRing', sp2Name: 'Vòng Khịa Phản Chấn',
    ultId: 'aura',     ultName: 'Hào quang cực gắt',
    comboGuide: 'J-J-J (chọc xa) → H (Chỉ mặt 255px) → E (Vòng khịa)',
    tagline: 'chiêu gây bỏng cay, chỉ mặt 255px, vòng khịa, hào quang AoE',
    lore: 'Mặt lạnh như tiền nhưng miệng khịa xuyên lục địa khiến đối thủ dính hiệu ứng Cay Bỏng rút máu dần. Chiêu chỉ mặt với tận 255px và vòng khịa hất văng mọi kẻ dám lại gần.',
    taunt: 'Nhìn kỹ lại xem ai mới là vai chính ở đây.',
    avatarImage: '',
    art: { shape: 'rabbit', body: '#f7a5c8', accent: '#e072a4', ear: 'rabbitLong', face: 'deadpanSass', limbs: '#eb8fb7' }
  },
  {
    id: 'cho',
    name: 'Chó Chi',
    archetype: 'Cuồng Thú Áp Sát',
    cardColor: '#e6b0e0',
    fxColor: '#ff595e',
    hitStyle: 'claw',
    spriteSheet: 'sp-cho.webp',
    hp: 108, spd: 3.35, backSpd: 2.8, dmgScale: 1.0,
    q: { f: 1, rx: 1.02, dmg: 1.03 },
    passive: 'bloodHunt',
    passiveName: 'Đánh Hơi Hút Máu',
    passiveDesc: 'Mỗi đòn đánh trúng hồi ngay +1.2 HP cho Chó Chi.',
    moveMods: {
      p1: { label: 'CÀO NHANH', a0: 3, a1: 7, end: 15, step: 4.0, dmg: 4.5 },
      p2: { label: 'CẮN LAO TỚI', a0: 3, a1: 8, end: 16, step: 5.2, dmg: 5.5 },
      k1: { label: 'ĐÁ LƯỚT SĂN MỒI', step: 4.6, rx: 112 }
    },
    spId: 'scooter',     spName: 'Tông xe trượt',
    sp2Id: 'feralPounce',sp2Name: 'Vồ Cắn Trên Không',
    ultId: 'feral',      ultName: 'Chó điên mất xích',
    comboGuide: 'H (Xe trượt) → J-J-K → E (Nhảy vồ) → L (Xoáy cắn 6 nhịp)',
    tagline: 'đánh trúng hút máu, tông xe trượt, nhảy vồ, xoáy cắn mất xích',
    lore: 'Mắt lồi nhưng tốc độ và độ lì đều đáng sợ, đánh trúng là tự hồi máu. Phóng xe trượt, nhảy vồ từ trên cao rồi hóa cuồng tung lốc xoáy cắn xé 6 nhịp độc nhất vô nhị.',
    taunt: 'Gâu gâu! Đứng lại coi ai chạy nhanh hơn!',
    avatarImage: '',
    art: { shape: 'dog', body: '#e8cfa9', accent: '#9c6c46', ear: 'dogWide', face: 'bugEyeDog', limbs: '#d9bc92' }
  },
  {
    id: 'tu',
    name: 'Mèo Ba Tư',
    archetype: 'Quái Kiệt Đặt Bẫy',
    cardColor: '#c9b08e',
    fxColor: '#d8c3a5',
    hitStyle: 'claw',
    spriteSheet: 'sp-tu.webp',
    hp: 100, spd: 2.85, backSpd: 2.45, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.04 },
    passive: 'trickMixup',
    passiveName: 'Đánh Lừa Cao Thấp',
    passiveDesc: 'Đòn đánh trên đầu (overhead) & quét giò +22% sát thương.',
    moveMods: {
      k2: { label: 'VẢ BỔ ĐẦU (CAO)', a0: 6, a1: 11, end: 22, dmg: 7.5, rx: 112, lv: 'high', next: { k: 'sw', p: 'p3' } },
      sw: { label: 'QUÉT VUỐT NGẦM', a0: 4, a1: 10, end: 23, dmg: 7.5, rx: 122, lv: 'low', duck: true }
    },
    spId: 'boxTrap',  spName: 'Quăng thùng',
    sp2Id: 'yarnMine',sp2Name: 'Bẫy Cuộn Len',
    ultId: 'qRain',   ultName: 'Ủa gì vậy trời',
    comboGuide: 'E (Gài bẫy len) → H (Úp thùng choáng) → K-K (Cao-Thấp phá đỡ)',
    tagline: 'phá đỡ cao/thấp +22%, úp thùng choáng, bẫy cuộn len, mưa dấu ?',
    lore: 'Lông xù trắng muốt nhưng cực kỳ quái chiêu: chuyên gài bẫy cuộn len dưới đất, úp thùng carton gây choáng lâu rồi đánh trộn đòn Cao-Thấp khiến đối thủ đỡ nhầm liên tục.',
    taunt: 'Ủa gì vậy trời? Mới chạm nhẹ đã gục rồi?',
    avatarImage: '',
    art: { shape: 'fluffyCat', body: '#f7f5f0', accent: '#d8cfc0', ear: 'catRound', face: 'confusedFluff', limbs: '#ece6da' }
  },
  {
    id: 'cheems',
    name: 'Chó Vàng Bonk',
    archetype: 'Chuyên Gia Gây Choáng',
    cardColor: '#ffe066',
    fxColor: '#ffb703',
    hitStyle: 'bonk',
    spriteSheet: 'sp-cheems.webp',
    isNew: true,
    hp: 108, spd: 3.0, backSpd: 2.5, dmgScale: 1.05,
    q: { f: 1, rx: 1.08, dmg: 1.06 },
    passive: 'bonkDaze',
    passiveName: 'Gậy Gỗ Gây Lú',
    passiveDesc: 'Đòn nặng (J cuối / ↓+J / K cuối) gây thêm +6f choáng BONK!',
    moveMods: {
      p3: { label: 'GÕ GẬY BONK!', a0: 6, a1: 12, end: 28, dmg: 10, rx: 124, step: 4.4, stun: 30, lift: 8.6, bonk: true, jumpCancel: true },
      up: { label: 'GÕ ĐỈNH ĐẦU BONK!', a0: 5, a1: 13, end: 30, dmg: 9.5, rx: 112, stun: 30, lift: 10.2, bonk: true, tall: true, jumpCancel: true },
      k3: { label: 'VỤT GẬY BAY XA', rx: 128, dmg: 10.5, kb: 9.6, lift: 6.0, bonk: true }
    },
    spId: 'bonk',       spName: 'Gõ Bonk Gậy Gỗ',
    sp2Id: 'batHomeRun',sp2Name: 'Vụt Home Run Phản Đạn',
    ultId: 'hornyJail', ultName: 'Đập Vào Trại Giam',
    comboGuide: 'J-J-J (BONK!) → H (Nhảy gõ choáng) → E (Vụt Home Run)',
    tagline: 'gậy gỗ gây choáng lâu, vụt Home Run phản đạn, nhốt lồng sắt',
    lore: 'Meme Việt Nam huyền thoại: tay cầm gậy bóng chày sẵn sàng gõ "BONK!" làm đối thủ lún đầu choáng váng, còn biết vụt Home Run đập bật đạn đối thủ và nhốt vào trại giam!',
    taunt: 'BONK! Vào trại giam ngồi sám hối đi cưng!',
    avatarImage: '',
    art: { shape: 'dog', body: '#f2c15a', accent: '#b88228', ear: 'dogWide', face: 'bugEyeDog', limbs: '#e0ab43' }
  },
  {
    id: 'gau',
    name: 'Gấu Trúc',
    archetype: 'Võ Sư Hạng Nặng',
    cardColor: '#efe9dc',
    fxColor: '#e9ecef',
    hitStyle: 'heavy',
    spriteSheet: 'sp-gau.webp',
    hp: 114, spd: 2.9, backSpd: 2.5, dmgScale: 1.04,
    q: { f: 1, rx: 1.06, dmg: 1.08 },
    passive: 'ironWall',
    passiveName: 'Lì Đòn Không Ngán',
    passiveDesc: 'Đỡ chiêu không mất máu Chip & nhận thêm +4 Nộ.',
    moveMods: {
      p2: { label: 'CHƯỞNG GẤU TRÚC', rx: 114, dmg: 6.5, kb: 3.4 },
      p3: { label: 'BẠT TAI NỔ SAO', a0: 7, a1: 13, end: 29, dmg: 11, rx: 124, step: 4.8, kb: 6.8, lift: 9.2, armor: true },
      k3: { label: 'GIẬM ĐẤT CHẤN ĐỘNG', rx: 128, dmg: 11, kb: 9.4, lift: 6.6, armor: true }
    },
    spId: 'heavySlap',  spName: 'Bạt tai',
    sp2Id: 'bambooSlam',sp2Name: 'Giáng Gậy Trúc Sóng Đất',
    ultId: 'slapRush',  ultName: 'Vả cho tỉnh ngủ',
    comboGuide: 'J-J-J (siêu giáp) → H (Bạt tai) → E (Sóng gậy trúc) → L (Song chưởng)',
    tagline: 'đỡ miễn phí + lên nộ, bạt tai, gậy trúc sóng đất, song chưởng khổng lồ',
    lore: 'Gương mặt biểu cảm huyền thoại, máu dày cực lì. Đỡ đòn hoàn toàn miễn sát thương chip, vung gậy trúc tạo sóng đất và xả nộ tung đôi bàn tay gấu khổng lồ vả nổ màn hình!',
    taunt: 'Đánh thế này chán chả buồn khịa.',
    avatarImage: '',
    art: { shape: 'panda', body: '#ffffff', accent: '#1c1c21', ear: 'roundDark', face: 'memePanda', limbs: '#1c1c21' }
  },
  {
    id: 'vit',
    name: 'Vịt Mài Dao',
    archetype: 'Kiếm Sĩ Xuất Huyết',
    cardColor: '#a9bfe0',
    fxColor: '#48cae4',
    hitStyle: 'blade',
    spriteSheet: 'sp-vit.webp',
    hp: 103, spd: 3.05, backSpd: 2.55, dmgScale: 1.02,
    q: { f: 1, rx: 1.08, dmg: 1.06 },
    passive: 'bladeBleed',
    passiveName: 'Lưỡi Dao Sắc Bén',
    passiveDesc: 'Đòn nặng & chiêu kiếm gây Chảy Máu (3 nhịp rút HP).',
    moveMods: {
      p1: { label: 'CHÉM NGANG', rx: 116, dmg: 4.8, step: 3.2 },
      p2: { label: 'CHÉM CHÉO', rx: 124, dmg: 6.0, step: 3.8 },
      p3: { label: 'TRẢM HẤT TUNG', rx: 132, dmg: 9.5, step: 4.6, lift: 10.0, jumpCancel: true },
      up: { label: 'CHÉM VÒNG CUNG', rx: 120, dmg: 9.0, lift: 10.8, tall: true, jumpCancel: true }
    },
    spId: 'slashWave', spName: 'Chém gió',
    sp2Id: 'knifeFan', sp2Name: 'Phi 3 Dao Hình Quạt',
    ultId: 'knifeRush',ultName: 'Mài xong rồi đó',
    comboGuide: 'J-J-J (chém rộng) → H (Kiếm khí) hoặc E (Phi 3 dao) → L (Mài dao)',
    tagline: 'chém gây chảy máu, kiếm khí cực nhanh, phi 3 dao, lao chém X',
    lore: 'Bình thường trông tròn trịa dễ thương nhưng tay luôn cầm con dao sáng loáng. Mọi nhát chém đều dài và bén gây chảy máu, phi 3 dao hình quạt và xả nộ mài dao chém chữ X.',
    taunt: 'Quạc quạc! Dao mới mài bén lắm đó nha.',
    avatarImage: '',
    art: { shape: 'duck', body: '#ffffff', accent: '#ffb224', ear: 'none', face: 'menacingDuck', limbs: '#ffb224', prop: 'knife' }
  },
  {
    id: 'rach',
    name: 'Chó Rách',
    archetype: 'Chiến Binh Lật Kèo',
    cardColor: '#d8c39a',
    fxColor: '#e6b86a',
    hitStyle: 'claw',
    spriteSheet: 'sp-rach.webp',
    hp: 104, spd: 2.95, backSpd: 2.45, dmgScale: 1.0,
    q: null,
    passive: 'under30Boost',
    passiveName: 'Còn Thở Là Còn Gỡ',
    passiveDesc: 'Dưới 35% máu: +25% Sát thương & +20% Tốc độ chạy!',
    moveMods: {
      p2: { label: 'VẢ BỤI ĐỜI', rx: 108, step: 4.0, dmg: 5.5 },
      p3: { label: 'MÓC LẬT KÈO', rx: 112, step: 5.0, dmg: 9.0, lift: 10.2, jumpCancel: true }
    },
    spId: 'slipper',  spName: 'Ném dép tổ ong',
    sp2Id: 'gritDash',sp2Name: 'Lăn Xả Móc Ngược',
    ultId: 'riceRain',ultName: 'Cả xóm góp gạo',
    comboGuide: 'H (Dép boomerang) → E (Lăn xả né đòn) → J-J-J → L (Góp gạo)',
    tagline: 'dưới 35% máu hóa điên +25% dmg, dép tổ ong boomerang, lăn xả',
    lore: 'Càng ăn hành càng hăng: dưới 35% máu lập tức bùng nổ tăng mạnh sát thương và tốc độ. Ném dép tổ ong boomerang vả 2 chiều, lăn xả móc ngược rồi gọi cả xóm thả bao gạo.',
    taunt: 'Còn thở là còn gỡ, dưới 35% máu mới là lúc tao gánh!',
    avatarImage: '',
    art: { shape: 'dog', body: '#dfbe83', accent: '#8e6d43', ear: 'dogFlop', face: 'scruffyDog', limbs: '#cfa96c' }
  },
  {
    id: 'que',
    name: 'Que Cười Ẻ',
    archetype: 'Bựa Nhân Quấy Rối',
    cardColor: '#ff9d6b',
    fxColor: '#ff9f1c',
    hitStyle: 'comic',
    spriteSheet: 'sp-que.webp',
    hp: 98, spd: 3.25, backSpd: 2.75, dmgScale: 1.0,
    q: null,
    passive: 'trollMeter',
    passiveName: 'Cười Khịa Lên Nộ',
    passiveDesc: 'Đánh trúng tăng thêm +25% Nộ để spam Tuyệt chiêu cực nhanh.',
    moveMods: {
      p2: { label: 'VẢ TAY QUE DÀI', rx: 132, dmg: 5.2, step: 2.6 },
      p3: { label: 'VẢ CƯỜI Ẻ', rx: 138, dmg: 8.5, kb: 5.8, lift: 9.2 },
      k2: { label: 'ĐÁ BỰA LOẠNG CHOẠNG', rx: 122, dmg: 6.5 }
    },
    spId: 'lolWave',    spName: 'Phun chữ LOL',
    sp2Id: 'trollDecoy',sp2Name: 'Đặt Biển Troll Nổ',
    ultId: 'lolStorm',  ultName: 'Cười ẻ vào mặt',
    comboGuide: 'E (Đặt biển Troll) → H (Chữ LOL sóng sin) → L (Bão LOL)',
    tagline: 'tăng +25% nộ, phun chữ LOL sóng sin, biển Troll nổ, bão LOL',
    lore: 'Nhìn bản mặt thôi đã thấy cay cú. Tay chân dài ngoằng khó lường, chuyên đặt biển Troll gài bẫy phát nổ, phun chữ LOL lượn sóng tích nộ siêu tốc rồi xả bão LOL khổng lồ.',
    taunt: 'HAHAHA LOL! Nhìn mặt bạn kìa cay chưa!',
    avatarImage: '',
    art: { shape: 'stickman', body: '#fffef8', accent: '#1a0f0d', ear: 'none', face: 'trollLaugh', limbs: '#1a0f0d' }
  },
  {
    id: 'ech',
    name: 'Ếch Xanh',
    archetype: 'Cận Chiến Lưỡi Dài',
    cardColor: '#b7c0ea',
    fxColor: '#70e000',
    hitStyle: 'sonic',
    spriteSheet: 'sp-ech.webp',
    hp: 102, spd: 2.95, backSpd: 2.45, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.06 },
    passive: 'frogBounce',
    passiveName: 'Đàn Hồi Ếch Xanh',
    passiveDesc: 'Nhảy cao hơn +18% & đòn không trung mạnh hơn +20%.',
    moveMods: {
      p2: { label: 'QUẤT LƯỠI KÉO', rx: 136, dmg: 5.5, kb: -1.8, step: 2.2 },
      up: { label: 'BẬT ẾCH MÓC TRỜI', rx: 100, dmg: 9.5, lift: 11.4, tall: true, jumpCancel: true }
    },
    spId: 'rapid5',      spName: 'Đấm không kịp nhìn',
    sp2Id: 'tongueLash', sp2Name: 'Quất Lưỡi Lôi Cổ',
    ultId: 'scream',     ultName: 'Thét vỡ loa',
    comboGuide: 'E (Lưỡi kéo lại) → H (5 đấm liên thanh) → ↓+J → W → J-K',
    tagline: 'nhảy siêu cao, quất lưỡi kéo về, 5 đấm liên thanh, thét vỡ loa',
    lore: 'Trầm tư ngoài mặt nhưng đánh cận chiến siêu bạo. Quất chiếc lưỡi dài kéo đối thủ bay thẳng vào tầm tay để xả 5 cú đấm tốc độ bàn thờ, đầy nộ thì há mồm thét sóng âm 300px.',
    taunt: 'Feels Good Man. Đấm phát nào thấm phát đó.',
    avatarImage: '',
    art: { shape: 'frog', body: '#69a84f', accent: '#c95e54', ear: 'none', face: 'frogSadSmug', limbs: '#568c3f' }
  },
  {
    id: 'chill',
    name: 'Chill Guy',
    archetype: 'Bậc Thầy Né Tránh',
    cardColor: '#9fbcae',
    fxColor: '#b48cff',
    hitStyle: 'sass',
    spriteSheet: 'sp-chill.webp',
    hp: 106, spd: 2.75, backSpd: 2.4, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.05 },
    passive: 'chillFlow',
    passiveName: 'Phong Thái Thư Giãn',
    passiveDesc: 'Lướt né (←←) bất tử dài gấp đôi & tự hồi +2 HP.',
    moveMods: {
      k1: { label: 'ĐÁ ĐÚT TÚI QUẦN', rx: 118, dmg: 7.5, step: 3.4 },
      k2: { label: 'ĐÁ XOAY THƯ GIÃN', rx: 122, dmg: 7.0, kb: 4.2 },
      p3: { label: 'HÚC VAI KỆ ĐỜI', rx: 106, step: 4.8, dmg: 9.0, lift: 9.0 }
    },
    spId: 'shrugWalk', spName: 'Kệ',
    sp2Id: 'coffeeSip',sp2Name: 'Nhấp Cà Phê Chill',
    ultId: 'lofiSwap', ultName: 'Chill quá mức',
    comboGuide: 'E (Uống cà phê hồi máu + buff) → H (Đi xuyên Kệ) → K-K',
    tagline: 'lướt né bất tử + hồi máu, uống cà phê buff, đi xuyên, lofi đổi bên',
    lore: 'Đút tay túi quần kệ sự đời. Lướt né cực mượt kèm tự hồi máu, rảnh thì đứng nhấp ly cà phê sữa đá hồi 8 HP tăng sát thương, xả nộ mở trường lofi dịch chuyển hai bên đá cực ảo.',
    taunt: 'Thắng thua không quan trọng, quan trọng là mình chill.',
    avatarImage: '',
    art: { shape: 'chillDog', body: '#a97e57', accent: '#6b7585', ear: 'dogFlop', face: 'chillSmile', limbs: '#36588c' }
  },
  {
    id: 'ham',
    name: 'Hamster Hai Ngón',
    archetype: 'Xạ Thủ Siêu Tốc',
    cardColor: '#b9d3f0',
    fxColor: '#90e0ef',
    hitStyle: 'comic',
    spriteSheet: 'sp-ham.webp',
    hp: 98, spd: 3.3, backSpd: 2.8, dmgScale: 1.0,
    q: { f: 2, rx: 1.02, dmg: 1.04 },
    passive: 'tinyEvade',
    passiveName: 'Nhỏ Con Siêu Lẹ',
    passiveDesc: 'Khởi động đòn đánh nhanh bậc nhất & tăng 20% tốc độ lướt.',
    moveMods: {
      p1: { label: 'CHỌC 2 NGÓN NHANH', a0: 2, a1: 6, end: 13, dmg: 4.2, rx: 98, step: 3.6 },
      p2: { label: 'CHỌC CHỮ V', a0: 2, a1: 6, end: 14, dmg: 5.2, rx: 106, step: 4.2 }
    },
    spId: 'seeds',        spName: 'Phun hạt',
    sp2Id: 'acornBarrage',sp2Name: 'Bắn Hạt Dẻ Tầm Cao',
    ultId: 'camera',      ultName: 'Chụp hình nào',
    comboGuide: 'J-J-J (siêu tốc) → H (5 hạt hướng dương) / E (Hạt dẻ nảy)',
    tagline: 'ra đòn siêu nhanh, phun 5 hạt, bắn hạt dẻ cầu vồng, chụp flash',
    lore: 'Nhỏ con nhưng giơ hai ngón chữ V cực cháy. Khởi động đòn nhanh nhất sàn đấu, vừa phun 5 hạt hướng dương ngang vừa bắn hạt dẻ cầu vồng khóa nhảy, xả nộ chụp ảnh kỷ niệm!',
    taunt: 'Cười lên nào, tấm ảnh nằm sàn này đẹp lắm!',
    avatarImage: '',
    art: { shape: 'hamster', body: '#d89b62', accent: '#fff2dc', ear: 'roundSmall', face: 'cuteHamster', limbs: '#c4864f' }
  },
  {
    id: 'ngua',
    name: 'Ngựa Dựa Tường',
    archetype: 'Sát Thủ Đá Hậu',
    cardColor: '#cdbfb0',
    fxColor: '#b5838d',
    hitStyle: 'sonic',
    spriteSheet: 'sp-ngua.webp',
    hp: 107, spd: 2.85, backSpd: 2.45, dmgScale: 1.0,
    q: { f: 1, rx: 1.05, dmg: 1.05 },
    passive: 'hoofImpact',
    passiveName: 'Móng Ngựa Thép',
    passiveDesc: 'Tất cả đòn Đá (K) +22% sát thương và đẩy văng cực xa!',
    moveMods: {
      k1: { label: 'ĐÁ MÓNG TRƯỚC', rx: 128, dmg: 8.2, kb: 4.4, step: 3.4 },
      k2: { label: 'ĐÁ HẬU XOAY NGƯỜI', rx: 138, dmg: 8.0, kb: 5.2, next: { k: 'k3', p: 'p3' } },
      k3: { label: 'ĐÁ HẬU PHÁ TƯỜNG', rx: 148, dmg: 11.5, kb: 10.6, lift: 7.4 }
    },
    spId: 'hairFlip',   spName: 'Hất tóc',
    sp2Id: 'hoofLaunch',sp2Name: 'Đá Hậu Tung Trời',
    ultId: 'storm',     ultName: 'Suy',
    comboGuide: 'K-K-K (chuỗi đá hậu siêu xa) → E (Đá tung trời) → L (Mây Suy)',
    tagline: 'mọi đòn đá +22% dmg, hất tóc xóa đạn, đá hậu tung trời, mây sét',
    lore: 'Đứng dựa tường nhìn xa xăm đầy tâm trạng. Sở hữu cặp vó sau uy lực nhất game với chuỗi K-K-K siêu dài, hất tóc xóa sạch đạn và gọi nguyên đám mây suy bám đầu giáng sét.',
    taunt: 'Thắng cũng buồn, mà thua thì không phải tao.',
    avatarImage: '',
    art: { shape: 'horse', body: '#63493a', accent: '#2b1e17', ear: 'horseEar', face: 'broodingHorse', limbs: '#4e372a' }
  },
  {
    id: 'capy',
    name: 'Capybara Thờ Ơ',
    archetype: 'Đỡ Đòn Hồi Phục',
    cardColor: '#b7e4c7',
    fxColor: '#4cc9f0',
    hitStyle: 'water',
    spriteSheet: 'sp-capy.webp',
    isNew: true,
    hp: 114, spd: 2.65, backSpd: 2.25, dmgScale: 1.0,
    q: null,
    passive: 'zenRegen',
    passiveName: 'Tâm Bất Biến Hồi Máu',
    passiveDesc: 'Đứng yên hoặc đi bộ hồi +1.2 HP/giây & đòn nặng có Giáp Cứng.',
    moveMods: {
      p3: { label: 'HÚC THÂN THỜ Ơ', a0: 7, a1: 13, end: 30, dmg: 10, rx: 116, step: 4.2, kb: 5.8, lift: 9.2, armor: true },
      k3: { label: 'VUNG SÓNG QUÝT', a0: 7, a1: 13, end: 29, dmg: 10.5, rx: 126, step: 4.6, kb: 8.6, lift: 6.4, armor: true },
      sw: { label: 'DẬM NƯỚC SUỐI', rx: 124, dmg: 7.2 }
    },
    spId: 'tangerine', spName: 'Ném Quýt Hồi Máu',
    sp2Id: 'zenGeyser',sp2Name: 'Cột Suối Nước Nóng',
    ultId: 'onsenWave',ultName: 'Suối Nước Nóng',
    comboGuide: 'H (Ném quýt hồi máu) → E (Cột suối hất tung) → J-J-J (siêu giáp)',
    tagline: 'tự hồi máu + giáp cứng, ném quýt, cột suối hất tung, sóng onsen',
    lore: 'Bộ trưởng Bộ Ngoại giao với trái quýt cân bằng trên đầu. Tâm tịnh tự hồi máu liên tục, biết gọi cột suối nước nóng phun thẳng dưới chân đối thủ rồi cuốn phăng sàn bằng đại sóng Onsen!',
    taunt: 'Ồn ào quá, ngâm nước nóng chút cho đỡ căng đi bạn.',
    avatarImage: '',
    art: { shape: 'capybara', body: '#a87c52', accent: '#ff8c24', ear: 'roundSmall', face: 'unimpressed', limbs: '#8a603b' }
  },
  {
    id: 'gacon',
    name: 'Gà Trống Gáy Sớm',
    archetype: 'Sát Thủ Không Chiến',
    cardColor: '#ffad87',
    fxColor: '#ff595e',
    hitStyle: 'feathers',
    spriteSheet: 'sp-gacon.webp',
    isNew: true,
    hp: 102, spd: 3.45, backSpd: 2.9, dmgScale: 1.04,
    q: { f: 2, rx: 1.04, dmg: 1.06 },
    passive: 'dawnWings',
    passiveName: 'Đôi Cánh 4 Giờ Sáng',
    passiveDesc: 'Nhảy 2 lần trên không & đá không trung (K) bổ nhào cực gắt!',
    moveMods: {
      p1: { label: 'MỔ NHANH', a0: 3, a1: 7, end: 14, dmg: 4.5, rx: 102, step: 3.6 },
      p2: { label: 'MỔ LIÊN HOÀN', a0: 3, a1: 7, end: 15, dmg: 5.8, rx: 110, step: 4.4 },
      up: { label: 'VỖ CÁNH HẤT TRỜI', a0: 4, a1: 12, end: 27, dmg: 9.0, rx: 106, lift: 11.2, tall: true, jumpCancel: true },
      jk: { label: 'CỰA GÀ BỔ NHÀO', a0: 4, a1: 20, end: 28, dmg: 9.0, rx: 106, kb: 5.6, lift: 2.6, dive: true, air: true }
    },
    spId: 'peckDash', spName: 'Mổ Tốc Độ Bàn Thờ',
    sp2Id: 'eggBomb', sp2Name: 'Trứng Gà Nổ Bùng',
    ultId: 'crowBoom',ultName: 'Ò Ó O Sấm Sét',
    comboGuide: 'J-J-↓+J → W → K (Cựa bổ nhào) → H (Mổ 4 phát) / E (Trứng nổ)',
    tagline: 'nhảy 2 lần + đá bổ nhào, mổ 4 phát, trứng nổ, gáy Ò Ó O sấm sét',
    lore: 'Thánh gáy 4 giờ sáng đeo kính râm băng đô đỏ cực ngầu. Tung cánh nhảy 2 nhịp rồi bổ cựa từ trên trời xuống, quăng trứng nổ choáng và gáy Ò Ó O sấm sét rung chuyển sân đấu!',
    taunt: 'Ò Ó O! Sáng rồi dậy ăn hành thôi bạn ơi!',
    avatarImage: '',
    art: { shape: 'rooster', body: '#fff7e6', accent: '#e63946', ear: 'none', face: 'coolRooster', limbs: '#f4a261' }
  }
];

// Kho cache ảnh tùy chỉnh & sprite sheet 3x2
window.GAME.CHAR_IMAGES = {};
window.GAME.SPRITE_SHEETS = {};

window.GAME.preloadCharAssets = function (ch) {
  if (!ch) return;
  if (ch.spriteSheet) {
    var existing = window.GAME.SPRITE_SHEETS[ch.id];
    if (!existing || existing.src !== ch.spriteSheet) {
      var simg = new Image();
      simg.onload = function () {
        window.GAME.SPRITE_SHEETS[ch.id] = { img: simg, src: ch.spriteSheet, ready: true };
        if (window.GAME.onAssetLoaded) window.GAME.onAssetLoaded();
      };
      simg.onerror = function () {
        window.GAME.SPRITE_SHEETS[ch.id] = { img: null, src: ch.spriteSheet, ready: false };
      };
      simg.src = ch.spriteSheet;
    }
  }
  if (ch.avatarImage) {
    var ex2 = window.GAME.CHAR_IMAGES[ch.id];
    if (!ex2 || ex2.src !== ch.avatarImage) {
      var img = new Image();
      img.onload = function () {
        window.GAME.CHAR_IMAGES[ch.id] = { img: img, src: ch.avatarImage, ready: true, isSheet: !!ch.avatarIsSheet };
        if (window.GAME.onAssetLoaded) window.GAME.onAssetLoaded();
      };
      img.onerror = function () {
        window.GAME.CHAR_IMAGES[ch.id] = { img: null, src: ch.avatarImage, ready: false, isSheet: false };
      };
      img.src = ch.avatarImage;
    }
  }
};

window.GAME.preloadCharImage = window.GAME.preloadCharAssets;

window.GAME.loadCharacters = function () {
  var list = window.GAME.cloneDeep(window.GAME.DEFAULT_CHARACTERS);
  try {
    var saved = localStorage.getItem('mdk_custom_chars_v2');
    if (saved) {
      var map = JSON.parse(saved);
      list.forEach(function (ch) {
        if (map[ch.id]) {
          var ov = map[ch.id];
          ['name', 'cardColor', 'hp', 'spd', 'backSpd', 'dmgScale', 'tagline', 'spName', 'sp2Name', 'ultName', 'taunt', 'avatarImage', 'avatarIsSheet'].forEach(function (k) {
            if (ov[k] !== undefined && ov[k] !== '') ch[k] = ov[k];
          });
        }
      });
    }
  } catch (e) {}
  window.GAME.CHARS = list;
  window.GAME.CHAR_MAP = {};
  list.forEach(function (c) {
    window.GAME.CHAR_MAP[c.id] = c;
    window.GAME.preloadCharAssets(c);
  });
  return list;
};

window.GAME.loadCharacters();
