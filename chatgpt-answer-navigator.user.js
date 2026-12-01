// ==UserScript==
// @name         ChatGPT 回答导航
// @namespace    local.chatgpt.answer.navigator
// @version      1.1.0
// @description  跳转已加载的助手回答
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(() => {
  'use strict';
  const id = 'answer-navigator-local';
  if (document.getElementById(id)) return;
  const host = document.createElement('div');
  host.id = id;
  Object.assign(host.style, {position:'fixed',right:'12px',top:'45%',zIndex:'2147483647'});
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = '<style>:host{font:13px system-ui;color-scheme:light dark}.panel{display:flex;flex-direction:column;gap:4px;text-align:center;padding:6px;border:1px solid #888;border-radius:10px;background:#fff;color:#222;box-shadow:0 2px 12px #0004}button{width:42px;height:34px;font-size:20px;border:0;border-radius:6px;cursor:pointer;background:#eee;color:#222}@media(prefers-color-scheme:dark){.panel{background:#292929;color:white}button{background:#444;color:white}}</style><div class="panel"><button id="up" title="上一处回答开头（Option + ↑）">↑</button><span id="status">寻找中</span><button id="down" title="下一条回答（Option + ↓）">↓</button></div>';
  const status = root.querySelector('#status');
  const themeStyle = document.createElement('style');
  themeStyle.textContent = ':host([data-theme="light"]) .panel{background:#fff;color:#222}:host([data-theme="light"]) button{background:#eee;color:#222}:host([data-theme="dark"]) .panel{background:#292929;color:#fff}:host([data-theme="dark"]) button{background:#444;color:#fff}';
  root.appendChild(themeStyle);
  function updateTheme() {
    let el = document.elementFromPoint(innerWidth * 0.55, innerHeight * 0.5);
    while (el && el !== document.documentElement) {
      const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (c && c.length >= 3 && (c.length < 4 || Number(c[3]) > 0.9)) {
        host.dataset.theme = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 128) ? 'dark' : 'light';
        return;
      }
      el = el.parentElement;
    }
    host.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  setInterval(updateTheme, 1000);
  updateTheme();setInterval(updateTheme, 100);
  function answers() {
    const roles = [...document.querySelectorAll('[data-message-author-role="assistant"]')];
    const headings = [...document.querySelectorAll('h4[data-conversation-role="assistant"]')];
    const nodes = roles.length ? roles : headings.map(h => h.parentElement);
    return nodes.filter(el => el && !el.closest('[hidden],[aria-hidden="true"]') && el.getClientRects().length);
  }
  function update() {
    if (!host.isConnected && document.documentElement) document.documentElement.appendChild(host);
    const list = answers();
    if (!list.length) { status.textContent = '未找到'; return; }
    let current = 0;
    list.forEach((el,i) => { if (el.getBoundingClientRect().top <= 150) current = i + 1; });
    status.textContent = current + ' / ' + list.length;
    status.title = '当前所在位置 / 已加载的回答数';
  }
  function jump(dir) {
    const list = answers();
    const target = dir < 0 ? [...list].reverse().find(el => el.getBoundingClientRect().top < 68) : list.find(el => el.getBoundingClientRect().top > 160);
    if (!target) { update(); return; }
    target.scrollIntoView({block:'start',behavior:'instant'});
    let p = target.parentElement;
    while (p && !(/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight)) p = p.parentElement;
    (p || window).scrollBy({top:-80,behavior:'instant'});
    update();
  }
  root.querySelector('#up').onclick = () => jump(-1);
  root.querySelector('#down').onclick = () => jump(1);
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing || !['ArrowUp','ArrowDown'].includes(e.key)) return;
    if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
    if (!answers().length) return;
    e.preventDefault(); jump(e.key === 'ArrowUp' ? -1 : 1);
  });
  document.addEventListener('scroll', update, true);
  setInterval(update, 2000);
  update();
  themeStyle.textContent += ':host{font-size:11px}.panel{padding:4px;gap:3px;border-radius:8px}button{width:32px;height:27px;font-size:16px;border-radius:5px}';
  themeStyle.textContent += ':host .panel{border-radius:18px;gap:0;padding:3px;box-shadow:0 2px 8px #0002}:host([data-theme="light"]) .panel{background:#fff;color:#5d5d5d;border-color:#e3e3e3}:host([data-theme="dark"]) .panel{background:#212121;color:#b4b4b4;border-color:#424242}:host([data-theme]) button{display:flex;align-items:center;justify-content:center;border-radius:50%;background:transparent;color:inherit;transition:background-color .12s}:host([data-theme="light"]) button:hover{background:#ededed}:host([data-theme="dark"]) button:hover{background:#3a3a3a}button:focus-visible{outline:2px solid #888;outline-offset:-2px}#status{font-size:10px;line-height:16px;font-variant-numeric:tabular-nums}';
  for (const [id, path, label] of [['up','m6 14 6-6 6 6','上一条回答'],['down','m6 10 6 6 6-6','下一条回答']]) {
    const button = root.getElementById(id);
    button.setAttribute('aria-label', label);
    button.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  themeStyle.textContent += ':host([data-theme]) button{transition:background-color .18s ease,transform .15s ease,color .18s ease;outline:none}:host([data-theme="light"]) button:hover{background:rgba(0,0,0,.045);color:#222}:host([data-theme="dark"]) button:hover{background:rgba(255,255,255,.07);color:#fff}:host([data-theme="light"]) button:active{background:rgba(0,0,0,.12);transform:scale(.9)}:host([data-theme="dark"]) button:active{background:rgba(255,255,255,.16);transform:scale(.9)}:host button:focus-visible{outline:2px solid #0a84ff;outline-offset:-2px}@media (prefers-reduced-motion:reduce){:host([data-theme]) button{transition:none}}';
  root.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) button.querySelector('svg').animate([{transform:'scale(1)'},{transform:'scale(.78)',offset:.35},{transform:'scale(1)'}], {duration:220,easing:'ease-out'});
  }));
  themeStyle.textContent += ':host([data-theme="dark"]) button:hover{background-color:#555b62 !important;color:#fff !important}:host([data-theme="dark"]) button:active{background-color:#707880 !important}';
  themeStyle.textContent += ':host .panel{align-items:center}:host([data-theme]) button{width:28px;height:28px;min-width:28px;min-height:28px;box-sizing:border-box;padding:0;border-radius:50%;flex:none}';
})();