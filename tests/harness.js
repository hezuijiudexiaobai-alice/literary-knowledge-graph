/* 文学知识图谱 · 极简测试框架（浏览器内运行，不依赖任何库） */
(function (L) {
  'use strict';

  var T = L.test = { cases: [], results: [], only: null, consoleErrors: [] };

  // 记录页面抛出的错误（带调用栈），随测试结果一起打印
  (function hookConsole() {
    var orig = console.error;
    console.error = function () {
      var parts = Array.prototype.map.call(arguments, function (a) { return a && a.stack ? a.stack : (a && a.message) || String(a); });
      T.consoleErrors.push(parts.join(' '));
      window.__lkgErrors = T.consoleErrors;
      if (orig) orig.apply(console, arguments);
    };
    window.addEventListener('error', function (e) {
      T.consoleErrors.push('Uncaught: ' + e.message + '\n' + (e.error && e.error.stack ? e.error.stack : ''));
      window.__lkgErrors = T.consoleErrors;
    });
  })();

  function show(x) {
    if (x === null) return 'null';
    if (x === undefined) return 'undefined';
    if (Array.isArray(x)) return '[' + x.map(show).join(', ') + ']';
    if (typeof x === 'object') {
      try { return JSON.stringify(x); } catch (e) { return String(x); }
    }
    return String(x);
  }
  T.show = show;

  T.test = function (name, fn) { T.cases.push({ name: name, fn: fn }); };
  T.eq = function (actual, expected, what) {
    var a = show(actual), b = show(expected);
    if (a !== b) throw new Error((what ? what + '：' : '') + '期望 ' + b + '，实际 ' + a);
  };
  T.ok = function (value, what) { if (!value) throw new Error(what || '期望为真'); };
  T.near = function (actual, expected, tol, what) {
    if (Math.abs(actual - expected) > (tol || 1e-6)) throw new Error((what ? what + '：' : '') + '期望约 ' + expected + '，实际 ' + actual);
  };
  T.throws = function (fn, what) {
    try { fn(); } catch (e) { return e; }
    throw new Error(what || '期望抛出错误');
  };

  // 依次执行；用例可以返回 Promise（需要等待防抖、动画等异步过程时）
  T.run = function () {
    var out = document.getElementById('out');
    var lines = [];
    out.textContent = '正在运行……';
    return (async function () {
      for (var i = 0; i < T.cases.length; i++) {
        var c = T.cases[i];
        var t0 = performance.now();
        try {
          await c.fn();
          var ms = Math.round(performance.now() - t0);
          T.results.push({ name: c.name, ok: true, ms: ms });
          lines.push('PASS  ' + c.name + ' (' + ms + 'ms)');
        } catch (e) {
          T.results.push({ name: c.name, ok: false, error: (e && e.stack) || String(e) });
          lines.push('FAIL  ' + c.name + '\n      ' + String((e && e.message) || e).split('\n').join('\n      '));
        }
      }
      var failed = T.results.filter(function (r) { return !r.ok; }).length;
      var head = (failed ? 'FAILED' : 'PASSED') + ' ' + (T.results.length - failed) + '/' + T.results.length;
      lines.unshift('===== 文学知识图谱 测试 ' + head + ' =====');
      T.consoleErrors.forEach(function (err) { lines.push('CONSOLE ' + err.split('\n').slice(0, 4).join('\n        ')); });
      out.textContent = lines.join('\n');
      document.title = 'LKG TESTS ' + head;
      document.body.dataset.result = failed ? 'fail' : 'pass';
      document.body.setAttribute('data-summary', head);
      if (window.__lkgTestDone) window.__lkgTestDone(failed);
    })();
  };
})(window.LKG = window.LKG || {});
