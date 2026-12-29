/* ============================================================================
 * characters.js — 22 VÕ SĨ MEME (19 BẢN GỐC + 3 MEME VIỆT NAM MỚI)
 *
 * - 12 võ sĩ có sẵn Sprite Sheet 6 tư thế vẽ tay độ nét cao (sp-*.webp).
 * - Bạn có thể tự thêm ảnh từ Pinterest vào ô avatarImage (hỗ trợ cả tách nền
 *   tự động ngay trong Xưởng Tùy Chỉnh!).
 * ============================================================================ */

window.GAME = window.GAME || {};

window.GAME.DEFAULT_CHARACTERS = [
  {
    id: 'xanh',
    name: 'Mặt Xanh',
    cardColor: '#ffd21f',
    spriteSheet: 'sp-xanh.webp',
    hp: 100, spd: 2.7, backSpd: 2.2, dmgScale: 1.0,
    q: null,
    spId: 'brick',     spName: 'Quăng gạch',
    ultId: 'wail',     ultName: 'Gào khóc ăn vạ',
    tagline: 'quăng gạch tầm xa, gào khóc ăn vạ',
    lore: 'Đời vả cho xanh mặt nhưng trong túi lúc nào cũng thủ sẵn cục gạch. Chọc nó điên lên là nó lăn ra gào khóc ăn vạ chấn động cả khu phố.',
    taunt: 'Trả dép đây rồi nói chuyện tiếp!',
    avatarImage: '',
    art: { shape: 'roundBlob', body: '#829c84', accent: '#627a64', ear: 'floppyDark', face: 'grumpyLip', limbs: '#748e76' }
  },
  {
    id: 'do',
    name: 'Anh Đơ',
    cardColor: '#8fb37e',
    spriteSheet: 'sp-do.webp',
    hp: 100, spd: 3.0, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    spId: 'heart',     spName: 'Bắn tim',
    ultId: 'village',  ultName: 'Cả làng ra đấm',
    tagline: 'bắn tim tầm xa, gọi cả làng ra đấm',
    lore: 'Ăn đấm tới tấp mà mặt vẫn tỉnh bơ như không có chuyện gì. Hay thả tim làm màu từ xa, tới lúc căng thì réo cả làng kéo sang ủi phẳng sân.',
    taunt: 'Bình tĩnh đi bạn ơi, mới gọi có nửa xóm thôi.',
    avatarImage: '',
    art: { shape: 'humanoid', body: '#f0c8a8', accent: '#2c4678', ear: 'none', face: 'blankSmile', limbs: '#e3b896' }
  },
  {
    id: 'meo',
    name: 'Mèo Chói',
    cardColor: '#e8a7c4',
    spriteSheet: 'sp-meo.webp',
    hp: 94, spd: 3.4, backSpd: 2.9, dmgScale: 1.0,
    q: { f: 2, rx: 0.94, dmg: 1.05 },
    spId: 'parry',     spName: 'Giơ mặt phản đòn',
    ultId: 'laser',    ultName: 'Tia sáng chân lý',
    tagline: 'giơ mặt phản đòn, bắn tia sáng chân lý',
    lore: 'Nhỏ con, chạy cực lẹ. Khỏi cần né cho mệt — cứ giơ mặt hứng đòn rồi vả ngược lại cực đau, đủ nộ thì bắn nguyên tia sáng chân lý xuyên màn hình.',
    taunt: 'Đấm mạnh nữa lên, chưa thấy ngứa luôn á.',
    avatarImage: '',
    art: { shape: 'cat', body: '#f4f2ec', accent: '#48484f', ear: 'catPoint', face: 'squintSmug', limbs: '#e8e5dc' }
  },
  {
    id: 'cam',
    name: 'Mèo Cam',
    cardColor: '#9cc3ea',
    spriteSheet: 'sp-cam.webp',
    hp: 100, spd: 3.1, backSpd: 2.6, dmgScale: 1.0,
    q: { f: 2, rx: 1.02, dmg: 1.08 },
    spId: 'duckHook',  spName: 'Lách người móc hàm',
    ultId: 'box7',     ultName: 'Bảy cú vào mỏ',
    tagline: 'lách né móc hàm, combo 7 cú vào mỏ',
    lore: 'Hoàng thượng hệ võ đài, mặt hầm hầm như sắp đòi nợ. Chuyên cúi người né đòn rồi móc thẳng vào cằm, dính cú đầu chuỗi 7 đấm là ngồi xem phim.',
    taunt: 'Mới dợt nhẹ 7 cái đã nằm rồi sao?',
    avatarImage: '',
    art: { shape: 'cat', body: '#e59246', accent: '#b35c1e', ear: 'catPoint', face: 'fierceCat', limbs: '#d98338', stripe: true }
  },
  {
    id: 'ca',
    name: 'Mèo Cá',
    cardColor: '#c9b6f2',
    spriteSheet: 'sp-ca.webp',
    hp: 100, spd: 2.8, backSpd: 2.3, dmgScale: 1.0,
    q: null,
    spId: 'longGrab',  spName: 'Tay dài lôi cổ',
    ultId: 'fishSpin', ultName: 'Quẩy cá tơi bời',
    tagline: 'tay dài lôi cổ, quẩy cá khổng lồ',
    lore: 'Mặt ngơ ngơ tưởng hiền khô, ai ngờ thò tay dài ngoằng lôi cổ đối thủ từ đầu bên kia sân. Sung sức lên còn ôm nguyên con cá khổng lồ quay như chong chóng.',
    taunt: 'Đứng xa cũng vô ích, tay tôi dài lắm!',
    avatarImage: '',
    art: { shape: 'chibiCat', body: '#fbfcff', accent: '#5aa6e8', ear: 'catRound', face: 'happyDerp', limbs: '#eef3ff', prop: 'miniFish' }
  },
  {
    id: 'ly',
    name: 'Hải Ly',
    cardColor: '#f4a7a0',
    spriteSheet: 'sp-ly.webp',
    hp: 105, spd: 2.9, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    spId: 'reflect',   spName: 'Thôi xin đấy',
    ultId: 'moneyRain',ultName: 'Đập tiền vào mặt',
    tagline: 'dội ngược đạn đối thủ, mưa cọc tiền',
    lore: 'Hệ "thôi xin đấy", ném gạch hay bắn tim tới cũng xua tay trả về nơi sản xuất hết. Không thích đấm đá tay chân, giàu thì gọi mưa cọc tiền cho nhàn.',
    taunt: 'Thôi xin đấy, cầm ít tiền về mua dầu gió đi.',
    avatarImage: '',
    art: { shape: 'beaver', body: '#f295a8', accent: '#ffd3dd', ear: 'roundSmall', face: 'unimpressed', limbs: '#e38095' }
  },
  {
    id: 'u',
    name: 'Mèo Ú',
    cardColor: '#f0c9a0',
    spriteSheet: 'sp-u.webp',
    hp: 104, spd: 2.4, backSpd: 2.0, dmgScale: 1.0,
    q: null,
    spId: 'taiyaki',   spName: 'Quăng bánh cá',
    ultId: 'roller',   ultName: 'Xe lu mèo ú',
    tagline: 'bánh cá nảy 2 nhịp, xe lu lăn 5 lượt',
    lore: 'Đi bộ hơi chậm nhưng sức nặng thì khỏi bàn. Ném bánh cá nảy tưng tưng khóa chân, đầy nộ thì cuộn tròn thành quả xe lu lăn qua lăn lại 5 lượt khắp sàn.',
    taunt: 'Tránh ra, tôi đang giảm cân bằng cách lăn!',
    avatarImage: '',
    art: { shape: 'chubbyCat', body: '#fff9ef', accent: '#b87443', ear: 'catRound', face: 'softChubby', limbs: '#f0dec6' }
  },
  {
    id: 'vang',
    name: 'Thỏ Vàng',
    cardColor: '#8fd0c4',
    spriteSheet: 'sp-vang.webp',
    hp: 106, spd: 3.3, backSpd: 2.8, dmgScale: 1.0,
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
    spriteSheet: 'sp-hong.webp',
    hp: 103, spd: 2.8, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    spId: 'pointLong', spName: 'Chỉ mặt đặt tên',
    ultId: 'aura',     ultName: 'Hào quang cực gắt',
    tagline: 'chỉ mặt tầm xa 250px, hào quang nổ AoE',
    lore: 'Mặt lạnh như tiền nhưng miệng thì khịa xuyên lục địa. Đòn chỉ mặt đặt tên với tới tận 250px, còn tuyệt chiêu bung 4 vòng hào quang nổ banh khu vực xung quanh.',
    taunt: 'Nhìn kỹ lại xem ai mới là vai chính ở đây.',
    avatarImage: '',
    art: { shape: 'rabbit', body: '#f7a5c8', accent: '#e072a4', ear: 'rabbitLong', face: 'deadpanSass', limbs: '#eb8fb7' }
  },
  {
    id: 'cho',
    name: 'Chó Chi',
    cardColor: '#e6b0e0',
    spriteSheet: 'sp-cho.webp',
    hp: 109, spd: 3.3, backSpd: 2.8, dmgScale: 1.0,
    q: null,
    spId: 'scooter',   spName: 'Tông xe trượt',
    ultId: 'feral',    ultName: 'Chó điên mất xích',
    tagline: 'tông xe trượt tốc độ, cắn xé liên hoàn',
    lore: 'Mắt lồi nhưng tốc độ chạy và máu trâu đều đáng gờm. Phóng xe trượt tông thẳng mặt rồi xả chuỗi cắn xé liên hoàn không cho đối thủ kịp thở.',
    taunt: 'Gâu gâu! Đứng lại coi ai chạy nhanh hơn!',
    avatarImage: '',
    art: { shape: 'dog', body: '#e8cfa9', accent: '#9c6c46', ear: 'dogWide', face: 'bugEyeDog', limbs: '#d9bc92' }
  },
  {
    id: 'tu',
    name: 'Mèo Ba Tư',
    cardColor: '#c9b08e',
    spriteSheet: 'sp-tu.webp',
    hp: 100, spd: 2.8, backSpd: 2.4, dmgScale: 1.0,
    q: { f: 1, rx: 1.03, dmg: 1.03 },
    spId: 'boxTrap',   spName: 'Quăng thùng',
    ultId: 'qRain',    ultName: 'Ủa gì vậy trời',
    tagline: 'quăng thùng úp đầu choáng, mưa dấu hỏi',
    lore: 'Lông xù trắng muốt nhưng chuyên úp thùng carton thẳng lên đầu đối thủ gây choáng cực lâu. Xả nộ gọi 7 dấu chấm hỏi khổng lồ rơi thẳng xuống đầu đối thủ.',
    taunt: 'Ủa gì vậy trời? Mới chạm nhẹ đã gục rồi?',
    avatarImage: '',
    art: { shape: 'fluffyCat', body: '#f7f5f0', accent: '#d8cfc0', ear: 'catRound', face: 'confusedFluff', limbs: '#ece6da' }
  },
  {
    id: 'cheems',
    name: 'Chó Vàng Bonk',
    cardColor: '#ffe066',
    spriteSheet: 'sp-cheems.webp',
    isNew: true,
    hp: 108, spd: 3.0, backSpd: 2.5, dmgScale: 1.05,
    q: { f: 1, rx: 1.08, dmg: 1.06 },
    spId: 'bonk',      spName: 'Gõ Bonk Gậy Gỗ',
    ultId: 'hornyJail',ultName: 'Đập Vào Trại Giam',
    tagline: '[MỚI] gõ gậy BONK gây choáng, nhốt lồng sắt',
    lore: 'Meme Việt Nam huyền thoại: tay cầm gậy bóng chày sẵn sàng gõ "BONK!" làm đối thủ lún đầu choáng váng. Đầy nộ là gọi song sắt nhốt lại gõ 6 phát liên thanh!',
    taunt: 'BONK! Vào trại giam ngồi sám hối đi cưng!',
    avatarImage: '',
    art: { shape: 'dog', body: '#f2c15a', accent: '#b88228', ear: 'dogWide', face: 'bugEyeDog', limbs: '#e0ab43' }
  },
  {
    id: 'gau',
    name: 'Gấu Trúc',
    cardColor: '#efe9dc',
    hp: 112, spd: 2.9, backSpd: 2.5, dmgScale: 1.0,
    q: { f: 2, rx: 1.06, dmg: 1.08 },
    spId: 'heavySlap', spName: 'Bạt tai',
    ultId: 'slapRush', ultName: 'Vả cho tỉnh ngủ',
    tagline: 'bạt tai cực nặng, liên hoàn vả tỉnh ngủ',
    lore: 'Gương mặt biểu cảm huyền thoại, máu dày nhất hội (112 HP). Bước vào tung một phát bạt tai nổ đom đóm, đủ nộ thì liên hoàn vả hai bên má cho tỉnh ngủ.',
    taunt: 'Đánh thế này chán chả buồn khịa.',
    avatarImage: '',
    art: { shape: 'panda', body: '#ffffff', accent: '#1c1c21', ear: 'roundDark', face: 'memePanda', limbs: '#1c1c21' }
  },
  {
    id: 'vit',
    name: 'Vịt Mài Dao',
    cardColor: '#a9bfe0',
    hp: 105, spd: 3.0, backSpd: 2.5, dmgScale: 1.0,
    q: { f: 1, rx: 1.05, dmg: 1.06 },
    spId: 'slashWave', spName: 'Chém gió',
    ultId: 'knifeRush',ultName: 'Mài xong rồi đó',
    tagline: 'chém kiếm khí tầm xa, mài dao lao chém',
    lore: 'Bình thường trông tròn trịa dễ thương nhưng tay luôn cầm con dao sáng loáng. Vung kiếm khí chém gió siêu nhanh, xả nộ thì đứng mài dao bất tử rồi lao vào chém liên hoàn.',
    taunt: 'Quạc quạc! Dao mới mài bén lắm đó nha.',
    avatarImage: '',
    art: { shape: 'duck', body: '#ffffff', accent: '#ffb224', ear: 'none', face: 'menacingDuck', limbs: '#ffb224', prop: 'knife' }
  },
  {
    id: 'rach',
    name: 'Chó Rách',
    cardColor: '#d8c39a',
    hp: 104, spd: 2.9, backSpd: 2.4, dmgScale: 1.0,
    q: null,
    passive: 'under30Boost',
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
    hp: 100, spd: 3.2, backSpd: 2.7, dmgScale: 1.0,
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
    hp: 102, spd: 2.9, backSpd: 2.4, dmgScale: 1.0,
    q: { f: 2, rx: 1.05, dmg: 1.08 },
    spId: 'rapid5',    spName: 'Đấm không kịp nhìn',
    ultId: 'scream',   ultName: 'Thét vỡ loa',
    tagline: '5 đấm liên thanh, sóng âm thét vỡ loa',
    lore: 'Trầm tư ngoài mặt nhưng đánh cận chiến siêu bạo. Có đoạn mở chiêu bất tử trước khi xả 5 cú đấm tốc độ bàn thờ, đầy nộ thì há mồm thét sóng âm dài 290px.',
    taunt: 'Feels Good Man. Đấm phát nào thấm phát đó.',
    avatarImage: '',
    art: { shape: 'frog', body: '#69a84f', accent: '#c95e54', ear: 'none', face: 'frogSadSmug', limbs: '#568c3f' }
  },
  {
    id: 'chill',
    name: 'Chill Guy',
    cardColor: '#9fbcae',
    hp: 106, spd: 2.7, backSpd: 2.3, dmgScale: 1.0,
    q: { f: 1, rx: 1.04, dmg: 1.06 },
    spId: 'shrugWalk', spName: 'Kệ',
    ultId: 'lofiSwap', ultName: 'Chill quá mức',
    tagline: 'đi xuyên né đòn, trường lofi đổi bên đá',
    lore: 'Đút tay túi quần kệ sự đời. Chiêu "Kệ" thản nhiên bước xuyên qua đối thủ húc vai bất tử, xả nộ mở vòng lofi làm choáng rồi nhảy đổi hai bên đá cực mượt.',
    taunt: 'Thắng thua không quan trọng, quan trọng là mình chill.',
    avatarImage: '',
    art: { shape: 'chillDog', body: '#a97e57', accent: '#6b7585', ear: 'dogFlop', face: 'chillSmile', limbs: '#36588c' }
  },
  {
    id: 'ham',
    name: 'Hamster Hai Ngón',
    cardColor: '#b9d3f0',
    hp: 98, spd: 3.2, backSpd: 2.7, dmgScale: 1.0,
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
    hp: 107, spd: 2.8, backSpd: 2.4, dmgScale: 1.0,
    q: { f: 1, rx: 1.05, dmg: 1.08 },
    spId: 'hairFlip',  spName: 'Hất tóc',
    ultId: 'storm',    ultName: 'Suy',
    tagline: 'hất tóc xóa đạn, mây đen giáng sét',
    lore: 'Đứng dựa tường nhìn xa xăm đầy tâm trạng. Một cú hất tóc xóa sạch mọi đường đạn thường lao tới, xả nộ gọi nguyên đám mây suy bám theo đầu đối thủ rồi giáng sét.',
    taunt: 'Thắng cũng buồn, mà thua thì không phải tao.',
    avatarImage: '',
    art: { shape: 'horse', body: '#63493a', accent: '#2b1e17', ear: 'horseEar', face: 'broodingHorse', limbs: '#4e372a' }
  },
  {
    id: 'capy',
    name: 'Capybara Thờ Ơ',
    cardColor: '#b7e4c7',
    isNew: true,
    hp: 114, spd: 2.6, backSpd: 2.2, dmgScale: 1.0,
    q: null,
    spId: 'tangerine', spName: 'Ném Quýt Hồi Máu',
    ultId: 'onsenWave',ultName: 'Suối Nước Nóng',
    tagline: '[MỚI] ném quýt nảy + hồi 5 HP, sóng nước nóng',
    lore: 'Bộ trưởng Bộ Ngoại giao với trái quýt cân bằng trên đầu. Ném quýt nổ nước cam vừa gây sát thương vừa tự hồi 5 máu; đầy nộ thì gọi hẳn bồn suối nước nóng cuốn trôi cả sàn!',
    taunt: 'Ồn ào quá, ngâm nước nóng chút cho đỡ căng đi bạn.',
    avatarImage: '',
    art: { shape: 'capybara', body: '#a87c52', accent: '#ff8c24', ear: 'roundSmall', face: 'unimpressed', limbs: '#8a603b' }
  },
  {
    id: 'gacon',
    name: 'Gà Trống Gáy Sớm',
    cardColor: '#ffad87',
    isNew: true,
    hp: 102, spd: 3.4, backSpd: 2.8, dmgScale: 1.05,
    q: { f: 2, rx: 1.04, dmg: 1.06 },
    spId: 'peckDash',  spName: 'Mổ Tốc Độ Bàn Thờ',
    ultId: 'crowBoom', ultName: 'Ò Ó O Sấm Sét',
    tagline: '[MỚI] lao mổ 4 phát tốc độ, gáy Ò Ó O rung sân',
    lore: 'Thánh gáy 4 giờ sáng đeo kính râm băng đô đỏ cực ngầu. Phóng tới mổ liên thanh 4 phát tung lông gà, đầy nộ thì cất tiếng gáy Ò Ó O sấm sét thổi bay đối thủ!',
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
          ['name', 'cardColor', 'hp', 'spd', 'backSpd', 'dmgScale', 'tagline', 'spName', 'ultName', 'taunt', 'avatarImage', 'avatarIsSheet'].forEach(function (k) {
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
    window.GAME.preloadCharAssets(c);
  });
  return list;
};

window.GAME.loadCharacters();
