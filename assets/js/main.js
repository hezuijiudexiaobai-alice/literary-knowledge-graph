/* 入口：所有脚本加载完后启动应用 */
(function (L) {
  'use strict';
  function start() {
    try { L.app.boot(); }
    catch (e) {
      console.error('[LKG] 启动失败', e);
      var fatal = document.getElementById('fatal');
      if (fatal) {
        fatal.classList.remove('hidden');
        fatal.textContent = '知识图谱启动失败：' + (e && e.message ? e.message : e);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window.LKG = window.LKG || {});
