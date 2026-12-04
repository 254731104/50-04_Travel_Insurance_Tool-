/* Travel Insure interactions: quote matrix, recommendation, claim simulator. */
(function () {
  'use strict';
  var D = window.INS_DATA;
  if (!D) return;
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function checkedAll(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (n) { return n.checked; }).map(function (n) { return n.value; });
  }
  function val(sel, fallback) { var n = document.querySelector(sel); return n ? n.value : fallback; }
  function download(name, rows, headers) {
    var lines = [headers.join(',')].concat(rows.map(function (r) {
      return r.map(function (v) { var s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',');
    }));
    var blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function profile() {
    return { days: Math.max(1, Number(val('[data-days]', '7')) || 7),
      destination: val('[data-destination]', 'FR'), travellers: Math.max(1, Number(val('[data-travellers]', '1')) || 1),
      age: Number(val('[data-age]', '30')) || 30, purpose: val('[data-purpose]', 'leisure'),
      coverage: checkedAll('[data-coverage]'), budget: val('[data-budget]', ''), sort: val('[data-sort]', 'price') };
  }
  function initQuotes() {
    var wrap = document.querySelector('[data-quotes]');
    if (!wrap) return;
    var body = wrap.querySelector('[data-quote-body]');
    var count = wrap.querySelector('[data-quote-count]');
    function render() {
      var p = profile();
      var rows = D.quotes(p);
      body.innerHTML = '';
      rows.forEach(function (q) {
        var tr = document.createElement('tr');
        tr.className = 'border-b border-slate-100 dark:border-slate-700';
        tr.innerHTML = '<td class="py-3 px-2 font-semibold">' + q.plan.name + '</td>' +
          '<td class="py-3 px-2 text-right font-bold text-brand">' + money(q.price) + '</td>' +
          '<td class="py-3 px-2 text-right">' + money(q.perDay) + '</td>' +
          '<td class="py-3 px-2 text-right">' + money(q.plan.medical) + '</td>' +
          '<td class="py-3 px-2 text-right">' + money(q.plan.deductible) + '</td>' +
          '<td class="py-3 px-2 text-right">' + q.score + '</td>' +
          '<td class="py-3 px-2 text-xs">' + (q.missing.length ? q.missing.join(', ') : 'All selected') +
          (q.eligible ? '' : ' · exceeds ' + q.plan.maxDays + ' days') + '</td>' +
          '<td class="py-3 px-2 text-right"><a class="text-brand hover:underline" target="_blank" rel="noopener nofollow" href="' + q.plan.url + '">Visit</a></td>';
        body.appendChild(tr);
      });
      if (count) count.textContent = rows.length + ' plans · editorial estimates, reviewed 2026-01';
      var btn = wrap.querySelector('[data-quote-csv]');
      if (btn && !btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', function () {
          download('travel-insurance-quotes.csv', rows.map(function (q) {
            return [q.plan.name, q.price, q.perDay, q.plan.medical, q.plan.deductible, q.score];
          }), ['Plan', 'Total', 'Per day', 'Medical limit', 'Deductible', 'Match score']);
        });
      }
    }
    wrap.addEventListener('input', render);
    wrap.addEventListener('change', render);
    render();
  }
  function initRecommend() {
    var wrap = document.querySelector('[data-recommend]');
    if (!wrap) return;
    var out = wrap.querySelector('[data-recommend-body]');
    function render() {
      var rows = D.recommend(profile());
      out.innerHTML = '';
      rows.slice(0, 3).forEach(function (r, i) {
        var card = document.createElement('div');
        card.className = 'rounded-xl border border-slate-200 dark:border-slate-700 p-5';
        var h = document.createElement('h3'); h.className = 'font-bold mb-1'; h.textContent = (i + 1) + '. ' + r.plan;
        var s = document.createElement('p'); s.className = 'text-sm text-brand font-semibold'; s.textContent = r.score + '% match · ' + money(r.price);
        var ul = document.createElement('ul'); ul.className = 'list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 mt-2';
        r.reasons.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
        card.appendChild(h); card.appendChild(s); card.appendChild(ul);
        out.appendChild(card);
      });
    }
    wrap.addEventListener('input', render);
    wrap.addEventListener('change', render);
    render();
  }
  function initClaim() {
    var wrap = document.querySelector('[data-claim]');
    if (!wrap) return;
    var body = wrap.querySelector('[data-claim-body]');
    function render() {
      var type = val('[data-claim-type]', 'medical');
      var amount = Math.max(0, Number(val('[data-claim-amount]', '1000')) || 0);
      body.innerHTML = '';
      D.PLANS.forEach(function (p) {
        var r = D.claim(p.code, type, amount);
        var tr = document.createElement('tr');
        tr.className = 'border-b border-slate-100 dark:border-slate-700';
        tr.innerHTML = '<td class="py-3 px-2 font-semibold">' + r.plan + '</td>' +
          '<td class="py-3 px-2 text-right">' + money(r.cap) + '</td>' +
          '<td class="py-3 px-2 text-right">' + money(r.deductible) + '</td>' +
          '<td class="py-3 px-2 text-right font-bold text-brand">' + money(r.reimbursed) + '</td>';
        body.appendChild(tr);
      });
    }
    wrap.addEventListener('input', render);
    wrap.addEventListener('change', render);
    render();
  }
  function init() { initQuotes(); initRecommend(); initClaim(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
