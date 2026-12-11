/* 本期 UP 卡池倒计时
 * 元素：<div class="up-cd" data-start="ISO" data-end="ISO">
 *   未开启 → 「距开启还有 X天X小时X分钟X秒」
 *   进行中 → 「距离卡池结束还有 X天X小时X分钟X秒」
 *   已结束 → 「卡池已结束」
 */
(function () {
  if (typeof document === 'undefined') return;

  function two(n) { return n < 10 ? '0' + n : '' + n; }

  function human(ms) {
    var s = Math.floor(ms / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return d + '天' + two(h) + '小时' + two(m) + '分钟' + two(s) + '秒';
  }

  function tick() {
    var els = document.querySelectorAll('.up-cd');
    var now = Date.now();
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList.contains('cd-open')) continue;
      var end = Date.parse(el.getAttribute('data-end') || '');
      if (isNaN(end)) continue;
      var start = Date.parse(el.getAttribute('data-start') || '');

      el.classList.remove('cd-wait', 'cd-over', 'cd-on');
      if (!isNaN(start) && now < start) {
        el.textContent = '距离活动开启还有 ' + human(start - now);
        el.classList.add('cd-wait');
      } else if (now >= end) {
        var _k = el.getAttribute('data-kind') || 'banner';
        el.textContent = _k === 'code' ? '兑换码已过期'
          : (_k === 'event' ? '活动已结束' : '卡池已结束');
        el.classList.add('cd-over');
      } else {
        var kind = el.getAttribute('data-kind') || 'banner';
        var label = kind === 'code'
          ? '距离兑换码过期还有 '
          : (kind === 'event' ? '距离活动结束还有 ' : '距离卡池结束还有 ');
        el.textContent = label + human(end - now);
        el.classList.add('cd-on');
      }
    }
  }

  function boot() {
    tick();
    setInterval(tick, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  if (typeof window !== 'undefined') window.__XBGD_COUNTDOWN__ = { tick: tick };
})();
