/* =========================================================================
   panels.js · 把所有常驻菜单变成可下拉的面板
   - 左上「标题 + 机位按钮」、右上「巨树之冠控制面板」、左下「体感面板」
   - 右上控制面板里的三组按钮（镜头 / 光影 / 天气）也各自可折叠
   - 首次进入全部收起，点击标题即展开；状态记在 localStorage
   ========================================================================= */
(function () {
  'use strict';

  var KEY = 'seaside-village-panels-v1';
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { state = {}; }

  function isOpen(name) { return state[name] === true; }   /* 默认全部收起 */
  function setOpen(name, v) {
    state[name] = !!v;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  window.PANELS = { isOpen: isOpen, setOpen: setOpen };

  function t(key) {
    return (window.I18N && typeof window.I18N.t === 'function') ? window.I18N.t(key) : key;
  }

  var css = [
    /* ---- 左上 HUD ---- */
    '#badge{position:relative;cursor:pointer;user-select:none;pointer-events:auto;}',
    '#badge.pn-head:hover{background:rgba(255,252,244,0.96);}',
    '#badge .pn-chev{position:absolute;right:9px;top:7px;font-size:14px;line-height:1;color:#3f5566;pointer-events:none;}',
    '#badge.pn-head:hover .pn-chev{color:#243647;}',
    '#badge{padding-right:30px;}',
    '#hud.pn-closed #badge p{display:none;}',
    '#hud.pn-closed #badge h1{margin-bottom:0;}',
    '#hud.pn-closed #btns{display:none;}',
    '#hud.pn-closed #badge{max-width:none;}',
    '#hud.pn-closed #badge h1{white-space:nowrap;}',
    '@media (max-width:1240px){#hud.pn-closed #badge h1{white-space:normal;}}',

    /* ---- 右上控制面板 ---- */
    '#ui-overlay{position:fixed;}',
    '#ui-overlay.pn-head > h1{padding-right:22px;cursor:pointer;user-select:none;}',
    '#ui-overlay > .pn-chev{position:absolute;right:12px;top:15px;font-size:14px;line-height:1;color:#3f5566;}',
    '#ui-overlay.pn-closed{padding:13px 36px 13px 18px;cursor:pointer;max-width:none;}',
    '#ui-overlay.pn-closed > h1{white-space:nowrap;}',
    '@media (max-width:760px){#ui-overlay.pn-closed > h1{white-space:normal;}}',
    '#ui-overlay.pn-closed:hover{background:rgba(255,253,245,1);}',
    '#ui-overlay.pn-closed > *:not(h1):not(.pn-chev){display:none;}',

    /* ---- 控制面板内的分组：各自可折叠 ---- */
    '#ui-overlay .section-title{cursor:pointer;user-select:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:6px;background:rgba(236,240,241,.65);}',
    '#ui-overlay .section-title:hover{background:rgba(220,228,233,.95);}',
    '#ui-overlay .section-title::after{content:"▸";font-size:11px;line-height:1;color:#6b7f8f;flex:0 0 auto;}',
    '#ui-overlay .section-title.pn-open::after{content:"▾";}',
    '#ui-overlay .section-title.pn-closed + .btn-group{display:none;}',

    /* ---- 左下体感面板（沿用其自带 collapsed 类） ---- */
    '#gesPanel.collapsed{width:auto;min-width:172px;}',
    '#gesPanel.collapsed #gesToggle{display:none;}',
    '#gesPanel .ges-title{cursor:pointer;}',

    /* ---- 窄屏：两块顶部面板各让出半边，避免互相压住 ---- */
    '@media (max-width:820px){',
    '#hud{max-width:34vw;top:74px;left:12px;}',
    '#ui-overlay,#ui-overlay.pn-closed{max-width:52vw;top:74px;right:12px;}',
    '}'
  ].join('');
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  function makeChev(parent) {
    var s = document.createElement('span');
    s.className = 'pn-chev';
    s.textContent = '▸';
    parent.appendChild(s);
    return s;
  }

  /* ==================== 左上 HUD ==================== */
  var hud = document.getElementById('hud');
  var badge = document.getElementById('badge');
  var hudChev = null;

  function applyHud() {
    if (!hud) return;
    var o = isOpen('hud');
    hud.classList.toggle('pn-closed', !o);
    if (hudChev) hudChev.textContent = o ? '▾' : '▸';
    if (badge) badge.title = o ? t('panel.collapse') : t('panel.expand');
  }

  if (hud && badge) {
    badge.classList.add('pn-head');
    hudChev = makeChev(badge);
    badge.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#btns')) return;
      setOpen('hud', !isOpen('hud'));
      applyHud();
    });
    applyHud();
  }

  /* ==================== 右上控制面板 ==================== */
  var ov = document.getElementById('ui-overlay');
  var ovChev = null;
  var ovH1 = ov ? ov.querySelector('h1') : null;

  function applyOverlay() {
    if (!ov) return;
    var o = isOpen('overlay');
    ov.classList.toggle('pn-closed', !o);
    if (ovChev) ovChev.textContent = o ? '▾' : '▸';
    if (ovH1) ovH1.title = o ? t('panel.collapse') : t('panel.expand');
  }

  if (ov && ovH1) {
    ov.classList.add('pn-head');
    ovChev = makeChev(ov);
    ovH1.addEventListener('click', function () {
      setOpen('overlay', !isOpen('overlay'));
      applyOverlay();
    });
    /* 收起状态下整张卡片都可点开 */
    ov.addEventListener('click', function (e) {
      if (!ov.classList.contains('pn-closed')) return;
      if (e.target.closest('h1') || e.target.closest('button')) return;
      setOpen('overlay', true);
      applyOverlay();
    });
    applyOverlay();

    var sections = Array.prototype.slice.call(ov.querySelectorAll('.section-title'));
    sections.forEach(function (sec, i) {
      var key = 'sec' + i;
      var apply = function () {
        var o = isOpen(key);
        sec.classList.toggle('pn-closed', !o);
        sec.classList.toggle('pn-open', o);
        sec.title = o ? t('panel.collapse') : t('panel.expand');
      };
      sec.addEventListener('click', function () {
        setOpen(key, !isOpen(key));
        apply();
      });
      apply();
    });
  }

  /* 语言切换后刷新 title 提示 */
  if (window.I18N && typeof window.I18N.onChange === 'function') {
    window.I18N.onChange(function () {
      applyHud();
      applyOverlay();
      if (ov) {
        Array.prototype.forEach.call(ov.querySelectorAll('.section-title'), function (sec, i) {
          sec.title = isOpen('sec' + i) ? t('panel.collapse') : t('panel.expand');
        });
      }
    });
  }
})();