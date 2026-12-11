/* 首页活动日历：月历 + 点击日期看当天活动 */
(function () {
  const box = document.getElementById('home-cal');
  if (!box) return;

  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  const CLS = {
    沐雪季重点内容: 'muxue', 春节重点活动: 'spring',
    节日活动: 'fest', 其他活动: 'other', 星海唤舟: 'sea',
  };

  let events = [];
  let cur = new Date();                       // 当前显示月份
  let selected = null;                        // 选中日期 yyyy-mm-dd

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

  function eventsOn(d) {
    const k = key(d);
    return events.filter((e) => e.start <= k && k <= e.end);
  }

  function render() {
    const y = cur.getFullYear(), m = cur.getMonth();
    const first = new Date(y, m, 1);
    const offset = first.getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const today = new Date();
    const todayKey = key(today);

    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<span class="hcal-cell is-out"></span>';
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const evs = eventsOn(date);
      const k = key(date);
      const cls = ['hcal-cell'];
      if (evs.length) cls.push('has-ev');
      if (k === todayKey) cls.push('is-today');
      if (k === selected) cls.push('is-sel');
      const dots = [...new Set(evs.map((e) => CLS[e.cat] || 'other'))]
        .map((c) => `<i class="hcal-dot hcal-${c}"></i>`).join('');
      cells += `<span class="${cls.join(' ')}" data-day="${k}">`
        + `<b>${d}</b><span class="hcal-dots">${dots}</span></span>`;
    }
    const pad = (7 - ((offset + days) % 7)) % 7;
    for (let i = 0; i < pad; i++) cells += '<span class="hcal-cell is-out"></span>';

    const sel = selected ? parse(selected) : null;
    const selEvents = sel ? eventsOn(sel) : [];
    const list = sel
      ? (selEvents.length
        ? selEvents.map((e) => `<div class="hcal-li"><i class="hcal-dot hcal-${CLS[e.cat] || 'other'}"></i>`
          + `<span class="hcal-li-date">${fmtRange(e.start, e.end)}</span>`
          + `<span class="hcal-li-name">${e.name}</span></div>`).join('')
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
      + `<div class="hcal-sel">${sel ? sel.getMonth() + 1 + '月' + sel.getDate() + '日' : ''}</div>`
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
      cur = new Date();
      selected = key(new Date());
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
    .then((d) => {
      events = (d.events || []).slice();
      const t = new Date();
      const todayEvents = eventsOn(t);
      // 今天有活动就默认选中今天，否则选本月第一个有活动的日子
      if (todayEvents.length) {
        selected = key(t);
      } else {
        const y = t.getFullYear(), m = t.getMonth();
        const days = new Date(y, m + 1, 0).getDate();
        for (let dd = 1; dd <= days; dd++) {
          const dt = new Date(y, m, dd);
          if (eventsOn(dt).length) { selected = key(dt); break; }
        }
      }
    })
    .catch(() => { events = []; })
    .finally(render);
})();
