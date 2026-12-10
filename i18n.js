/* =========================================================================
   i18n · Seaside Village (Canopy / Valley / Coast)
   多语言层：英文（默认）· 简体中文 · 日本語 · Español
   - 顶部语言胶囊切换，选择记忆在 localStorage，也支持 ?lang=en|zh|ja|es
   - 静态界面通过「中文原文 → 词条」反查替换，脚本里动态写入的文字由
     MutationObserver 兜住，所以不用改动原游戏逻辑
   - 提供 window.I18N.t(key) 给体感面板使用
   ========================================================================= */
(function () {
  'use strict';

  var LANGS = [
    { code: 'en', label: 'EN', name: 'English' },
    { code: 'zh', label: '中文', name: '中文' },
    { code: 'ja', label: '日本語', name: '日本語' },
    { code: 'es', label: 'ES', name: 'Español' }
  ];

  var DICT = {
    en: {
      'app.title': 'Balloon Over the Valley · Rice Terraces & Coast',
      'hud.hint': 'Drag to orbit · Scroll to zoom · Auto-tour after 14s idle · Press H to hide the UI',
      'hud.burn': 'Ignite & Climb',
      'hud.balloon': 'Balloon',
      'hud.village': 'Valley Village',
      'hud.rice': 'Rice Terraces',
      'hud.pass': 'Mountain Road',
      'hud.coast': 'Cliff Beach',
      'hud.cruiseSlow': 'Slow Tour',
      'hud.cruiseFast': '32s Flyover',

      'overlay.title': '🌳 Canopy Metropolis',
      'overlay.sub': 'Moebius line shading × Ghibli light and miniature detail (Click objects to inspect)',
      'controls.line1': '<span class="key">Drag</span> orbit · <span class="key">Click</span> a story',
      'controls.line2': '<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> walk · <span class="key">Q</span><span class="key">E</span> up / down · <span class="key">Shift</span> sprint',
      'sec.cam': 'Camera & Walk',
      'sec.light': 'Lighting & Time',
      'sec.fx': 'Weather, Sound & Photo',
      'cam.overview': 'Wide Overview',
      'cam.cafe': 'Canopy Café',
      'cam.street': 'Ground Market Street',
      'cam.walkPlain': '🚶 Walk on Ground',
      'cam.walkOff': '🚶 Walk on Ground',
      'cam.walkOn': '🚶 Exit Walk',
      'time.day': '☀️ Clear Noon',
      'time.sunset': '🌇 Amber Dusk',
      'time.night': '🌙 Starry Night',
      'fx.weatherOff': '🌦️ Sunshower & Rainbow',
      'fx.weatherOn': '☀️ Back to Clear Sky',
      'fx.audioOff': '🎵 Forest Ambience',
      'fx.audioStatic': '🎵 Forest Ambience',
      'fx.audioOn': '🔇 Mute Sound',
      'fx.photo': '📷 Cinematic Postcard',
      'hover.tip': 'Click to inspect',
      'order.btn': '🥐 Order the Canopy Morning Croissant Set',
      'order.served': '✅ Ding! A steaming Giant-Tree Honey Latte and a warm, flaky butter croissant arrive at your table.',
      'exit.photo': '↩ Exit Postcard Mode',
      'cinema.top': 'CANOPY MORNING CAFÉ · GIANT TREE METROPOLIS',
      'cinema.bottom': '“Fresh croissants and sunlight, in the morning breeze a hundred metres up the canopy.”',

      'obj.greenhouse.title': '🌿 Cloud Greenhouse',
      'obj.greenhouse.text': 'Home to star-dew grass, which blooms and glows in the breeze a hundred metres up and casts warm amber light after sunset.',
      'obj.telescope.title': '🔭 Brass Telescope',
      'obj.telescope.text': 'On clear days you can spot the airship liners crossing the sea of clouds; at night this is the best seat for the Orionid meteor shower.',
      'obj.cafe.title': '☕ Canopy Morning Café & Bakery',
      'obj.cafe.text': 'The owner lights the oak oven at five every morning and brews arabica with dew gathered from the canopy. The butter croissants are still steaming!',
      'obj.menu.title': '📋 Today’s Specials',
      'obj.menu.text': '☕ Giant-Tree Honey Sea Salt Latte\n🥐 Warm Norman Butter Croissants\n🍞 Forest Berry Brioche Toast\n🍳 Sunny-Side Bacon Tartine',
      'obj.table.title': '🌅 Golden Overlook Table',
      'obj.table.text': 'The best seat on the whole canopy platform: look down and the spiral tree houses and the forest stream stack away beneath you.',
      'obj.tram.title': '🚡 Canopy Aerial Tram',
      'obj.tram.text': 'An automated cable tram linking the main treetop terrace with the eastern botanical tower — one departure every 15 minutes.',
      'obj.wheel.title': '⚙️ Stream Waterwheel',
      'obj.wheel.text': 'A giant oak wheel driven by snowmelt from the mountains, milling organic flour for the whole ground-level market street.',
      'obj.artist.title': '🎨 Sketchbook Artist',
      'obj.artist.text': '“I bring my watercolour book to the canopy café every morning — I can never paint enough of the light through the leaves.”',
      'obj.courier.title': '✉️ Sky Courier',
      'obj.courier.text': '“Just dropped the morning mail at the tram station — time for an iced americano before I fly out to the west tree tower!”',
      'obj.airship.title': '🚢 Cloud-Cruiser Airship',
      'obj.airship.text': 'Cruises over the tree city every noon, carrying coastal spices and postcards to the residents up in the canopy.',

      'donate.btn': 'Buy me a milk tea',
      'donate.title': 'Buy the developer a milk tea',
      'donate.lead': 'Enjoying this little world? A cup of milk tea keeps it going — thank you!',
      'donate.alipay': 'Alipay',
      'donate.wechat': 'WeChat Pay',
      'donate.note': 'Totally optional — the scene stays free to roam either way.',
      'donate.close': 'Close',
      'panel.expand': 'Click to expand',
      'panel.collapse': 'Click to collapse',
      'ges.title': '👋 Gesture Roam',
      'ges.on': 'Gesture On',
      'ges.off': 'Enable Gesture',
      'ges.move': 'Movement',
      'ges.walk': 'Walk',
      'ges.fly': 'Fly',
      'ges.posture': 'Gesture',
      'ges.auto': 'Auto',
      'ges.single': 'One hand',
      'ges.dual': 'Two hands',
      'ges.sens': 'Turn sensitivity',
      'ges.speed': 'Move speed',
      'ges.step': 'Walk by leaning / marching in place',
      'ges.showcam': 'Show camera preview',
      'ges.cal': 'Calibrate',
      'ges.land': 'Land',
      'ges.back': 'Reset view',
      'ges.tip': 'One hand up = your hand is the mouse (hand still, view still). Two hands = left walks, right looks. Spread / pinch both hands to zoom.',
      'ges.camOn': 'Camera on',
      'ges.camOff': 'Camera off',
      'ges.poseReady': 'gesture ready',
      'ges.poseLoading': 'loading gesture model…',
      'ges.poseError': 'gesture unavailable',
      'ges.poseIdle': 'gesture not started',
      'ges.curDual': 'Two hands: left walks / right looks',
      'ges.curSingle': 'One hand: hand as mouse',
      'ges.curNone': 'no hand detected',
      'ges.takeover': 'Gesture is driving the camera now. Switch it off to get the original controls back.',
      'ges.ready': 'Gesture ready: raise a hand to look around, both hands to walk',
      'ges.loadFail': 'Gesture model failed to load: ',
      'ges.camFail': 'Camera unavailable: ',
      'ges.off2': 'Gesture off — mouse, keyboard and presets are back',
      'ges.landed': 'Landed',
      'ges.landWalk': 'Walk: hugging the ground, following the terrain',
      'ges.flyMode': 'Fly: free altitude, look up while moving forward to climb',
      'ges.calOk': 'Current hand position is now neutral',
      'ges.calFail': 'No hand detected — raise a hand, then calibrate',
      'ges.backOk': 'Back to the view from before gesture mode',
      'ges.needCam': 'Turn gesture on and put your hand in frame first',
      'ges.errNoApi': 'This browser has no camera API',
      'ges.errInsecure': 'The camera needs HTTPS or localhost. Launch with start-village-gesture.bat.',
      'ges.errCamOk': 'Camera ready',
      'ges.errCamFail': 'Camera failed to start',
      'ges.errCamDenied': 'Camera blocked: ',
      'ges.errUnknown': 'unknown reason',
      'ges.errTimeout': ' timed out',
      'ges.errScript': 'Gesture script failed to load (network restricted or CDN unreachable)',
      'ges.model': 'gesture model',
      'ges.loadWord': 'loading'
    },

    zh: {
      'app.title': '晴空热气球 · 山村稻浪与海岸',
      'hud.hint': '拖拽旋转 · 滚轮缩放 · 松手 14 秒自动巡游 · 按 H 隐藏界面',
      'hud.burn': '点火爬升',
      'hud.balloon': '热气球',
      'hud.village': '山谷村落全景',
      'hud.rice': '稻田山村',
      'hud.pass': '穿山公路',
      'hud.coast': '悬崖海滩',
      'hud.cruiseSlow': '慢拍航线',
      'hud.cruiseFast': '32秒快览',

      'overlay.title': '🌳 巨树之冠 · Canopy Metropolis',
      'overlay.sub': 'Moebius 排线着色 × 宫崎骏光影与微缩细节 (Click objects to inspect)',
      'controls.line1': '<span class="key">鼠标拖拽</span> 旋转 · <span class="key">点击物体</span> 触发故事',
      'controls.line2': '<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> 漫步 · <span class="key">Q</span><span class="key">E</span> 升降 · <span class="key">Shift</span> 加速',
      'sec.cam': '镜头与步行 · Camera & Walk',
      'sec.light': '光影时间 · Lighting & Time',
      'sec.fx': '天气、音效与拍照 · Weather & FX',
      'cam.overview': '超广角俯瞰',
      'cam.cafe': '树冠早餐店',
      'cam.street': '底层生活小街',
      'cam.walkPlain': '🚶 贴地步行',
      'cam.walkOff': '🚶 贴地步行 · Walk',
      'cam.walkOn': '🚶 退出步行 · Exit Walk',
      'time.day': '☀️ 晴朗正午',
      'time.sunset': '🌇 琥珀黄昏',
      'time.night': '🌙 星夜灯火',
      'fx.weatherOff': '🌦️ 太阳雨与彩虹',
      'fx.weatherOn': '☀️ 切换回晴空 · Clear Sky',
      'fx.audioOff': '🎵 森林声景 · Sound',
      'fx.audioStatic': '🎵 森林声景',
      'fx.audioOn': '🔇 关闭声景 · Mute',
      'fx.photo': '📷 电影明信片',
      'hover.tip': '点击查看细节 · Click to inspect',
      'order.btn': '🥐 点一份「树冠晨光可颂早餐组」 · Order Breakfast Set',
      'order.served': '✅ 叮咚！老板为你端上了一杯冒着热气的巨树蜂蜜拿铁和刚出炉的酥脆黄油可颂！\nOrder served: A steaming Giant-Tree Honey Latte & warm butter croissant are ready at your parasol table.',
      'exit.photo': '↩ 退出明信片模式 · Exit',
      'cinema.top': 'CANOPY MORNING CAFÉ · GIANT TREE METROPOLIS',
      'cinema.bottom': '「在百米树冠的晨风里，享用刚出炉的可颂与阳光。」',

      'obj.greenhouse.title': '🌿 树冠云端植物温室 · Cloud Greenhouse',
      'obj.greenhouse.text': '培育着能在百米高空微风中开花发光的“星露草”，日落后散发出温暖琥珀微光。',
      'obj.telescope.title': '🔭 黄铜观测望远镜 · Brass Telescope',
      'obj.telescope.text': '晴天可眺望远方穿过云海的邮轮飞艇，夜晚则是观测猎户座流星雨的绝佳位置。',
      'obj.cafe.title': '☕ 树冠晨光咖啡与手工早餐屋 · Morning Café',
      'obj.cafe.text': '老板每天清晨 5 点点亮橡木烤炉，用树冠收集的晨露冲泡阿拉比卡咖啡。刚出炉的黄油可颂还冒着热气！',
      'obj.menu.title': '📋 今日黑板特选菜单 · Today’s Specials',
      'obj.menu.text': '☕ 巨树蜂蜜海盐拿铁 (Honey Sea Salt Latte)\n🥐 现烤诺曼底黄油可颂 (Warm Butter Croissants)\n🍞 森林野莓酱厚切吐司 (Berry Brioche Toast)\n🍳 太阳蛋培根热三明治 (Sunny-Side Tartine)',
      'obj.table.title': '🌅 黄金观景遮阳伞座 · Golden Overlook Table',
      'obj.table.text': '这里是整座树冠平台视野最好的座位，向下望去可以看到层层叠叠的螺旋树屋与森林溪流。',
      'obj.tram.title': '🚡 跨树森林空中缆车 · Canopy Aerial Tram',
      'obj.tram.text': '连接主巨树早餐平台与东侧植物塔楼的自动滑索缆车，每 15 分钟一班。',
      'obj.wheel.title': '⚙️ 森林溪流老水车 · Stream Waterwheel',
      'obj.wheel.text': '利用雪山融水驱动的巨型橡木水车，为整条底层市集街区研磨有机面粉。',
      'obj.artist.title': '🎨 写生画家少女 · Sketchbook Artist',
      'obj.artist.text': '“我每天早上都会带水彩本来树冠咖啡店，阳光穿过树叶的光斑怎么画都画不够。”',
      'obj.courier.title': '✉️ 空中邮差先生 · Sky Courier',
      'obj.courier.text': '“刚刚把晨间邮袋送到缆车站，准备喝一杯冰美式再飞去西边的巨树塔楼！”',
      'obj.airship.title': '🚢 宫崎骏号云端邮轮飞艇 · Cloud-Cruiser Airship',
      'obj.airship.text': '每天正午巡航经过巨树城市上空，为高空居民运送海岸香料与明信片。',

      'donate.btn': '请喝奶茶',
      'donate.title': '请开发者喝杯奶茶',
      'donate.lead': '觉得这个作品还挺好玩？请我喝杯奶茶吧，谢谢你的支持！',
      'donate.alipay': '支付宝',
      'donate.wechat': '微信支付',
      'donate.note': '纯属自愿，不打赏也照样能一直玩～',
      'donate.close': '关闭',
      'panel.expand': '点击展开',
      'panel.collapse': '点击收起',
      'ges.title': '👋 体感漫游',
      'ges.on': '体感已开',
      'ges.off': '开启体感',
      'ges.move': '移动方式',
      'ges.walk': '步行',
      'ges.fly': '飞行',
      'ges.posture': '手势姿势',
      'ges.auto': '自动',
      'ges.single': '单手',
      'ges.dual': '双手',
      'ges.sens': '转头灵敏度',
      'ges.speed': '移动速度',
      'ges.step': '手放下也能走（身体倾斜 / 原地踏步）',
      'ges.showcam': '显示摄像头预览',
      'ges.cal': '校准手位',
      'ges.land': '落地',
      'ges.back': '回原视角',
      'ges.tip': '单手举手＝手当鼠标转头（手停在中性位不转）；双手＝左手走路＋右手转头；双手拉开/合拢＝视野缩放。',
      'ges.camOn': '摄像头已开',
      'ges.camOff': '摄像头未开',
      'ges.poseReady': '体感就绪',
      'ges.poseLoading': '体感模型加载中…',
      'ges.poseError': '体感不可用',
      'ges.poseIdle': '体感待启动',
      'ges.curDual': '双手：左手走路 / 右手转头',
      'ges.curSingle': '单手：手当鼠标转头',
      'ges.curNone': '未检测到手',
      'ges.takeover': '体感已接管镜头，关掉开关即可恢复原版操作',
      'ges.ready': '体感就绪：举手转头，双手走路 / 转头',
      'ges.loadFail': '体感模型加载失败：',
      'ges.camFail': '摄像头不可用：',
      'ges.off2': '已关闭体感，恢复原版鼠标 / 键盘 / 预设机位',
      'ges.landed': '已落到地面',
      'ges.landWalk': '步行：贴着地面走，自动跟随地形高度',
      'ges.flyMode': '飞行：自由高度漫游，抬头前进会爬升',
      'ges.calOk': '已把当前手位设为中性点',
      'ges.calFail': '没检测到手，请举起手再校准',
      'ges.backOk': '已回到开启体感前的视角',
      'ges.needCam': '先开启体感并把手放进画面里',
      'ges.errNoApi': '浏览器不支持摄像头 API',
      'ges.errInsecure': '当前不是 HTTPS / localhost，浏览器会拦截摄像头。请用 start-village-gesture.bat 启动。',
      'ges.errCamOk': '摄像头已启用',
      'ges.errCamFail': '摄像头启动失败',
      'ges.errCamDenied': '摄像头被拒绝：',
      'ges.errUnknown': '未知原因',
      'ges.errTimeout': '超时',
      'ges.errScript': '体感脚本加载失败（网络受限或 CDN 不可达）',
      'ges.model': '体感模型',
      'ges.loadWord': '加载'
    },

    ja: {
      'app.title': '晴空の気球 · 山里の稲波と海辺',
      'hud.hint': 'ドラッグで回転 · スクロールでズーム · 14 秒操作なしで自動遊覧 · H キーで UI 非表示',
      'hud.burn': '点火して上昇',
      'hud.balloon': '気球',
      'hud.village': '谷の村 全景',
      'hud.rice': '棚田の村',
      'hud.pass': '山越え道路',
      'hud.coast': '断崖の浜',
      'hud.cruiseSlow': 'ゆったり遊覧',
      'hud.cruiseFast': '32 秒ツアー',

      'overlay.title': '🌳 巨樹の樹冠 · Canopy Metropolis',
      'overlay.sub': 'メビウスの線画シェーディング × ジブリの光とミニチュアの細部（クリックで詳細）',
      'controls.line1': '<span class="key">ドラッグ</span> 回転 · <span class="key">クリック</span> で物語',
      'controls.line2': '<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> 歩く · <span class="key">Q</span><span class="key">E</span> 上下 · <span class="key">Shift</span> 加速',
      'sec.cam': 'カメラと歩行',
      'sec.light': '光と時間',
      'sec.fx': '天気・音響・写真',
      'cam.overview': '広角見下ろし',
      'cam.cafe': '樹冠の朝食店',
      'cam.street': '下層の暮らし通り',
      'cam.walkPlain': '🚶 歩行モード',
      'cam.walkOff': '🚶 歩行モード',
      'cam.walkOn': '🚶 歩行を終了',
      'time.day': '☀️ 正午',
      'time.sunset': '🌇 夕暮れ',
      'time.night': '🌙 星の夜',
      'fx.weatherOff': '🌦️ 通り雨と虹',
      'fx.weatherOn': '☀️ 晴天に戻す',
      'fx.audioOff': '🎵 森の環境音',
      'fx.audioStatic': '🎵 森の環境音',
      'fx.audioOn': '🔇 消音',
      'fx.photo': '📷 映画ポストカード',
      'hover.tip': 'クリックで詳細',
      'order.btn': '🥐 「樹冠の朝焼けクロワッサン」を注文',
      'order.served': '✅ ピンポン！湯気の立つ巨樹はちみつラテと焼きたてのバタークロワッサンが運ばれてきた。',
      'exit.photo': '↩ ポストカードを終了',
      'cinema.top': 'CANOPY MORNING CAFÉ · GIANT TREE METROPOLIS',
      'cinema.bottom': '「百米の樹冠の朝風の中で、焼きたてのクロワッサンと陽だまりを。」',

      'obj.greenhouse.title': '🌿 樹冠の雲上温室',
      'obj.greenhouse.text': '百米上空のそよ風の中で花ひらき光る「星露草」を育てている。日没後は琥珀色の柔らかな光を放つ。',
      'obj.telescope.title': '🔭 真鍮の望遠鏡',
      'obj.telescope.text': '晴れた日は雲海を渡る飛行船を、夜はオリオン座流星群を眺める最高の席。',
      'obj.cafe.title': '☕ 樹冠の朝焼けカフェと手作りパン屋',
      'obj.cafe.text': '店主は毎朝 5 時にオーク窯に火を入れ、樹冠で集めた朝露でアラビカを淹れる。焼きたてのバタークロワッサンはまだ湯気が立っている。',
      'obj.menu.title': '📋 本日のおすすめ',
      'obj.menu.text': '☕ 巨樹はちみつ塩ラテ\n🥐 焼きたてノルマンディーバタークロワッサン\n🍞 森のベリー厚切りブリオッシュ\n🍳 目玉焼きベーコンタルティーヌ',
      'obj.table.title': '🌅 黄金の見晴らしテーブル',
      'obj.table.text': '樹冠デッキで一番の眺め。見下ろせば螺旋のツリーハウスと森の小川が幾重にも重なって見える。',
      'obj.tram.title': '🚡 樹を渡る空中ロープウェイ',
      'obj.tram.text': 'メインの樹上テラスと東の植物塔を結ぶ自動ロープウェイ。15 分おきに運航。',
      'obj.wheel.title': '⚙️ 森の小川の水車',
      'obj.wheel.text': '雪山の雪解け水で回る巨大なオークの水車。下層の市場通り全体のオーガニック小麦を挽いている。',
      'obj.artist.title': '🎨 スケッチの少女',
      'obj.artist.text': '「毎朝スケッチブックを持って樹冠のカフェへ来るの。木漏れ日の光はいくら描いても足りない。」',
      'obj.courier.title': '✉️ 空飛ぶ郵便屋さん',
      'obj.courier.text': '「朝の郵便袋をロープウェイ駅に届けたところ。アイスアメリカンを飲んでから西の巨樹塔へ飛ぶよ！」',
      'obj.airship.title': '🚢 雲海クルーズ飛行船',
      'obj.airship.text': '毎日正午に巨樹の街の上を巡航し、海辺のスパイスとポストカードを高空の住民へ届ける。',

      'donate.btn': 'ミルクティーをごちそう',
      'donate.title': '開発者にミルクティーを',
      'donate.lead': 'この世界、気に入ってもらえましたか？ミルクティー一杯が制作の支えになります。',
      'donate.alipay': 'Alipay',
      'donate.wechat': 'WeChat Pay',
      'donate.note': 'まったく任意です。支援がなくてもずっと遊べます。',
      'donate.close': '閉じる',
      'panel.expand': 'クリックで開く',
      'panel.collapse': 'クリックで閉じる',
      'ges.title': '👋 ジェスチャー散策',
      'ges.on': 'ジェスチャー ON',
      'ges.off': 'ジェスチャー開始',
      'ges.move': '移動方法',
      'ges.walk': '歩行',
      'ges.fly': '飛行',
      'ges.posture': 'ジェスチャー',
      'ges.auto': '自動',
      'ges.single': '片手',
      'ges.dual': '両手',
      'ges.sens': '視点の感度',
      'ges.speed': '移動速度',
      'ges.step': '手を下げても歩ける（傾き・足踏み）',
      'ges.showcam': 'カメラプレビュー',
      'ges.cal': '位置を調整',
      'ges.land': '着地',
      'ges.back': '元の視点',
      'ges.tip': '片手を上げると手がマウス（手を止めれば視点も止まる）。両手なら左で歩く・右で見る。両手を広げる／縮めるとズーム。',
      'ges.camOn': 'カメラ ON',
      'ges.camOff': 'カメラ OFF',
      'ges.poseReady': 'ジェスチャー準備完了',
      'ges.poseLoading': 'モデル読み込み中…',
      'ges.poseError': 'ジェスチャー利用不可',
      'ges.poseIdle': '未起動',
      'ges.curDual': '両手：左で歩く／右で見る',
      'ges.curSingle': '片手：手をマウスに',
      'ges.curNone': '手が見つかりません',
      'ges.takeover': 'ジェスチャーがカメラを操作中。オフにすると元の操作に戻ります。',
      'ges.ready': '準備完了：手を上げて見回す、両手で歩く',
      'ges.loadFail': 'ジェスチャーモデルの読み込みに失敗：',
      'ges.camFail': 'カメラを利用できません：',
      'ges.off2': 'ジェスチャーを停止。マウス・キーボード・プリセットが戻ります',
      'ges.landed': '着地しました',
      'ges.landWalk': '歩行：地面に沿って地形の高さに追従',
      'ges.flyMode': '飛行：自由な高さで散策、上を向いて進むと上昇',
      'ges.calOk': '今の手の位置を中性点にしました',
      'ges.calFail': '手が見つかりません。手を上げてから調整してください',
      'ges.backOk': 'ジェスチャー開始前の視点に戻りました',
      'ges.needCam': '先にジェスチャーをオンにして手を画面に入れてください',
      'ges.errNoApi': 'このブラウザはカメラ API に対応していません',
      'ges.errInsecure': 'HTTPS か localhost でないとカメラがブロックされます。start-village-gesture.bat で起動してください。',
      'ges.errCamOk': 'カメラ有効',
      'ges.errCamFail': 'カメラの起動に失敗',
      'ges.errCamDenied': 'カメラが拒否されました：',
      'ges.errUnknown': '不明な理由',
      'ges.errTimeout': ' タイムアウト',
      'ges.errScript': 'ジェスチャースクリプトの読み込みに失敗（ネットワーク制限または CDN 到達不可）',
      'ges.model': 'ジェスチャーモデル',
      'ges.loadWord': '読み込み'
    },

    es: {
      'app.title': 'Globo en el Cielo · Arrozales y Costa',
      'hud.hint': 'Arrastra para girar · Rueda para zoom · Recorrido automático tras 14 s · Pulsa H para ocultar la interfaz',
      'hud.burn': 'Encender y subir',
      'hud.balloon': 'Globo',
      'hud.village': 'Aldea del valle',
      'hud.rice': 'Arrozales',
      'hud.pass': 'Carretera de montaña',
      'hud.coast': 'Playa del acantilado',
      'hud.cruiseSlow': 'Recorrido lento',
      'hud.cruiseFast': 'Vuelo de 32 s',

      'overlay.title': '🌳 Metrópolis del Dosel',
      'overlay.sub': 'Tramado estilo Moebius × luz y miniatura de Ghibli (haz clic en los objetos)',
      'controls.line1': '<span class="key">Arrastrar</span> girar · <span class="key">Clic</span> una historia',
      'controls.line2': '<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> caminar · <span class="key">Q</span><span class="key">E</span> subir / bajar · <span class="key">Shift</span> correr',
      'sec.cam': 'Cámara y caminata',
      'sec.light': 'Luz y hora',
      'sec.fx': 'Clima, sonido y foto',
      'cam.overview': 'Vista panorámica',
      'cam.cafe': 'Café del dosel',
      'cam.street': 'Calle del mercado',
      'cam.walkPlain': '🚶 Caminar por el suelo',
      'cam.walkOff': '🚶 Caminar por el suelo',
      'cam.walkOn': '🚶 Salir de caminata',
      'time.day': '☀️ Mediodía claro',
      'time.sunset': '🌇 Atardecer ámbar',
      'time.night': '🌙 Noche estrellada',
      'fx.weatherOff': '🌦️ Lluvia con sol y arcoíris',
      'fx.weatherOn': '☀️ Volver al cielo claro',
      'fx.audioOff': '🎵 Sonido del bosque',
      'fx.audioStatic': '🎵 Sonido del bosque',
      'fx.audioOn': '🔇 Silenciar',
      'fx.photo': '📷 Postal cinematográfica',
      'hover.tip': 'Haz clic para ver',
      'order.btn': '🥐 Pedir el set de croissant del dosel',
      'order.served': '✅ ¡Ding! Llegan a tu mesa un latte humeante de miel del árbol gigante y un croissant de mantequilla recién hecho.',
      'exit.photo': '↩ Salir de la postal',
      'cinema.top': 'CANOPY MORNING CAFÉ · GIANT TREE METROPOLIS',
      'cinema.bottom': '«Croissants recién hechos y luz de sol en la brisa matinal, a cien metros sobre el dosel.»',

      'obj.greenhouse.title': '🌿 Invernadero de las nubes',
      'obj.greenhouse.text': 'Aquí crece la «hierba de rocío estelar», que florece y brilla con la brisa a cien metros de altura y tiñe el aire de ámbar tras el atardecer.',
      'obj.telescope.title': '🔭 Telescopio de latón',
      'obj.telescope.text': 'En días claros se ven los dirigibles cruzar el mar de nubes; de noche es el mejor sitio para la lluvia de meteoros Oriónidas.',
      'obj.cafe.title': '☕ Café y panadería del dosel',
      'obj.cafe.text': 'Cada mañana a las cinco el horno de roble se enciende y el café arábica se prepara con el rocío recogido en el dosel. ¡Los croissants aún humean!',
      'obj.menu.title': '📋 Sugerencias del día',
      'obj.menu.text': '☕ Latte de miel del árbol gigante y sal marina\n🥐 Croissants normandos de mantequilla\n🍞 Tostada gruesa de brioche con mermelada del bosque\n🍳 Tartina de bacon con huevo',
      'obj.table.title': '🌅 Mesa dorada del mirador',
      'obj.table.text': 'El mejor asiento de toda la plataforma: abajo se ven las casas-árbol en espiral y el arroyo del bosque en capas.',
      'obj.tram.title': '🚡 Teleférico del dosel',
      'obj.tram.text': 'Un teleférico automático que une la terraza principal de las copas con la torre botánica del este. Sale cada 15 minutos.',
      'obj.wheel.title': '⚙️ Noria del arroyo',
      'obj.wheel.text': 'Una enorme rueda de roble movida por el deshielo que muele la harina ecológica de todo el mercado de abajo.',
      'obj.artist.title': '🎨 La joven dibujante',
      'obj.artist.text': '«Cada mañana traigo mi cuaderno de acuarela al café del dosel: nunca me alcanza para pintar la luz entre las hojas.»',
      'obj.courier.title': '✉️ El cartero del cielo',
      'obj.courier.text': '«Acabo de dejar el correo de la mañana en el teleférico: un americano con hielo y salgo volando a la torre del oeste.»',
      'obj.airship.title': '🚢 Dirigible de crucero',
      'obj.airship.text': 'Sobrevuela la ciudad-árbol cada mediodía llevando especias de la costa y postales a quienes viven en el dosel.',

      'donate.btn': 'Invítame a un té',
      'donate.title': 'Invita al desarrollador a un té',
      'donate.lead': '¿Te gusta este pequeño mundo? Un té ayuda a seguir creando. ¡Gracias!',
      'donate.alipay': 'Alipay',
      'donate.wechat': 'WeChat Pay',
      'donate.note': 'Es totalmente opcional: el paseo sigue siendo gratis.',
      'donate.close': 'Cerrar',
      'panel.expand': 'Clic para desplegar',
      'panel.collapse': 'Clic para contraer',
      'ges.title': '👋 Explorar con gestos',
      'ges.on': 'Gestos activos',
      'ges.off': 'Activar gestos',
      'ges.move': 'Movimiento',
      'ges.walk': 'A pie',
      'ges.fly': 'Volar',
      'ges.posture': 'Gestos',
      'ges.auto': 'Auto',
      'ges.single': 'Una mano',
      'ges.dual': 'Dos manos',
      'ges.sens': 'Sensibilidad de giro',
      'ges.speed': 'Velocidad',
      'ges.step': 'Caminar inclinando el cuerpo o marchando',
      'ges.showcam': 'Ver la cámara',
      'ges.cal': 'Calibrar',
      'ges.land': 'Aterrizar',
      'ges.back': 'Vista original',
      'ges.tip': 'Una mano arriba = la mano es el ratón (mano quieta, vista quieta). Dos manos = la izquierda camina, la derecha mira. Separa o junta las manos para hacer zoom.',
      'ges.camOn': 'Cámara activa',
      'ges.camOff': 'Cámara apagada',
      'ges.poseReady': 'gestos listos',
      'ges.poseLoading': 'cargando el modelo…',
      'ges.poseError': 'gestos no disponibles',
      'ges.poseIdle': 'sin iniciar',
      'ges.curDual': 'Dos manos: izquierda camina / derecha mira',
      'ges.curSingle': 'Una mano: la mano es el ratón',
      'ges.curNone': 'no se detecta la mano',
      'ges.takeover': 'Los gestos controlan la cámara. Apágalos para volver a los controles originales.',
      'ges.ready': 'Listo: levanta una mano para mirar, las dos para caminar',
      'ges.loadFail': 'No se pudo cargar el modelo de gestos: ',
      'ges.camFail': 'Cámara no disponible: ',
      'ges.off2': 'Gestos desactivados: vuelven el ratón, el teclado y los presets',
      'ges.landed': 'Has aterrizado',
      'ges.landWalk': 'A pie: pegado al suelo, siguiendo el terreno',
      'ges.flyMode': 'Volar: altura libre; mira hacia arriba y avanza para subir',
      'ges.calOk': 'La posición actual de la mano es el nuevo punto neutro',
      'ges.calFail': 'No se detecta la mano: levántala y vuelve a calibrar',
      'ges.backOk': 'De vuelta a la vista anterior a los gestos',
      'ges.needCam': 'Activa los gestos y pon la mano en el encuadre',
      'ges.errNoApi': 'Este navegador no tiene API de cámara',
      'ges.errInsecure': 'La cámara requiere HTTPS o localhost. Abre con start-village-gesture.bat.',
      'ges.errCamOk': 'Cámara lista',
      'ges.errCamFail': 'No se pudo iniciar la cámara',
      'ges.errCamDenied': 'Cámara bloqueada: ',
      'ges.errUnknown': 'motivo desconocido',
      'ges.errTimeout': ' agotado',
      'ges.errScript': 'No se pudo cargar el script de gestos (red restringida o CDN inaccesible)',
      'ges.model': 'modelo de gestos',
      'ges.loadWord': 'cargando'
    }
  };

  /* 中文原文 → 词条（用于替换脚本动态写入的字符串） */
  var zhReverse = {};
  Object.keys(DICT.zh).forEach(function (k) {
    var v = DICT.zh[k];
    if (typeof v === 'string' && !zhReverse.hasOwnProperty(v)) zhReverse[v] = k;
  });

  var code = 'en';
  var listeners = [];

  function t(key) {
    var pack = DICT[code] || DICT.en;
    if (pack && pack[key] != null) return pack[key];
    if (DICT.en[key] != null) return DICT.en[key];
    return key;
  }

  function norm(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  /* 被替换过的元素记住词条，切换语言时可直接还原 */
  function setEl(el, key) {
    el.__i18nKey = key;
    el.textContent = t(key);
  }

  function applyDynamic(root) {
    var nodes = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length) continue;          /* 只处理纯文本元素 */
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      if (el.getAttribute && el.getAttribute('data-i18n')) continue;
      var txt = el.textContent;
      if (!txt || !/[\u4e00-\u9fa5]/.test(txt)) continue;
      var key = zhReverse[norm(txt)];
      if (!key) continue;
      /* 已经译过且内容仍是当前语言的译文，跳过；否则（例如脚本又写回中文）重新译 */
      if (el.__i18nKey && norm(el.textContent) === norm(t(el.__i18nKey)) && key === el.__i18nKey) continue;
      setEl(el, key);
    }
  }

  function applyStatic() {
    document.title = t('app.title');
    var lang = document.documentElement;
    lang.setAttribute('lang', code === 'zh' ? 'zh-CN' : code);

    var controls = document.querySelectorAll('#ui-overlay .controls > div');
    if (controls.length >= 2) {
      controls[0].innerHTML = t('controls.line1');
      controls[1].innerHTML = t('controls.line2');
    }

    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var key = el.getAttribute('data-i18n');
      if (el.__i18nKey && el.__i18nKey !== key) continue;
      if (el.getAttribute('data-i18n-html') === '1') el.innerHTML = t(key);
      else el.textContent = t(key);
      el.__i18nKey = key;
    }
  }

  function applyAll() {
    var keyed = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < keyed.length; i++) {
      var el = keyed[i];
      var key = el.getAttribute('data-i18n');
      if (el.getAttribute('data-i18n-html') === '1') el.innerHTML = t(key);
      else el.textContent = t(key);
    }
    var all = document.querySelectorAll('*');
    for (var j = 0; j < all.length; j++) {
      var node = all[j];
      if (node.__i18nKey) {
        node.textContent = t(node.__i18nKey);
      }
    }
    applyStatic();
    applyDynamic(document.body);
  }

  /* 动态文字（气泡、悬停提示、状态按钮）观察器 */
  var scheduled = false;
  function scheduleApply() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      applyDynamic(document.body);
    });
  }

  function startObserver() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].type === 'characterData' || muts[i].addedNodes.length) {
          scheduleApply();
          return;
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ==================== 语言胶囊 ==================== */
  var bar = null;
  function buildBar() {
    var css = document.createElement('style');
    css.textContent = [
      '#langBar{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:14;',
      'display:flex;gap:3px;align-items:center;padding:4px;border-radius:999px;',
      'background:rgba(255,252,244,.88);border:1px solid rgba(45,62,80,.16);',
      'backdrop-filter:blur(10px);box-shadow:0 6px 18px rgba(27,68,112,.14);',
      'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;}',
      '#langBar button{appearance:none;border:none;background:none;color:#52687c;',
      'font:700 11.5px/1 inherit;padding:6px 10px;border-radius:999px;cursor:pointer;transition:background .15s,color .15s;}',
      '#langBar button:hover{background:rgba(44,62,80,.08);}',
      '#langBar button.on{background:#2c3e50;color:#fff;}',
      '#langBar .globe{font-size:12px;padding:0 2px 0 6px;color:#7b8fa1;}',
      '@media (max-width:1100px){#langBar button{font-size:10.5px;padding:5px 7px;}}'
    ].join('');
    document.head.appendChild(css);

    bar = document.createElement('div');
    bar.id = 'langBar';
    bar.innerHTML = '<span class="globe">🌐</span>';
    LANGS.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.label;
      b.title = l.name;
      b.setAttribute('data-lang', l.code);
      b.addEventListener('click', function () { setLang(l.code); });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
  }

  function markBar() {
    if (!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-lang') === code);
    });
  }

  function setLang(next) {
    if (next && DICT[next]) code = next;
    try { localStorage.setItem('seaside-village-lang', code); } catch (e) {}
    markBar();
    applyAll();
    listeners.forEach(function (fn) { try { fn(code); } catch (e) {} });
  }

  function init() {
    var url = new URLSearchParams(location.search).get('lang');
    var saved = null;
    try { saved = localStorage.getItem('seaside-village-lang'); } catch (e) {}
    code = DICT[url] ? url : (DICT[saved] ? saved : 'en');
    buildBar();
    markBar();
    applyAll();
    startObserver();
    /* 通知已注册的组件（体感面板等）按当前语言刷新 */
    listeners.forEach(function (fn) { try { fn(code); } catch (e) {} });
    /* 首帧后与延迟一段时间各补一次，兜住脚本晚写入的文字 */
    setTimeout(function () { applyDynamic(document.body); }, 600);
    setTimeout(function () { applyDynamic(document.body); }, 2400);
  }

  window.I18N = {
    t: t,
    apply: function () { applyAll(); },
    setLang: setLang,
    get lang() { return code; },
    langs: LANGS,
    onChange: function (fn) { listeners.push(fn); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();