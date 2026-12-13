/* 首页活动日历：月历 + 点击日期看当天活动
 * 标记：绿框=有活动即将开始，红框=有活动即将结束（7 天内）
 */
(function () {
  const box = document.getElementById('home-cal');
  if (!box) return;

  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  const CLS = {
    沐雪季重点内容: 'muxue', 春节重点活动: 'spring',
    节日活动: 'fest', 其他活动: 'other', 星海唤舟: 'sea',
  };
  const SOON_DAYS = 7;          // 「即将」判定：7 天内

  let events = [];
  let cur = new Date();
  let selected = null;          // 不默认选中任何日期

  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const fmtRange = (a, b) => {
    const s = parse(a), e = parse(b);
    const f = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
    return a === b ? f(s) : `${f(s)} - ${f(e)}`;
  };
  const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

  function eventsOn(d) {
    const k = key(d);
    return events.filter((e) => e.start <= k && k <= e.end);
  }

  function badgeOf(e, todayKey) {
    if (e.start > todayKey) {
      const n = dayDiff(todayKey, e.start);
      if (n <= SOON_DAYS) return `<span class="hcal-badge start">${n === 0 ? '今天' : n + ' 天后开始'}</span>`;
      return '<span class="hcal-badge soon">未开始</span>';
    }
    if (e.end < todayKey) return '<span class="hcal-badge over">已结束</span>';
    const left = dayDiff(todayKey, e.end);
    if (left <= SOON_DAYS) return `<span class="hcal-badge end">剩 ${left} 天</span>`;
    return '<span class="hcal-badge ing">进行中</span>';
  }

  function render() {
    const y = cur.getFullYear(), m = cur.getMonth();
    const first = new Date(y, m, 1);
    const offset = first.getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const todayKey = key(new Date());

    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<span class="hcal-cell is-out"></span>';
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const k = key(date);
      const evs = eventsOn(date);
      const cls = ['hcal-cell'];
      if (evs.length) cls.push('has-ev');
      if (k === todayKey) cls.push('is-today');
      if (k === selected) cls.push('is-sel');
      // 即将开始 / 即将结束
      const startsSoon = evs.some((e) => e.start === k && dayDiff(todayKey, k) >= 0
        && dayDiff(todayKey, k) <= SOON_DAYS);
      const endsSoon = evs.some((e) => e.end === k && dayDiff(k, todayKey) >= 0
        && dayDiff(k, todayKey) <= SOON_DAYS);
      if (startsSoon) cls.push('is-start');
      if (endsSoon) cls.push('is-end');
      const dots = [...new Set(evs.map((e) => CLS[e.cat] || 'other'))]
        .map((c) => `<i class="hcal-dot hcal-${c}"></i>`).join('');
      cells += `<span class="${cls.join(' ')}" data-day="${k}">`
        + `<b>${d}</b><span class="hcal-dots">${dots}</span></span>`;
    }
    const padN = (7 - ((offset + days) % 7)) % 7;
    for (let i = 0; i < padN; i++) cells += '<span class="hcal-cell is-out"></span>';

    const sel = selected ? parse(selected) : null;
    const selEvents = sel ? eventsOn(sel) : [];
    const list = sel
      ? (selEvents.length
        ? selEvents.map((e) => `<div class="hcal-li">`
          + `<i class="hcal-dot hcal-${CLS[e.cat] || 'other'}"></i>`
          + `<span class="hcal-li-date">${fmtRange(e.start, e.end)}</span>`
          + `<span class="hcal-li-name">${e.name}</span>`
          + `${badgeOf(e, todayKey)}</div>`).join('')
        : '<div class="hcal-empty">这天没有活动</div>')
      : '<div class="hcal-empty">点日期查看当天活动</div>';

    box.innerHTML =
      `<div class="hcal-top">`
      + `<button type="button" class="hcal-nav" data-step="-1">‹</button>`
      + `<span class="hcal-title">${y}年${m + 1}月</span>`
      + `<button type="button" class="hcal-nav" data-step="1">›</button>`
      + `<button type="button" class="hcal-today">今天</button>`
      + `</div>`
      + `<div class="hcal-week">${WEEK.map((w) => `<span>${w}</span>`).join('')}</div>`
      + `<div class="hcal-grid">${cells}</div>`
      + `<div class="hcal-legend">`
      + `<span class="hcal-lg start">即将开始</span>`
      + `<span class="hcal-lg end">即将结束</span></div>`
      + `<div class="hcal-sel">${sel ? sel.getMonth() + 1 + '月' + sel.getDate() + '日' : '选择日期'}</div>`
      + `<div class="hcal-list">${list}</div>`;
  }

  box.addEventListener('click', (e) => {
    const nav = e.target.closest('.hcal-nav');
    if (nav) {
      cur = new Date(cur.getFullYear(), cur.getMonth() + Number(nav.dataset.step), 1);
      render();
      return;
    }
    if (e.target.closest('.hcal-today')) {
      const now = new Date();
      cur = new Date(now.getFullYear(), now.getMonth(), 1);
      selected = key(now);        // 选中今天，直接展示当天活动
      render();
      return;
    }
    const cell = e.target.closest('.hcal-cell');
    if (cell && cell.dataset.day) {
      selected = cell.dataset.day;
      render();
    }
  });

  fetch('assets/calendar.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no data'))))
    .then((d) => { events = (d.events || []).slice(); })
    .catch(() => { events = []; })
    .finally(() => {
      if (!selected) selected = key(new Date());   // 打开页面即选中今天
      render();
    });
})();
