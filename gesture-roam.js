/* =========================================================================
   体感漫游模块 · Gesture Roam
   为「海边小镇 / 晴空热气球」3D 场景提供摄像头手势体感控制。

   来源：run-v2.3 的手势体感核心（MediaPipe Pose Landmarker）
   只移植「体感控制」这一层，原跑酷游戏的天空、星球、世界、星星、角色、
   HUD 等背景与玩法功能一律不引入。

   控制姿势
     单手举手        = 手当鼠标，左右上下移动持续转头，手停在中性位不动
     双手举手        = 左手摇杆走路（手放哪走哪）+ 右手转头
     双手拉开 / 合拢 = 视野缩放（FOV）
     手放下          = 身体左右倾斜可横移，原地踏步 / 抬膝可前走（可关闭）

   关闭体感后完全恢复原版：鼠标拖拽、滚轮、WASD、所有预设机位按钮照旧。
   ========================================================================= */
(function () {
  'use strict';

  if (typeof camera === 'undefined' || typeof controls === 'undefined' || typeof THREE === 'undefined') {
    console.warn('[gesture] 主场景未就绪，体感模块跳过');
    return;
  }

  var CAM = camera;
  var CTL = controls;

  /* ==================== 多语言 ==================== */
  var I18N_API = (window.I18N && typeof window.I18N.t === 'function') ? window.I18N : null;
  function t(key) { return I18N_API ? I18N_API.t(key) : key; }

  /* ==================== 参数 ==================== */
  var HM = {
    deadX: 0.10,      // 水平死区：手离中性位 10% 以内完全不转
    deadY: 0.10,
    rangeX: 0.34,     // 死区到满速的行程
    rangeY: 0.36,
    yawSpeed: 2.30,   // rad/s（满速）
    pitchSpeed: 1.60
  };
  var HZ = { dead: 0.008, gain: 0.85 };   // 双手距离变化 → FOV
  var SPEED_WALK = 8.5;
  var SPEED_FLY = 34;
  var EYE = 1.72;
  var FOV_MIN = 32, FOV_MAX = 68;

  var G = {
    on: false,
    mode: 'walk',        // walk | fly
    posture: 'auto',     // auto | single | dual
    sens: 1,
    speed: 1,
    stepWalk: true,
    showCam: true,
    cur: 'none',         // none | single | dual
    prevCamMode: null,
    prevPos: null,
    prevTarget: null,
    prevFov: 47,
    fovT: 47,
    bodyBase: 0.5,
    zoomPrev: 0,
    simUntil: 0          // 调试注入用
  };

  var view = { yaw: 0, pitch: 0 };
  var mv = { mx: 0, mz: 0 };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function normAngle(a) { a = a % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a; }

  /* ==================== 摄像头 ==================== */
  var video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.autoplay = true;
  video.setAttribute('playsinline', '');
  video.style.display = 'none';
  document.body.appendChild(video);

  var camStream = null;
  var camActive = false;
  var poseLandmarker = null;
  var poseState = 'idle';     // idle | loading | ready | error
  var poseError = '';
  var poseLoading = false;
  var lastVideoTime = -1;
  var lastPoseMs = 0;
  var motionEMA = 0;
  var lostFrames = 0;
  var prevSig = { sigL: null, sigR: null, shY: null };

  var hands = {
    L: { nx: 0.5, ny: 0.5, sx: 0.5, sy: 0.5, cx: 0.5, cy: 0.5, ok: false, up: false, hasSmooth: false },
    R: { nx: 0.5, ny: 0.5, sx: 0.5, sy: 0.5, cx: 0.5, cy: 0.5, ok: false, up: false, hasSmooth: false }
  };
  var bodyX = 0.5, bodyXSm = 0.5;

  function startCamera() {
    return new Promise(function (resolve) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        resolve({ ok: false, msg: t('ges.errNoApi') });
        return;
      }
      var host = location.hostname;
      var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '';
      if (location.protocol !== 'https:' && !isLocal) {
        resolve({ ok: false, msg: t('ges.errInsecure') });
        return;
      }
      navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      }).then(function (stream) {
        camStream = stream;
        video.srcObject = stream;
        video.muted = true;
        var done = false;
        function finish(ok, msg) {
          if (done) return;
          done = true;
          resolve({ ok: ok, msg: msg || (ok ? t('ges.errCamOk') : t('ges.errCamFail')) });
        }
        function onMeta() {
          video.removeEventListener('loadedmetadata', onMeta);
          video.play().then(function () { finish(true); }, function () { finish(true); });
        }
        if (video.readyState >= 1) onMeta();
        else video.addEventListener('loadedmetadata', onMeta);
        setTimeout(function () { finish(true); }, 3000);
      }).catch(function (err) {
        resolve({ ok: false, msg: t('ges.errCamDenied') + (err && (err.message || err.name) || t('ges.errUnknown')) });
      });
    });
  }

  function stopCamera() {
    try {
      if (camStream) camStream.getTracks().forEach(function (t) { t.stop(); });
    } catch (e) {}
    camStream = null;
    try { video.srcObject = null; } catch (e) {}
    camActive = false;
    lastVideoTime = -1;
    lostFrames = 0;
    hands.L.ok = hands.R.ok = false;
    hands.L.up = hands.R.up = false;
    hands.L.hasSmooth = hands.R.hasSmooth = false;
    motionEMA = 0;
  }

  /* ==================== MediaPipe Pose ==================== */
  var POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
  var POSE_CDN = [
    { js: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
      wasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm' },
    { js: 'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
      wasm: 'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm' },
    { js: 'https://esm.sh/@mediapipe/tasks-vision@0.10.14',
      wasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm' }
  ];

  function withTimeout(p, ms, label) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error((label || t('ges.loadWord')) + t('ges.errTimeout')));
      }, ms);
      p.then(function (v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }, function (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  function loadPoseModule() {
    var chain = Promise.resolve(null);
    POSE_CDN.forEach(function (item) {
      chain = chain.then(function (found) {
        if (found) return found;
        return import(item.js).then(function (mod) {
          var FR = mod.FilesetResolver || (mod.default && mod.default.FilesetResolver);
          var PL = mod.PoseLandmarker || (mod.default && mod.default.PoseLandmarker);
          if (!FR && window.vision) FR = window.vision.FilesetResolver;
          if (!PL && window.vision) PL = window.vision.PoseLandmarker;
          if (FR && PL) return { FilesetResolver: FR, PoseLandmarker: PL, wasm: item.wasm };
          return null;
        }).catch(function () { return null; });
      });
    });
    return chain;
  }

  function loadPose() {
    if (poseLandmarker) { poseState = 'ready'; return Promise.resolve(true); }
    if (poseLoading) return Promise.resolve(false);
    poseLoading = true;
    poseState = 'loading';
    poseError = '';

    return loadPoseModule().then(function (found) {
      if (!found) throw new Error(t('ges.errScript'));
      return withTimeout(found.FilesetResolver.forVisionTasks(found.wasm), 15000, 'WASM')
        .then(function (fs) {
          var opts = {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5
          };
          var p = found.PoseLandmarker.createFromOptions(fs, opts).catch(function () {
            opts.baseOptions.delegate = 'CPU';
            return found.PoseLandmarker.createFromOptions(fs, opts);
          });
          return withTimeout(p, 30000, t('ges.model'));
        })
        .then(function (lm) {
          poseLandmarker = lm;
          poseState = 'ready';
          return true;
        });
    }).catch(function (e) {
      poseState = 'error';
      poseError = (e && e.message) || String(e);
      return false;
    }).then(function (r) {
      poseLoading = false;
      return r;
    });
  }

  function processPose(lm, nowMs) {
    var dt = (nowMs - lastPoseMs) / 1000;
    lastPoseMs = nowMs;
    if (!(dt > 0)) dt = 0.016;
    if (dt < 0.004) dt = 0.004;
    if (dt > 0.2) dt = 0.2;

    if (!lm) {
      lostFrames++;
      hands.L.ok = hands.R.ok = false;
      hands.L.up = hands.R.up = false;
      hands.L.hasSmooth = hands.R.hasSmooth = false;
      return;
    }
    lostFrames = 0;
    var v = function (i) {
      return lm[i] && (lm[i].visibility === undefined || lm[i].visibility > 0.4);
    };

    if (v(11) && v(12)) bodyX = 1 - (lm[11].x + lm[12].x) * 0.5;

    [['L', 15, 11], ['R', 16, 12]].forEach(function (cfg) {
      var h = hands[cfg[0]], wi = cfg[1], si = cfg[2];
      if (v(wi)) {
        h.nx = 1 - lm[wi].x;              // 镜像，和摄像头预览一致
        h.ny = lm[wi].y;
        h.ok = true;
        h.up = v(si) ? (lm[wi].y < lm[si].y - 0.01) : false;
        if (!h.hasSmooth) { h.sx = h.nx; h.sy = h.ny; h.hasSmooth = true; }
        else {
          h.sx = lerp(h.sx, h.nx, Math.min(1, dt * 18));
          h.sy = lerp(h.sy, h.ny, Math.min(1, dt * 18));
        }
      } else {
        h.ok = false;
        h.up = false;
        h.hasSmooth = false;
      }
    });

    /* 运动量：手腕相对肩膀的起伏 + 肩膀上下（原地踏步 / 抬膝都能触发） */
    if (v(11) && v(12) && v(15) && v(16)) {
      var sigL = lm[15].y - lm[11].y;
      var sigR = lm[16].y - lm[12].y;
      var shY = (lm[11].y + lm[12].y) * 0.5;
      if (prevSig.sigL !== null) {
        var dL = Math.abs(sigL - prevSig.sigL);
        var dR = Math.abs(sigR - prevSig.sigR);
        var dS = Math.abs(shY - prevSig.shY);
        var rate = (dL + dR + dS * 1.6) / dt;
        motionEMA += (rate - motionEMA) * Math.min(1, dt * 11);
      }
      prevSig.sigL = sigL;
      prevSig.sigR = sigR;
      prevSig.shY = shY;
    } else {
      motionEMA *= 0.93;
    }
  }

  /* ==================== 视角 ==================== */
  var vTmp = new THREE.Vector3();

  function syncView() {
    var f = vTmp.copy(CTL.target).sub(CAM.position);
    if (f.lengthSq() < 1e-8) f.set(0, 0, -1);
    f.normalize();
    view.yaw = Math.atan2(f.x, f.z);
    view.pitch = Math.asin(clamp(f.y, -1, 1));
  }

  function groundAt(x, z) {
    try {
      if (typeof terrainHeight === 'function') return terrainHeight(x, z);
    } catch (e) {}
    return 0;
  }

  function handRotate(h, dt) {
    var dx = h.sx - h.cx;
    var dy = h.sy - h.cy;
    var vx = 0, vy = 0;
    if (Math.abs(dx) > HM.deadX) vx = clamp((dx - Math.sign(dx) * HM.deadX) / HM.rangeX, -1.6, 1.6);
    if (Math.abs(dy) > HM.deadY) vy = clamp((dy - Math.sign(dy) * HM.deadY) / HM.rangeY, -1.6, 1.6);
    /* 手向右 → 视图右转；手向上 → 抬头 */
    view.yaw -= vx * HM.yawSpeed * G.sens * dt;
    view.pitch -= vy * HM.pitchSpeed * G.sens * dt;
  }

  function handJoystick(h) {
    var dx = h.sx - h.cx;
    var dy = h.sy - h.cy;
    var dead = 0.07;
    var mx = 0, mz = 0;
    if (Math.abs(dx) > dead) mx = (dx - Math.sign(dx) * dead) / 0.30;
    if (Math.abs(dy) > dead) mz = -(dy - Math.sign(dy) * dead) / 0.30;
    return { mx: clamp(mx, -1, 1), mz: clamp(mz, -1, 1) };
  }

  function applyGesture(dt) {
    mv.mx = 0;
    mv.mz = 0;
    G.cur = 'none';

    if (!camActive || poseState !== 'ready') {
      G.zoomPrev = 0;
      return;
    }

    var Lup = hands.L.ok && hands.L.up;
    var Rup = hands.R.ok && hands.R.up;
    var allowDual = (G.posture !== 'single');

    if (allowDual && Lup && Rup) {
      /* ---- 双手：左手摇杆走路，右手转头，双手距离调视野 ---- */
      G.cur = 'dual';
      handRotate(hands.R, dt);

      var js = handJoystick(hands.L);
      mv.mx = js.mx;
      mv.mz = js.mz;

      var d = Math.hypot(hands.L.sx - hands.R.sx, hands.L.sy - hands.R.sy);
      if (G.zoomPrev > 0) {
        var dd = d - G.zoomPrev;
        if (Math.abs(dd) > HZ.dead) {
          var use = dd - Math.sign(dd) * HZ.dead;
          /* 拉开 → 拉近（FOV 变小），合拢 → 推远 */
          G.fovT = clamp(G.fovT - use * 26 * HZ.gain, FOV_MIN, FOV_MAX);
        }
      }
      G.zoomPrev = d;
      return;
    }

    if (Lup || Rup) {
      /* ---- 单手：手当鼠标 ---- */
      G.cur = 'single';
      G.zoomPrev = 0;
      handRotate(Rup ? hands.R : hands.L, dt);
      return;
    }

    /* ---- 手放下：身体倾斜横移 + 原地踏步前走 ---- */
    G.zoomPrev = 0;
    if (!G.stepWalk || lostFrames > 20) return;
    var off = bodyXSm - G.bodyBase;
    if (Math.abs(off) > 0.07) {
      mv.mx = clamp((off - Math.sign(off) * 0.07) / 0.22, -1, 1);
    }
    var step = clamp((motionEMA - 1.9) * 0.75, 0, 1);
    if (step > Math.abs(mv.mz)) mv.mz = step;
  }

  function commitView(dt) {
    view.pitch = clamp(view.pitch, -1.15, 1.15);

    var len = Math.hypot(mv.mx, mv.mz);
    var ux = 0, uz = 0;
    if (len > 1) { ux = mv.mx / len; uz = mv.mz / len; len = 1; }
    else { ux = mv.mx; uz = mv.mz; }

    if (len > 0.001) {
      var sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
      var dx = sy * uz - cy * ux;
      var dz = cy * uz + sy * ux;
      var dl = Math.hypot(dx, dz);
      if (dl > 1e-4) { dx /= dl; dz /= dl; }

      var spd = (G.mode === 'walk' ? SPEED_WALK : SPEED_FLY) * G.speed;
      CAM.position.x += dx * spd * len * dt;
      CAM.position.z += dz * spd * len * dt;
      if (G.mode !== 'walk') CAM.position.y += Math.sin(view.pitch) * uz * spd * dt;
    }

    var gy = groundAt(CAM.position.x, CAM.position.z);
    if (G.mode === 'walk') {
      var eye = gy + EYE;
      CAM.position.y += (eye - CAM.position.y) * Math.min(1, dt * 8);
    } else if (CAM.position.y < gy + 1.3) {
      CAM.position.y = gy + 1.3;
    }

    CAM.position.x = clamp(CAM.position.x, -460, 560);
    CAM.position.z = clamp(CAM.position.z, -460, 460);
    CAM.position.y = clamp(CAM.position.y, -2, 300);

    var cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    var fx = Math.sin(view.yaw) * cp, fy = sp, fz = Math.cos(view.yaw) * cp;
    /* 原场景把俯仰限制在水平线以上（maxPolarAngle≈π/2），会跟第一人称视线打架；
       体感接管期间放开这一限制，关闭时还原。 */
    CTL.maxPolarAngle = Math.PI;
    CTL.target.set(
      CAM.position.x + fx * 12,
      CAM.position.y + fy * 12,
      CAM.position.z + fz * 12
    );

    /* 视野（双手缩放）平滑 */
    if (Math.abs(CAM.fov - G.fovT) > 0.05) {
      CAM.fov = lerp(CAM.fov, G.fovT, Math.min(1, dt * 8));
      CAM.updateProjectionMatrix();
    }
  }

  /* ==================== UI ==================== */
  var css = [
    '#gesPanel{position:fixed;left:18px;bottom:18px;z-index:12;width:322px;',
    'background:rgba(255,252,244,.94);border:2px solid #2c3e50;border-radius:12px;',
    'box-shadow:4px 4px 0 #2c3e50;color:#2c3e50;font:500 12px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
    'backdrop-filter:blur(6px);pointer-events:auto;}',
    '#gesPanel .ges-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;}',
    '#gesPanel .ges-title{font-weight:800;font-size:12px;letter-spacing:.2px;flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '#gesPanel #gesToggle{appearance:none;border:2px solid #2c3e50;border-radius:999px;background:#fff;',
    'color:#2c3e50;font:800 10.5px/1 inherit;padding:7px 9px;cursor:pointer;box-shadow:2px 2px 0 #2c3e50;white-space:nowrap;}',
    '#gesPanel #gesToggle.on{background:#2ecc71;color:#fff;border-color:#1f8b4c;box-shadow:2px 2px 0 #1f8b4c;}',
    '#gesPanel #gesFold{appearance:none;border:none;background:none;color:#7b8fa1;font:700 14px/1 inherit;cursor:pointer;padding:2px 4px;}',
    '#gesPanel .ges-body{padding:0 12px 12px;display:block;}',
    '#gesPanel.collapsed .ges-body{display:none;}',
    '#gesPanel .ges-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 6px;font-size:11.5px;color:#52687c;}',
    '#gesPanel .ges-seg{display:flex;gap:4px;}',
    '#gesPanel .ges-seg button{appearance:none;border:1.5px solid #8fa6b8;background:#fff;color:#3c556b;',
    'border-radius:7px;font:700 11px/1 inherit;padding:5px 7px;cursor:pointer;white-space:nowrap;}',
    '#gesPanel .ges-seg button.on{background:#2c3e50;border-color:#2c3e50;color:#fff;}',
    '#gesPanel label.ges-slider{display:block;font-size:11.5px;color:#52687c;margin:8px 0 2px;}',
    '#gesPanel label.ges-slider b{float:right;color:#e67e22;font-weight:800;}',
    '#gesPanel input[type=range]{width:100%;accent-color:#2ecc71;height:16px;margin-top:2px;}',
    '#gesPanel label.ges-check{display:flex;align-items:center;gap:7px;font-size:11.5px;color:#52687c;margin:6px 0;}',
    '#gesPanel input[type=checkbox]{width:15px;height:15px;accent-color:#2ecc71;}',
    '#gesPanel .ges-actions{display:flex;gap:6px;margin:10px 0 6px;}',
    '#gesPanel .ges-actions button{flex:1;appearance:none;border:2px solid #2c3e50;background:#fff;color:#2c3e50;',
    'border-radius:8px;font:700 11px/1.2 inherit;padding:7px 4px;cursor:pointer;box-shadow:2px 2px 0 #2c3e50;}',
    '#gesPanel .ges-actions button:active{transform:translate(2px,2px);box-shadow:0 0 0 #2c3e50;}',
    '#gesPanel .ges-actions button:last-child{background:#ecf0f1;}',
    '#gesPanel .ges-status{font-size:11px;line-height:1.6;color:#34495e;background:rgba(236,240,241,.85);',
    'border-radius:7px;padding:6px 8px;margin-top:6px;word-break:break-all;}',
    '#gesPanel .ges-status b{color:#1f8b4c;}',
    '#gesPanel .ges-status .warn{color:#e67e22;}',
    '#gesPanel .ges-status .bad{color:#c0392b;}',
    '#gesPanel .ges-tip{font-size:10.5px;line-height:1.55;color:#7b8fa1;margin-top:6px;}',
    '#gesCam{position:fixed;right:18px;bottom:18px;z-index:11;width:208px;height:156px;display:none;',
    'border:2px solid #2c3e50;border-radius:12px;overflow:hidden;box-shadow:4px 4px 0 #2c3e50;background:#12222f;}',
    '#gesCam canvas{display:block;width:208px;height:156px;}',
    '#gesToast{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:14;',
    'background:rgba(44,62,80,.92);color:#fff;font:700 12.5px/1.35 system-ui,sans-serif;',
    'padding:9px 18px;border-radius:999px;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80vw;text-align:center;}',
    '#gesToast.show{opacity:1;}',
    '@media (max-width:820px){#gesCam{width:132px;height:99px;bottom:auto;top:74px;right:12px;}#gesCam canvas{width:132px;height:99px;}',
    '#gesPanel{width:calc(100% - 24px);left:12px;bottom:12px;}}'
  ].join('');
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  var panel = document.createElement('div');
  panel.id = 'gesPanel';
  panel.innerHTML = [
    '<div class="ges-head">',
    '  <span class="ges-title" data-ges="ges.title">👋 Gesture Roam</span>',
    '  <button id="gesFold" title="− / +">▾</button>',
    '  <button id="gesToggle" data-ges="ges.off">Enable Gesture</button>',
    '</div>',
    '<div class="ges-body">',
    '  <div class="ges-row"><span data-ges="ges.move">Movement</span>',
    '    <div class="ges-seg" id="gesMode">',
    '      <button data-v="walk" class="on" data-ges="ges.walk">Walk</button>',
    '      <button data-v="fly" data-ges="ges.fly">Fly</button>',
    '    </div>',
    '  </div>',
    '  <div class="ges-row"><span data-ges="ges.posture">Gesture</span>',
    '    <div class="ges-seg" id="gesPosture">',
    '      <button data-v="auto" class="on" data-ges="ges.auto">Auto</button>',
    '      <button data-v="single" data-ges="ges.single">One hand</button>',
    '      <button data-v="dual" data-ges="ges.dual">Two hands</button>',
    '    </div>',
    '  </div>',
    '  <label class="ges-slider"><span data-ges="ges.sens">Turn sensitivity</span> <b id="gesSensV">1.0</b>',
    '    <input id="gesSens" type="range" min="0.3" max="2.5" step="0.1" value="1"></label>',
    '  <label class="ges-slider"><span data-ges="ges.speed">Move speed</span> <b id="gesSpeedV">1.0</b>',
    '    <input id="gesSpeed" type="range" min="0.3" max="2" step="0.1" value="1"></label>',
    '  <label class="ges-check"><input id="gesStep" type="checkbox" checked> <span data-ges="ges.step">Walk by leaning / marching in place</span></label>',
    '  <label class="ges-check"><input id="gesShowCam" type="checkbox" checked> <span data-ges="ges.showcam">Show camera preview</span></label>',
    '  <div class="ges-actions">',
    '    <button id="gesCal" data-ges="ges.cal">Calibrate</button>',
    '    <button id="gesLand" data-ges="ges.land">Land</button>',
    '    <button id="gesBack" data-ges="ges.back">Reset view</button>',
    '  </div>',
    '  <div class="ges-status" id="gesStatus"></div>',
    '  <div class="ges-tip" data-ges="ges.tip">One hand up = hand as mouse.</div>',
    '</div>'
  ].join('');
  document.body.appendChild(panel);

  /* 语言切换时刷新面板文案（不重建 DOM，保留已绑定的事件与状态） */
  function refreshPanelText() {
    var nodes = panel.querySelectorAll('[data-ges]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-ges'));
    }
    var tb = document.getElementById('gesToggle');
    if (tb) tb.textContent = t(G.on ? 'ges.on' : 'ges.off');
    if (!statusEl) return;
    lastStatus = '';
    updateStatus();
  }
  if (I18N_API && typeof I18N_API.onChange === 'function') I18N_API.onChange(refreshPanelText);
  refreshPanelText();

  var camBox = document.createElement('div');
  camBox.id = 'gesCam';
  var preview = document.createElement('canvas');
  preview.width = 416;
  preview.height = 312;
  camBox.appendChild(preview);
  document.body.appendChild(camBox);
  var pctx = preview.getContext('2d');

  var toastEl = document.createElement('div');
  toastEl.id = 'gesToast';
  document.body.appendChild(toastEl);
  var toastTimer = 0;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2600);
  }

  var statusEl = document.getElementById('gesStatus');
  var toggleBtn = document.getElementById('gesToggle');
  var lastStatus = '';
  refreshPanelText();

  function setStatus(html) {
    if (html === lastStatus) return;
    lastStatus = html;
    statusEl.innerHTML = html;
  }

  function updateStatus() {
    var camTxt = camActive
      ? '<b>' + t('ges.camOn') + '</b>'
      : '<span class="bad">' + t('ges.camOff') + '</span>';
    var poseTxt;
    if (poseState === 'ready') poseTxt = '<b>' + t('ges.poseReady') + '</b>';
    else if (poseState === 'loading') poseTxt = '<span class="warn">' + t('ges.poseLoading') + '</span>';
    else if (poseState === 'error') poseTxt = '<span class="bad">' + t('ges.poseError') + '</span>: ' + poseError;
    else poseTxt = t('ges.poseIdle');
    var poseLabel = G.cur === 'dual' ? t('ges.curDual')
      : G.cur === 'single' ? t('ges.curSingle') : t('ges.curNone');
    setStatus(camTxt + '　' + poseTxt + '<br>' + (G.on ? poseLabel : ''));
  }

  function drawPreview() {
    if (!G.on || !G.showCam || !camActive) { camBox.style.display = 'none'; return; }
    camBox.style.display = 'block';
    var cw = preview.width, ch = preview.height;
    pctx.save();
    pctx.translate(cw, 0);
    pctx.scale(-1, 1);
    if (video.readyState >= 2) pctx.drawImage(video, 0, 0, cw, ch);
    else { pctx.fillStyle = '#12222f'; pctx.fillRect(0, 0, cw, ch); }
    pctx.restore();

    function dot(h, col) {
      if (!h.ok) return;
      var x = h.nx * cw, y = h.ny * ch;
      pctx.beginPath();
      pctx.arc(x, y, 13, 0, Math.PI * 2);
      pctx.fillStyle = h.up ? col + 'cc' : col + '33';
      pctx.fill();
      pctx.strokeStyle = h.up ? col : col + '88';
      pctx.lineWidth = h.up ? 3 : 2;
      pctx.stroke();
      if (h.up) {
        pctx.beginPath();
        pctx.arc(x, y, 20, 0, Math.PI * 2);
        pctx.strokeStyle = col + '66';
        pctx.lineWidth = 2;
        pctx.stroke();
      }
      /* 中性位十字 */
      pctx.beginPath();
      pctx.moveTo(h.cx * cw - 7, h.cy * ch);
      pctx.lineTo(h.cx * cw + 7, h.cy * ch);
      pctx.moveTo(h.cx * cw, h.cy * ch - 7);
      pctx.lineTo(h.cx * cw, h.cy * ch + 7);
      pctx.strokeStyle = 'rgba(255,255,255,.55)';
      pctx.lineWidth = 1.5;
      pctx.stroke();
    }
    dot(hands.L, '#7cf29b');
    dot(hands.R, '#5ce1e6');

    var barW = cw - 26, val = clamp(motionEMA * 1.2, 0, 1);
    pctx.fillStyle = 'rgba(0,0,0,.55)';
    pctx.fillRect(13, ch - 20, barW, 8);
    pctx.fillStyle = '#5ce1e6';
    pctx.fillRect(13, ch - 20, barW * val, 8);

    if (poseState !== 'ready') {
      pctx.font = 'bold 20px sans-serif';
      pctx.textAlign = 'center';
      pctx.textBaseline = 'middle';
      pctx.fillStyle = 'rgba(0,0,0,.6)';
      pctx.fillRect(0, ch / 2 - 22, cw, 44);
      pctx.fillStyle = poseState === 'error' ? '#ff9b54' : '#ffd83d';
      pctx.fillText(poseState === 'error' ? t('ges.poseError') : t('ges.poseLoading'), cw / 2, ch / 2);
    }
  }

  /* ==================== 开关 ==================== */
  function setPressed(groupId, value) {
    var box = document.getElementById(groupId);
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-v') === value);
    });
  }

  function enable() {
    if (G.on) return;
    G.on = true;
    toggleBtn.classList.add('on');
    toggleBtn.textContent = t('ges.on');

    try { G.prevCamMode = camMode; } catch (e) { G.prevCamMode = null; }
    G.prevPos = CAM.position.clone();
    G.prevTarget = CTL.target.clone();
    G.prevFov = CAM.fov;
    G.prevMaxPolar = CTL.maxPolarAngle;

    try { camMode = 'canopy'; } catch (e) {}

    if (G.mode === 'walk') land();
    syncView();
    G.fovT = CAM.fov;
    G.bodyBase = bodyXSm;

    startCamera().then(function (res) {
      camActive = res.ok;
      if (!res.ok) {
        toast(t('ges.camFail') + res.msg, 4600);
        updateStatus();
        return;
      }
      loadPose().then(function (ok) {
        if (ok) toast(t('ges.ready'), 3200);
        else toast(t('ges.loadFail') + poseError, 4600);
        updateStatus();
      });
    });

    toast(t('ges.takeover'), 3000);
  }

  function disable() {
    if (!G.on) return;
    G.on = false;
    toggleBtn.classList.remove('on');
    toggleBtn.textContent = t('ges.off');
    camBox.style.display = 'none';

    try {
      if (G.prevCamMode) camMode = G.prevCamMode;
    } catch (e) {}
    if (G.prevPos) CAM.position.copy(G.prevPos);
    if (G.prevTarget) CTL.target.copy(G.prevTarget);
    CAM.fov = G.prevFov;
    CAM.updateProjectionMatrix();
    if (typeof G.prevMaxPolar === 'number') CTL.maxPolarAngle = G.prevMaxPolar;

    stopCamera();
    updateStatus();
    toast(t('ges.off2'), 3000);
  }

  /* 落地：站到地面上。若头顶有屋顶/树冠（在建筑内部），自动挪到最近的空地 */
  var _ray = null, _downDir = null, _rayOrigin = null, _meshList = null;

  function skyClear(x, z) {
    var gy = groundAt(x, z);
    var scn = window.__scene;
    if (!scn || !window.__THREE) return true;
    if (!_ray) {
      _ray = new window.__THREE.Raycaster();
      _downDir = new window.__THREE.Vector3(0, -1, 0);
      _rayOrigin = new window.__THREE.Vector3();
    }
    if (!_meshList) {
      _meshList = [];
      try {
        scn.traverse(function (o) { if (o.isMesh && o.geometry && o.visible) _meshList.push(o); });
      } catch (e) {}
    }
    _rayOrigin.set(x, gy + 240, z);
    _ray.set(_rayOrigin, _downDir);
    _ray.near = 0;
    _ray.far = 400;
    var best = null;
    for (var i = 0; i < _meshList.length; i++) {
      var h;
      try { h = _ray.intersectObject(_meshList[i], false); } catch (e) { continue; }
      if (h.length && (!best || h[0].distance < best.distance)) best = h[0];
    }
    return !best || best.point.y <= gy + 2.4;
  }

  function findOpenSpot(cx, cz) {
    if (skyClear(cx, cz)) return { x: cx, z: cz };
    var radii = [8, 16, 26];
    for (var r = 0; r < radii.length; r++) {
      for (var a = 0; a < 8; a++) {
        var ang = a / 8 * Math.PI * 2;
        var x = cx + Math.cos(ang) * radii[r];
        var z = cz + Math.sin(ang) * radii[r];
        if (skyClear(x, z)) return { x: x, z: z };
      }
    }
    return { x: cx, z: cz };
  }

  function land() {
    var spot = findOpenSpot(CAM.position.x, CAM.position.z);
    CAM.position.x = spot.x;
    CAM.position.z = spot.z;
    CAM.position.y = groundAt(spot.x, spot.z) + EYE;
    syncView();
    view.pitch = Math.min(view.pitch, 0.1);
    commitView(0.016);
  }

  toggleBtn.addEventListener('click', function () {
    if (G.on) disable(); else enable();
  });

  var gesFoldBtn = document.getElementById('gesFold');
  function setPanelCollapsed(collapsed) {
    panel.classList.toggle('collapsed', collapsed);
    gesFoldBtn.textContent = collapsed ? '▸' : '▾';
    if (window.PANELS) window.PANELS.setOpen('ges', !collapsed);
  }
  /* 首次进入默认收起（沿用 panels.js 记忆的状态） */
  setPanelCollapsed(!(window.PANELS && window.PANELS.isOpen('ges')));

  gesFoldBtn.addEventListener('click', function () {
    setPanelCollapsed(!panel.classList.contains('collapsed'));
  });

  /* 点标题也能展开 / 收起 */
  var gesTitleEl = panel.querySelector('.ges-title');
  if (gesTitleEl) {
    gesTitleEl.addEventListener('click', function () {
      setPanelCollapsed(!panel.classList.contains('collapsed'));
    });
  }

  document.getElementById('gesMode').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    G.mode = b.getAttribute('data-v');
    setPressed('gesMode', G.mode);
    if (G.on) {
      if (G.mode === 'walk') { land(); toast(t('ges.landWalk'), 2200); }
      else toast(t('ges.flyMode'), 2200);
    }
  });

  document.getElementById('gesPosture').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    G.posture = b.getAttribute('data-v');
    setPressed('gesPosture', G.posture);
  });

  document.getElementById('gesSens').addEventListener('input', function (e) {
    G.sens = parseFloat(e.target.value) || 1;
    document.getElementById('gesSensV').textContent = G.sens.toFixed(1);
  });

  document.getElementById('gesSpeed').addEventListener('input', function (e) {
    G.speed = parseFloat(e.target.value) || 1;
    document.getElementById('gesSpeedV').textContent = G.speed.toFixed(1);
  });

  document.getElementById('gesStep').addEventListener('change', function (e) {
    G.stepWalk = e.target.checked;
    if (G.stepWalk) G.bodyBase = bodyXSm;
  });

  document.getElementById('gesShowCam').addEventListener('change', function (e) {
    G.showCam = e.target.checked;
    if (!G.showCam) camBox.style.display = 'none';
  });

  document.getElementById('gesCal').addEventListener('click', function () {
    if (!camActive || poseState !== 'ready') { toast(t('ges.needCam'), 2600); return; }
    var done = false;
    if (hands.L.hasSmooth) { hands.L.cx = hands.L.sx; hands.L.cy = hands.L.sy; done = true; }
    if (hands.R.hasSmooth) { hands.R.cx = hands.R.sx; hands.R.cy = hands.R.sy; done = true; }
    G.bodyBase = bodyXSm;
    toast(done ? t('ges.calOk') : t('ges.calFail'), 2600);
  });

  document.getElementById('gesLand').addEventListener('click', function () {
    land();
    toast(t('ges.landed'), 1600);
  });

  document.getElementById('gesBack').addEventListener('click', function () {
    if (!G.prevPos) return;
    CAM.position.copy(G.prevPos);
    CTL.target.copy(G.prevTarget);
    CAM.fov = G.prevFov;
    CAM.updateProjectionMatrix();
    G.fovT = CAM.fov;
    toast(t('ges.backOk'), 2000);
  });

  /* ==================== 主循环 ==================== */
  var lastT = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = (now - lastT) / 1000;
    lastT = now;
    if (!(dt > 0)) return;
    if (dt > 0.08) dt = 0.08;

    if (!G.on) return;

    var simulating = performance.now() < (G.simUntil || 0);
    if (!simulating) {
      if (camActive && poseLandmarker && video.readyState >= 2) {
        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          try {
            var res = poseLandmarker.detectForVideo(video, now);
            processPose((res.landmarks && res.landmarks.length) ? res.landmarks[0] : null, now);
          } catch (e) {}
        }
      } else if (camActive) {
        processPose(null, now);
      }
    }

    bodyXSm += (bodyX - bodyXSm) * Math.min(1, dt * 6);
    /* 站着不动时慢慢把「身体倾斜中性位」校准回来，避免长时间漂移 */
    if (lostFrames < 5 && motionEMA < 1.0) {
      G.bodyBase += (bodyXSm - G.bodyBase) * Math.min(1, dt * 0.4);
    }

    syncView();
    applyGesture(dt);
    commitView(dt);
    drawPreview();
    updateStatus();
  }

  requestAnimationFrame(tick);

  /* 供调试 / 外部接入（不影响正常使用） */
  window.__gestureRoam = {
    G: G, hands: hands, view: view,
    enable: enable, disable: disable,
    feedPose: function (lm, now) {
      camActive = true; poseState = 'ready';
      G.simUntil = performance.now() + 6000;   // 调试注入时暂停真实摄像头推理
      processPose(lm, now || performance.now());
    }
  };

})();