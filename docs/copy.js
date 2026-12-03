/* 兑换码一键复制
 * <button class="ev-copy" data-copy="XBGD1204">复制</button>
 * 点击复制，按钮短暂变「已复制」；不支持 Clipboard API 时回退到 execCommand。
 */
(function () {
  if (typeof document === 'undefined') return;

  function fallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function done(btn, ok) {
    var old = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', old);
    btn.textContent = ok ? '\u5df2\u590d\u5236' : '\u590d\u5236\u5931\u8d25';
    btn.classList.add(ok ? 'copied' : 'copy-fail');
    setTimeout(function () {
      btn.textContent = old;
      btn.classList.remove('copied', 'copy-fail');
    }, 1400);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var btn = t && t.closest ? t.closest('.ev-copy') : null;
    if (!btn) return;
    ev.preventDefault();
    var text = btn.getAttribute('data-copy') || '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(btn, true); },
        function () { done(btn, fallback(text)); });
    } else {
      done(btn, fallback(text));
    }
  });
})();
