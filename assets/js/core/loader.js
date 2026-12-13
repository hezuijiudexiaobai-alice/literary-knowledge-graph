/* 文学知识图谱 · 数据加载
 *
 * 书目登记在 data/books/index.js 里。这里按登记的目录和文件名，
 * 依次把每本书的数据部件脚本插入页面，全部到齐后装配。
 * 打包成单文件时，部件已经内联在页面里，这里就只做装配。
 */
(function (L) {
  'use strict';

  var LD = L.loader = {};

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('无法加载 ' + src)); };
      document.head.appendChild(s);
    });
  }

  // cb(results)：results 是加载失败的书 [{id, error}]，全部成功时为空数组
  LD.load = function (cb) {
    var catalog = L.registry.catalogList;
    var results = [];
    var left = catalog.length;
    if (!left) { cb(results); return; }

    catalog.forEach(function (entry) {
      var embedded = L.cfg && L.cfg.embedded && L.cfg.embedded.indexOf(entry.id) >= 0;
      if (embedded) { finish(entry, null); return; }
      var chain = Promise.resolve();
      (entry.files || []).forEach(function (f) {
        chain = chain.then(function () { return loadScript(entry.dir + f + '.js'); });
      });
      chain.then(function () { finish(entry, null); }, function (err) { finish(entry, err); });
    });

    function finish(entry, err) {
      if (!err) {
        try { L.registry.assemble(entry.id); }
        catch (e) { err = e; console.error('[LKG] 装配「' + entry.id + '」时出错', e); }
      }
      if (err) results.push({ id: entry.id, error: (err && err.message) || String(err) });
      left--;
      if (left === 0) cb(results);
    }
  };
})(window.LKG = window.LKG || {});
