/* 投稿表单：Supabase 后端 + GitHub Issue 兜底
 *
 * 配置：把下面 SUPABASE_URL / SUPABASE_KEY 填成你自己项目的值即可启用表单。
 * 两个值都是「公开的 anon key」，可以安全地写在前端；真正的权限由数据库 RLS 控制。
 * 留空时表单自动隐藏，只显示 GitHub Issue 投稿入口。
 */
const SUPABASE_URL = 'https://jpyezlcdzsnfccjjwrup.supabase.co';                       // 例如 https://xxxx.supabase.co
const SUPABASE_KEY = 'sb_publishable_Y3AAnwxgn5BDH0tGGviB0Q_iYF0v_cJ';                       // anon public key
const TABLE = 'submissions';
const BUCKET = 'submissions';
const MAX_MB = 5;                              // 单张图上限

(function () {
  const form = document.getElementById('submit-form');
  if (!form) return;

  const notice = document.getElementById('submit-notice');
  const btn = document.getElementById('submit-btn');
  const statusEl = document.getElementById('submit-status');
  const fileInput = document.getElementById('submit-files');

  const enabled = !!(SUPABASE_URL && SUPABASE_KEY);

  function say(msg, kind) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'submit-status' + (kind ? ' ' + kind : '');
  }

  if (!enabled) {
    if (notice) notice.style.display = 'block';
    form.style.display = 'none';
    return;
  }
  if (notice) notice.style.display = 'none';

  function uid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  async function upload(file) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const path = `${new Date().toISOString().slice(0, 10)}/${uid()}.${ext}`;
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'x-upsert': 'false',
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });
    if (!r.ok) throw new Error('图片上传失败：' + (await r.text()).slice(0, 120));
    return path;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;

    const kind = form.querySelector('[name=kind]').value;
    const page = form.querySelector('[name=page]').value.trim();
    const body = form.querySelector('[name=body]').value.trim();

    if (body.length < 5) { say('内容太短啦，至少写 5 个字', 'err'); return; }

    const files = Array.from(fileInput.files || []);
    for (const f of files) {
      if (f.size > MAX_MB * 1024 * 1024) {
        say(`图片「${f.name}」超过 ${MAX_MB}MB，请压缩后再传`, 'err');
        return;
      }
    }

    btn.disabled = true;
    const paths = [];
    try {
      for (let i = 0; i < files.length; i++) {
        say(`正在上传图片 ${i + 1}/${files.length}…`);
        paths.push(await upload(files[i]));
      }
      say('正在提交…');
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + SUPABASE_KEY,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({ kind, page, body, files: paths }),
      });
      if (!res.ok) throw new Error((await res.text()).slice(0, 160));
      form.reset();
      say('投稿成功，感谢！我会尽快核对并更新到页面。', 'ok');
    } catch (err) {
      say('提交失败：' + err.message + '（也可以改用下方 GitHub Issue 投稿）', 'err');
    } finally {
      btn.disabled = false;
    }
  });
})();
