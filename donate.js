/* =========================================================================
   donate.js · 「请喝奶茶 / Buy me a milk tea」按钮 + 捐赠弹窗
   素材来自「请喝奶茶弹窗素材包」：支付宝 / 微信收款码 + PayPal 跳转图
   - 按钮固定在右下角，面板收起时也不挡路；体感摄像头预览会自动让位
   - 弹窗用原生 <dialog>：点右上 ×、点空白处、按 Esc 都能关
   - 文案跟随 i18n.js 的当前语言（EN / 中文 / 日本語 / ES）
   ========================================================================= */
(function () {
  'use strict';

  var PAYPAL_URL = 'https://www.paypal.com/ncp/payment/XP5Q29CNLN2M6';
  var IMG = '';

  function t(key) {
    return (window.I18N && typeof window.I18N.t === 'function') ? window.I18N.t(key) : key;
  }

  /* ==================== 样式 ==================== */
  var css = [
    /* 按钮 */
    '#milkTeaBtn{position:fixed;right:18px;bottom:18px;z-index:12;',
    'display:inline-flex;align-items:center;gap:5px;',
    'font:750 11.5px/1 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
    'white-space:nowrap;padding:8px 13px;min-height:34px;border-radius:999px;',
    'color:#6d3d18;background:linear-gradient(180deg,#ffedcf,#f2c98f);',
    'border:1px solid #dca96f;box-shadow:0 2px 0 #d8a567,0 6px 16px rgba(122,74,36,.18);',
    'cursor:pointer;transition:transform .12s,box-shadow .12s;}',
    '#milkTeaBtn:hover{transform:translateY(-1px);background:linear-gradient(180deg,#fff3dd,#f6d4a2);box-shadow:0 3px 0 #d8a567,0 8px 20px rgba(122,74,36,.22);}',
    '#milkTeaBtn:active{transform:translateY(1px);box-shadow:0 1px 0 #d8a567;}',
    '#milkTeaBtn svg{width:16px;height:16px;flex:none;}',
    'body.has-donate #gesCam{bottom:88px;}',
    '@media (max-width:820px){body.has-donate #gesCam{bottom:auto;}}',

    /* 弹窗 */
    'dialog.donate-dialog{border:1px solid #efd9bc;border-radius:20px;padding:20px 22px 22px;',
    'max-width:min(94vw,392px);width:100%;margin:auto;',
    'background:linear-gradient(160deg,#fffdf7,#fff3e2);color:#29392f;',
    'box-shadow:0 18px 50px rgba(122,74,36,.28);',
    'font:500 13px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;}',
    'dialog.donate-dialog::backdrop{background:rgba(43,56,39,.27);backdrop-filter:blur(2px);}',
    'dialog.donate-dialog .donate-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;}',
    'dialog.donate-dialog .donate-head h2{margin:0;font-size:16px;color:#7a4a24;display:flex;align-items:center;gap:6px;}',
    'dialog.donate-dialog .donate-head h2 svg{width:22px;height:22px;flex:none;}',
    'dialog.donate-dialog .donate-close{border:0;background:#f0f2ea;border-radius:50%;width:32px;height:32px;',
    'font:400 20px/1 system-ui,sans-serif;color:#6b745f;padding:0;cursor:pointer;box-shadow:none;}',
    'dialog.donate-dialog .donate-close:hover{background:#e5e8dc;transform:none;}',
    'dialog.donate-dialog .donate-body{display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;}',
    'dialog.donate-dialog .donate-lead{margin:0 0 12px;font-size:12.5px;line-height:1.6;color:#6b5a45;}',
    'dialog.donate-dialog .donate-qr-row{display:flex;gap:12px;width:100%;justify-content:center;}',
    'dialog.donate-dialog .donate-channel{margin:0;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px;}',
    'dialog.donate-dialog .donate-qr-box{width:100%;aspect-ratio:1/1;border-radius:14px;padding:5px;box-sizing:border-box;',
    'border:2px dashed #e6c69c;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;}',
    'dialog.donate-dialog .donate-qr-box img{width:100%;height:100%;object-fit:contain;display:block;}',
    'dialog.donate-dialog .donate-channel figcaption{font-size:12px;font-weight:650;color:#8a5a30;}',
    'dialog.donate-dialog .donate-paypal{display:block;width:100%;margin-top:12px;border-radius:14px;overflow:hidden;',
    'box-shadow:0 4px 14px rgba(0,74,143,.2);transition:transform .14s,box-shadow .14s;}',
    'dialog.donate-dialog .donate-paypal img{width:100%;height:auto;display:block;}',
    'dialog.donate-dialog .donate-paypal:hover{transform:translateY(-2px);box-shadow:0 7px 20px rgba(0,74,143,.26);}',
    'dialog.donate-dialog .donate-note{margin:12px 0 0;font-size:11.5px;color:#a08b73;}',
    '@media (max-width:480px){',
    'dialog.donate-dialog{padding:14px 16px 16px;border-radius:16px;}',
    'dialog.donate-dialog .donate-head{margin-bottom:6px;}',
    'dialog.donate-dialog .donate-head h2{font-size:14px;}',
    'dialog.donate-dialog .donate-lead{margin:0 0 8px;font-size:11.5px;line-height:1.4;}',
    'dialog.donate-dialog .donate-qr-row{gap:8px;}',
    'dialog.donate-dialog .donate-channel figcaption{font-size:10.5px;}',
    'dialog.donate-dialog .donate-note{margin:8px 0 0;font-size:10px;}}'
  ].join('');
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ==================== 奶茶图标 ==================== */
  var iconHost = document.createElement('div');
  iconHost.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  iconHost.innerHTML = '<svg aria-hidden="true" focusable="false"><symbol id="icon-milk-tea" viewBox="0 0 24 24">' +
    '<path d="M5.4 8.2h13.2l-1.15 11.6a1.2 1.2 0 0 1-1.2 1.05H7.75a1.2 1.2 0 0 1-1.2-1.05L5.4 8.2z" fill="#e8b878" stroke="#7a4520" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M6.3 10.9h11.4" stroke="#fff3df" stroke-width="1" opacity=".65"/>' +
    '<rect x="4.6" y="6.3" width="14.8" height="2.4" rx="1.2" fill="#fff3df" stroke="#7a4520" stroke-width="1.3"/>' +
    '<path d="M14.2 6.3 16.7 2" fill="none" stroke="#7a4520" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="9.3" cy="16.4" r="1.15" fill="#5d3018"/><circle cx="12.4" cy="17.6" r="1.15" fill="#5d3018"/><circle cx="15.2" cy="16.1" r="1.15" fill="#5d3018"/>' +
    '</symbol></svg>';
  document.body.appendChild(iconHost);

  var ICON = '<svg aria-hidden="true"><use href="#icon-milk-tea"/></svg>';

  /* ==================== 按钮 + 弹窗 ==================== */
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'milkTeaBtn';
  btn.innerHTML = ICON + ' <span data-donate="btn"></span>';
  document.body.appendChild(btn);
  document.body.classList.add('has-donate');

  var dlg = document.createElement('dialog');
  dlg.id = 'donateDialog';
  dlg.className = 'donate-dialog';
  dlg.innerHTML = [
    '<div class="donate-head">',
    '  <h2>' + ICON + ' <span data-donate="title"></span></h2>',
    '  <button type="button" class="donate-close" data-donate-close>×</button>',
    '</div>',
    '<div class="donate-body">',
    '  <p class="donate-lead" data-donate="lead"></p>',
    '  <div class="donate-qr-row">',
    '    <figure class="donate-channel">',
    '      <div class="donate-qr-box"><img src="' + IMG + 'donate-alipay.png" alt="Alipay"></div>',
    '      <figcaption data-donate="alipay"></figcaption>',
    '    </figure>',
    '    <figure class="donate-channel">',
    '      <div class="donate-qr-box"><img src="' + IMG + 'donate-wechat.png" alt="WeChat Pay"></div>',
    '      <figcaption data-donate="wechat"></figcaption>',
    '    </figure>',
    '  </div>',
    '  <a class="donate-paypal" href="' + PAYPAL_URL + '" target="_blank" rel="noopener noreferrer">',
    '    <img src="' + IMG + 'donate-paypal.png" alt="PayPal">',
    '  </a>',
    '  <p class="donate-note" data-donate="note"></p>',
    '</div>'
  ].join('');
  document.body.appendChild(dlg);

  /* ==================== 文案（跟随语言） ==================== */
  function renderText() {
    var map = {
      btn: 'donate.btn',
      title: 'donate.title',
      lead: 'donate.lead',
      alipay: 'donate.alipay',
      wechat: 'donate.wechat',
      note: 'donate.note'
    };
    Array.prototype.forEach.call(dlg.querySelectorAll('[data-donate]'), function (el) {
      var k = map[el.getAttribute('data-donate')];
      if (k) el.textContent = t(k);
    });
    btn.querySelector('[data-donate="btn"]').textContent = t('donate.btn');
    var titleTxt = t('donate.title');
    btn.title = titleTxt;
    btn.setAttribute('aria-label', titleTxt);
    dlg.setAttribute('aria-label', titleTxt);
    var closeBtn = dlg.querySelector('[data-donate-close]');
    if (closeBtn) { closeBtn.title = t('donate.close'); closeBtn.setAttribute('aria-label', t('donate.close')); }
    var pp = dlg.querySelector('.donate-paypal');
    if (pp) pp.setAttribute('aria-label', 'PayPal · ' + t('donate.btn'));
    /* PayPal 横幅按语言换图：中文用中文版，其它语言用英文版 */
    var ppImg = dlg.querySelector('.donate-paypal img');
    if (ppImg) {
      var lang = (window.I18N && window.I18N.lang) ? String(window.I18N.lang) : 'en';
      ppImg.src = IMG + (lang === 'zh' ? 'donate-paypal.png' : 'donate-paypal-en.png');
    }
  }
  renderText();
  if (window.I18N && typeof window.I18N.onChange === 'function') window.I18N.onChange(renderText);

  /* ==================== 交互 ==================== */
  btn.addEventListener('click', function () {
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');          /* 极老浏览器兜底 */
  });
  dlg.querySelector('[data-donate-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) dlg.close();          /* 点空白处关闭 */
  });

  /* 供外部调试 */
  window.__donate = { open: function () { dlg.showModal(); }, close: function () { dlg.close(); } };
})();