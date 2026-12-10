/* 好星友市集 —— 菜市/商店看板
 * 数据来源：assets/market.json（维护者按官方页面截图更新）
 */
(function () {
  const root = document.getElementById('mkt-app');
  if (!root) return;

  const UID_KEY = 'xbgd_mkt_uid';
  const PALETTE = ['#e8efcd', '#f3e2c6', '#f2d9d3', '#dbe7f3', '#eee0f0', '#e3efd9'];
  const TEXT = ['#5c6b28', '#8a6a2f', '#a4553f', '#3f5f80', '#7a4f7d', '#4e6b39'];

  const state = {
    uid: localStorage.getItem(UID_KEY) || '',
    starCode: '',
    panel: 'market',
    filtersOpen: false,
    keyword: '',
    order: 'high',
    market: [],
    shop: [],
    mine: [
      { name: '小麦', price: 9 },
      { name: '水稻', price: 11 },
      { name: '辣椒', price: 17 },
    ],
    updated: '',
  };

  const el = (id) => document.getElementById(id);

  function colorOf(name) {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.codePointAt(0)) % 997;
    return h % PALETTE.length;
  }

  function sortRows(rows) {
    return rows.slice().sort((a, b) => (
      state.order === 'high' ? b.price - a.price : a.price - b.price
    ));
  }

  function currentRows() {
    const base = state.panel === 'shop' ? state.shop : state.market;
    const kw = state.keyword.trim();
    return sortRows(base.filter((r) => !kw || r.name.includes(kw)));
  }

  function nextSix() {
    const now = new Date();
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    return t;
  }

  function fmtLeft(ms) {
    if (ms <= 0) return '00:00:00';
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return `${p(h)}:${p(m)}:${p(ss)}`;
  }

  function tick() {
    const left = nextSix() - new Date();
    document.querySelectorAll('.mkt-left').forEach((n) => { n.textContent = fmtLeft(left); });
  }

  function entryHtml(r) {
    const i = colorOf(r.name);
    const ico = (r.name || '?').slice(0, 1);
    const badge = r.star ? '<small>有星空码</small>' : '';
    return '<div class="mkt-entry">'
      + `<span class="mkt-ico" style="background:${PALETTE[i]};color:${TEXT[i]}">${ico}</span>`
      + '<span class="mkt-info">'
      + `<span class="mkt-uid">UID: ${r.uid}</span>`
      + `<span class="mkt-name">${r.name}</span>`
      + '</span>'
      + `<span class="mkt-price"><i class="mkt-coin"></i>${r.price}</span>`
      + `<button class="mkt-copybtn" data-uid="${r.uid}" data-name="${r.name}" `
      + `data-price="${r.price}">复制${badge}</button>`
      + '</div>';
  }

  function listHtml(rows) {
    return rows.map(entryHtml).join('')
      || '<div class="mkt-empty">没有匹配的作物</div>';
  }

  function render() {
    el('mkt-uid').textContent = state.uid || '未登录';
    el('mkt-copy').disabled = !state.uid;
    el('mkt-copy').title = state.uid ? '' : '登录后可复制 UID';

    el('mkt-market-grid').innerHTML = listHtml(sortRows(state.market.filter(
      (r) => !state.keyword.trim() || r.name.includes(state.keyword.trim()))));
    el('mkt-shop-grid').innerHTML = listHtml(sortRows(state.shop.filter(
      (r) => !state.keyword.trim() || r.name.includes(state.keyword.trim()))));

    el('mkt-market-grid').classList.toggle('is-hidden', state.panel !== 'market');
    el('mkt-shop-grid').classList.toggle('is-hidden', state.panel !== 'shop');
    el('mkt-tab-market').classList.toggle('is-on', state.panel === 'market');
    el('mkt-tab-shop').classList.toggle('is-on', state.panel === 'shop');

    el('mkt-sort-high').classList.toggle('is-on', state.order === 'high');
    el('mkt-sort-low').classList.toggle('is-on', state.order === 'low');
    el('mkt-filters').classList.toggle('is-hidden', !state.filtersOpen);
    el('mkt-keyword').value = state.keyword;
    tick();
  }

  // 单条复制
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.mkt-copybtn');
    if (!b) return;
    const text = `${b.dataset.uid} ${b.dataset.name} ${b.dataset.price}`;
    navigator.clipboard?.writeText(text);
    el('mkt-tip').textContent = '已复制：' + text;
  });

  // 分享弹窗
  function deadlineText() {
    const now = new Date();
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    const p = (n) => String(n).padStart(2, '0');
    return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} `
      + `${p(t.getHours())}:${p(t.getMinutes())}:00 前`;
  }

  function ownHtml(r) {
    const i = colorOf(r.name);
    const ico = (r.name || '?').slice(0, 1);
    return '<div class="mkt-entry mkt-own">'
      + `<span class="mkt-ico" style="background:${PALETTE[i]};color:${TEXT[i]}">${ico}</span>`
      + `<span class="mkt-info"><span class="mkt-name">${r.name}</span></span>`
      + `<span class="mkt-price"><i class="mkt-coin"></i>${r.price}</span>`
      + '</div>';
  }

  el('mkt-share').addEventListener('click', () => {
    if (!state.uid) {
      el('mkt-tip').textContent = '请先登录，登录后即可分享你今日菜市的作物与价格';
      return;
    }
    el('mkt-modal-list').innerHTML = state.mine.map(ownHtml).join('')
      || '<div class="mkt-empty">你今天还没有可分享的报价</div>';
    el('mkt-deadline').textContent = deadlineText();
    el('mkt-modal').classList.remove('is-hidden');
  });
  const closeShare = () => el('mkt-modal').classList.add('is-hidden');
  el('mkt-modal-x').addEventListener('click', closeShare);
  el('mkt-cancel').addEventListener('click', closeShare);
  el('mkt-modal').addEventListener('click', (e) => {
    if (e.target === el('mkt-modal')) closeShare();
  });
  el('mkt-publish').addEventListener('click', () => {
    const items = state.mine.map((r) => `${r.name} ${r.price}`).join('，');
    const text = `UID: ${state.uid} 今日菜市：${items}`;
    navigator.clipboard?.writeText(text);
    closeShare();
    el('mkt-tip').textContent = '已复制分享内容：' + text;
  });

  // UID 复制
  el('mkt-copy').addEventListener('click', () => {
    if (state.starCode) {
      el('mkt-copy-menu').classList.toggle('is-hidden');
    } else {
      navigator.clipboard?.writeText(state.uid);
      el('mkt-tip').textContent = '已复制 UID：' + state.uid;
    }
  });
  el('mkt-copy-uid').addEventListener('click', () => {
    navigator.clipboard?.writeText(state.uid);
    el('mkt-copy-menu').classList.add('is-hidden');
    el('mkt-tip').textContent = '已复制 UID：' + state.uid;
  });
  el('mkt-copy-star').addEventListener('click', () => {
    navigator.clipboard?.writeText(state.starCode);
    el('mkt-copy-menu').classList.add('is-hidden');
    el('mkt-tip').textContent = '已复制星空码：' + state.starCode;
  });

  el('mkt-filter-btn').addEventListener('click', () => {
    state.filtersOpen = !state.filtersOpen;
    render();
  });
  el('mkt-keyword').addEventListener('input', (e) => {
    state.keyword = e.target.value;
    render();
  });
  el('mkt-sort-high').addEventListener('click', () => { state.order = 'high'; render(); });
  el('mkt-sort-low').addEventListener('click', () => { state.order = 'low'; render(); });
  el('mkt-refresh').addEventListener('click', () => {
    const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);
    state.market = shuffle(state.market);
    state.shop = shuffle(state.shop);
    render();
    el('mkt-tip').textContent = '已换一批';
  });
  el('mkt-tab-market').addEventListener('click', () => { state.panel = 'market'; render(); });
  el('mkt-tab-shop').addEventListener('click', () => {
    el('mkt-tip').textContent = '今日商店看板还在整理中，先看菜市吧';
  });

  document.querySelectorAll('.mkt-help').forEach((btn) => {
    btn.addEventListener('click', () => {
      el('mkt-tip').textContent = btn.getAttribute('data-tip') || '';
    });
  });
  el('mkt-login').addEventListener('click', () => {
    el('mkt-login-note').classList.remove('is-hidden');
    const a = document.querySelector(".market-open a");
    if (a && a.href) window.open(a.href, '_blank', 'noopener');
  });

  function fallback() {
    state.market = [
      { uid: '100444898', name: '辣椒', price: 17, star: true },
      { uid: '102181798', name: '水稻', price: 14, star: false },
      { uid: '100200602', name: '水稻', price: 13, star: false },
      { uid: '103515347', name: '小麦', price: 8, star: true },
    ];
    state.shop = [
      { uid: '—', name: '红木', price: 120, star: false },
      { uid: '—', name: '石英', price: 88, star: false },
    ];
  }

  fetch('assets/market.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no data'))))
    .then((d) => {
      state.market = (d.market || []).map((x) => ({ ...x }));
      state.shop = (d.shop || []).map((x) => ({ ...x }));
      state.updated = d.updated || '';
      if (state.updated) el('mkt-tip').textContent = '数据更新于 ' + state.updated;
    })
    .catch(fallback)
    .finally(() => {
      if (!state.market.length) fallback();
      render();
      setInterval(tick, 1000);
    });
})();
