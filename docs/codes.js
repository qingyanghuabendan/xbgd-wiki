/* 兑换码过期处理：到期后标「已过期」并归入「已过期」栏
 * 兼容两种结构：
 *   .ev-code-grid > .ev-code-row   （首页面板）
 *   main > .ev-code-row            （兑换码页）
 */
(function () {
  if (typeof document === 'undefined') return;

  function expiredOf(row, now) {
    var cd = row.querySelector('.up-cd[data-end]');
    if (!cd) return false;
    var end = Date.parse(cd.getAttribute('data-end') || '');
    return !isNaN(end) && now >= end;
  }

  function newBox() {
    var box = document.createElement('div');
    box.className = 'ev-code-expired';
    var head = document.createElement('div');
    head.className = 'ev-expired-head';
    head.textContent = '已过期';
    var g = document.createElement('div');
    g.className = 'ev-code-grid';
    box.appendChild(head);
    box.appendChild(g);
    return box;
  }

  function tailBox(parent) {
    var boxes = parent.querySelectorAll('.ev-code-expired');
    return boxes.length ? boxes[boxes.length - 1] : null;
  }

  function sweep() {
    var now = Date.now();
    var rows = [].slice.call(document.querySelectorAll('.ev-code-row'));
    var byParent = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.parentNode && r.parentNode.closest && r.parentNode.closest('.ev-code-expired')) continue;
      if (r.classList.contains('is-expired')) continue;
      var p = r.parentNode;
      var slot = null;
      for (var k = 0; k < byParent.length; k++) {
        if (byParent[k].parent === p) { slot = byParent[k]; break; }
      }
      if (!slot) { slot = { parent: p, list: [] }; byParent.push(slot); }
      slot.list.push(r);
    }

    for (var s = 0; s < byParent.length; s++) {
      var parent = byParent[s].parent;
      var expired = byParent[s].list.filter(function (r) { return expiredOf(r, now); });
      if (!expired.length) continue;

      var box = tailBox(parent) || tailBox(parent.parentNode || parent);
      if (!box) {
        box = newBox();
        if (parent.classList && parent.classList.contains('ev-code-grid')) {
          parent.parentNode.insertBefore(box, parent.nextSibling);
        } else {
          parent.appendChild(box);
        }
      }
      var target = box.querySelector('.ev-code-grid') || box;

      for (var e = 0; e < expired.length; e++) {
        var row = expired[e];
        row.classList.add('is-expired');
        if (!row.querySelector('.ev-badge-over')) {
          var b = document.createElement('span');
          b.className = 'ev-badge-over';
          b.textContent = '已过期';
          row.appendChild(b);
        }
        target.appendChild(row);
      }
    }
  }

  function boot() {
    sweep();
    setInterval(sweep, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  if (typeof window !== 'undefined') window.__XBGD_CODES__ = { sweep: sweep };
})();
