/* 待审投稿页：Supabase Auth 登录后查看 / 审核投稿
 *
 * 需要（在 Supabase 里做一次）：
 *   1) Authentication → Users → Add user，建一个你的管理员邮箱+密码
 *   2) SQL Editor 跑：
 *        grant select, update on public.submissions to authenticated;
 *        drop policy if exists "admin can read" on submissions;
 *        create policy "admin can read" on submissions
 *          for select to authenticated using (true);
 *        drop policy if exists "admin can update" on submissions;
 *        create policy "admin can update" on submissions
 *          for update to authenticated using (true);
 *   3) Authentication → Providers → Email 保持开启（关掉 "Confirm email" 更省事）
 */

(function () {
  const SUPABASE_URL = 'https://jpyezlcdzsnfccjjwrup.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Y3AAnwxgn5BDH0tGGviB0Q_iYF0v_cJ';
  const TABLE = 'submissions';
  const BUCKET = 'submissions';
  const root = document.getElementById('admin-app');
  if (!root) return;

  const loginBox = document.getElementById('admin-login');
  const listBox = document.getElementById('admin-list');
  const statusEl = document.getElementById('admin-status');
  const emailEl = document.getElementById('admin-email');
  const passEl = document.getElementById('admin-password');

  let token = sessionStorage.getItem('xbgd_admin_token') || '';

  function say(msg, kind) {
    statusEl.textContent = msg || '';
    statusEl.className = 'submit-status ' + (kind || '');
  }


  function fmt(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  async function signUrl(path) {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${BUCKET}/${path}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 3600 }),
    });
    if (!r.ok) return '';
    const j = await r.json();
    return SUPABASE_URL + '/storage/v1' + j.signedURL;
  }

  async function render(rows) {
    if (!rows.length) {
      listBox.innerHTML = "<div class='adm-empty'>暂无待审投稿</div>";
      return;
    }
    const cards = [];
    for (const r of rows) {
      const imgs = [];
      for (const f of r.files || []) {
        const u = await signUrl(f);
        imgs.push(u
          ? `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="投稿图"></a>`
          : `<span class='adm-file'>${f}</span>`);
      }
      const badge = r.status === 'pending' ? '待审' : (r.status === 'done' ? '已采纳' : '未采纳');
      const cls = r.status === 'pending' ? 'pending' : (r.status === 'done' ? 'done' : 'rej');
      cards.push(`
        <article class='adm-card ${cls}'>
          <header>
            <span class='adm-kind'>${r.kind || '投稿'}</span>
            <span class='adm-page'>${r.page || '（未填页面）'}</span>
            <span class='adm-badge ${cls}'>${badge}</span>
            <time>${fmt(r.created_at)}</time>
          </header>
          <p class='adm-body'>${(r.body || '').replace(/</g, '&lt;')}</p>
          ${imgs.length ? `<div class='adm-imgs'>${imgs.join('')}</div>` : ''}
          <footer>
            ${r.status === 'pending' ? `
              <button class='adm-btn ok' data-id='${r.id}' data-st='done'>采纳</button>
              <button class='adm-btn no' data-id='${r.id}' data-st='rejected'>不采纳</button>` : ''}
            <span class='adm-id'>#${r.id}</span>
          </footer>
        </article>`);
    }
    listBox.innerHTML = cards.join('');
  }

  async function load() {
    say('加载中…');
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc&limit=50`, {
        headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token },
      });
    if (!r.ok) {
      say('读取失败：' + (await r.text()).slice(0, 140), 'err');
      return;
    }
    const rows = await r.json();
    say('');
    await render(rows);
  }

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-st]');
    if (!b) return;
    b.disabled = true;
    const id = b.getAttribute('data-id');
    const st = b.getAttribute('data-st');
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ status: st }),
    });
    if (r.ok) { await load(); } else { say('更新失败：' + (await r.text()).slice(0, 120), 'err'); b.disabled = false; }
  });

  const loginBtn = document.getElementById('admin-login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
      const email = (emailEl.value || '').trim();
      say('');
      const password = passEl.value || '';
      if (!email || !password) { say('请输入邮箱和密码', 'err'); return; }
      say('登录中…');
      const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const why = j.error_description || j.msg || j.message || ('HTTP ' + r.status);
        say('登录失败：' + why, 'err');
        return;
      }
      token = j.access_token;
      sessionStorage.setItem('xbgd_admin_token', token);
      showApp();
      await load();
    });
  }


  const logoutBtn = document.getElementById('admin-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      token = '';
      sessionStorage.removeItem('xbgd_admin_token');
      listBox.innerHTML = '';
      loginBox.style.display = 'block';
      document.getElementById('admin-bar').style.display = 'none';
      say('');
    });
  }

  function showApp() {
    loginBox.style.display = 'none';
    document.getElementById('admin-bar').style.display = 'flex';
    listBox.style.display = 'block';
  }

  if (token) { showApp(); load(); }
})();
