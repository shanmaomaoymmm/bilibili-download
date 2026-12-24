/*
 * Tauri 兼容层：兼容版（老旧 Windows + Supermium 社区内核）用。
 * 由 scripts/compat/build-compat.mjs 内联到 dist/index.html，在 Vue 脚本执行前注入，
 * 让同一份桌面 dist 以为自己仍运行在 Tauri 里——与鸿蒙 tauri-bridge.js 同源。
 *
 * 与鸿蒙桥的唯一差异：nativeInvoke 从同步调 __BiliNative.invoke（ArkTS JSProxy）
 * 改为异步 fetch 本机回环端点 /api/compat/invoke；事件泵从 setInterval 轮询
 * NAPI takeEvents 改为 EventSource('/api/events')。信封 {ok,data}/{ok,error} 完全一致，
 * finish() / asyncInvoke() / 事件表全部照搬，不改协议。
 *
 * 窗口：兼容版走原生装饰（系统 WM 管标题栏/边框/缩放），前端不渲染自绘 TitleBar，
 * 因此 window_* 命令保留空实现即可，不会被调用。
 */
(function () {
  'use strict';

  // callbacks: callbackId -> {fn, once}；events: eventName -> {eventId -> callbackId}
  var callbacks = {};
  var events = {};
  var seq = 1;

  // 兼容版标记：bridge.ts 据 IS_COMPAT 把平台标签显示为 Windows 而非 HarmonyOS。
  window.__BILI_COMPAT__ = true;

  // XP 的 system-ui 会回退到宋体，大字号发虚；XP 单独把大字与 display 字体切到黑体。
  // 标记由 launcher 按 GetVersionEx 结果加到本机 URL 上，不依赖 Supermium 的 UA 伪装。
  function applyXpFonts() {
    var ua = navigator.userAgent || '';
    var xp = /[?&]bili-xp=1/.test(location.search) ||
             ua.indexOf('Windows NT 5.1') >= 0 ||
             ua.indexOf('Windows NT 5.0') >= 0;
    if (!xp) return;
    var root = document.documentElement;
    if (root) root.setAttribute('data-bili-xp', '1');
    var style = document.createElement('style');
    style.setAttribute('data-bili-xp-fonts', '1');
    style.textContent = [
      'html[data-bili-xp] {',
      '  --font-display: SimHei, "黑体", "Microsoft YaHei UI", sans-serif;',
      '}',
      'html[data-bili-xp] h1,',
      'html[data-bili-xp] h2,',
      'html[data-bili-xp] h3,',
      'html[data-bili-xp] [class*="title"],',
      'html[data-bili-xp] [class*="heading"],',
      'html[data-bili-xp] .count,',
      'html[data-bili-xp] .stat-value {',
      '  font-family: SimHei, "黑体", sans-serif !important;',
      '}',
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }
  applyXpFonts();

  // 原生装饰下标题栏由系统绘制，页面内容需与标题栏之间留出可见间隙。
  // app-shell 默认透明（桌面版为 Mica 透视），兼容版没有 Mica，透明会让留白区透成白底、
  // 卡片看起来贴着标题栏。这里给兼容版单独设不透明背景并加大顶部留白（不影响 Linux/鸿蒙）。
  function applyCompatSpacing() {
    var style = document.createElement('style');
    style.setAttribute('data-bili-compat-spacing', '1');
    style.textContent = [
      '.app-shell.native-decorations { background: var(--bg) !important; }',
      '.app-shell.native-decorations > .body { padding-top: 24px !important; }',
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }
  applyCompatSpacing();

  function toError(value) {
    if (value instanceof Error) return value.message;
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value); } catch (e) { return String(value); }
  }

  function finish(text, resolve, reject) {
    var result;
    try {
      result = typeof text === 'string' ? JSON.parse(text) : text;
    } catch (e) {
      reject(new Error('桥接返回不是合法 JSON：' + toError(text)));
      return;
    }
    if (!result || result.ok !== true) {
      reject(new Error(result && result.error ? result.error : '调用失败'));
      return;
    }
    resolve(result.data);
  }

  // 与鸿蒙唯一实质差异：走 fetch 本机回环；返回与 NAPI 完全一致的信封。
  function nativeInvoke(payload) {
    return fetch('/api/compat/invoke', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: payload,
    }).then(function (res) {
      return res.text();
    }).then(function (text) {
      return new Promise(function (resolve, reject) { finish(text, resolve, reject); });
    });
  }

  // 异步命令：鸿蒙同步桥需要 __asyncKey + poll_result 轮询；本机 HTTP 本身异步，
  // 端点直接返回结果（无 __asyncKey），此函数原样保留即可透明透传。
  function asyncInvoke(payload) {
    return nativeInvoke(payload).then(function (data) {
      var key = data && data.__asyncKey;
      if (!key) return data;
      return new Promise(function (resolve, reject) {
        var tries = 0;
        var maxTries = 600;
        function poll() {
          nativeInvoke(JSON.stringify({ cmd: 'poll_result', args: { key: key } }))
            .then(function (r) {
              if (r && r.done === true) {
                if (r.error) reject(new Error(r.error));
                else resolve(r.data);
              } else {
                tries++;
                if (tries >= maxTries) reject(new Error('异步命令超时'));
                else setTimeout(poll, 100);
              }
            }, reject);
        }
        poll();
      });
    });
  }

  var internals = {
    metadata: {
      currentWindow: { label: 'main' },
      windows: { main: { label: 'main' } },
    },

    transformCallback: function (callback, once) {
      var id = 'cb' + (seq++);
      callbacks[id] = { fn: callback, once: !!once };
      return id;
    },

    unregisterCallback: function (id) {
      delete callbacks[id];
    },

    convertFileSrc: function (filePath) {
      return filePath;
    },

    invoke: function (cmd, args, options) {
      args = args || {};

      if (cmd === 'plugin:event|listen') {
        var event = args.event;
        var handlerId = String(args.handler);
        var eventId = 'evt' + (seq++);
        if (!events[event]) events[event] = {};
        events[event][eventId] = handlerId;
        return Promise.resolve(eventId);
      }
      if (cmd === 'plugin:event|unlisten') {
        var ev = args.event;
        if (events[ev] && args.eventId) delete events[ev][String(args.eventId)];
        return Promise.resolve();
      }

      // 原生装饰下这些窗口命令不会被调用；保留空实现，避免误触发时抛错。
      if (cmd === 'window_start_move') return Promise.resolve();
      if (cmd === 'plugin:window|isMaximized') return Promise.resolve(false);
      if (cmd === 'plugin:window|minimize') return Promise.resolve();
      if (cmd === 'plugin:window|toggleMaximize') return Promise.resolve();
      if (cmd === 'plugin:window|setTheme') return Promise.resolve();
      if (cmd === 'plugin:window|close') return Promise.resolve();

      // 兼容版固定手动主题色：不查询系统强调色，避免 windows 平台分支触发报错。
      if (cmd === 'system_accent_color') return Promise.resolve(undefined);
      if (cmd === 'supports_system_accent') return Promise.resolve(false);
      if (cmd === 'use_native_decorations') return Promise.resolve(true);

      var payload = JSON.stringify({ cmd: cmd, args: args });
      return asyncInvoke(payload);
    },
  };

  // 与鸿蒙同形的事件泵：__biliEmit(event, payloadJson) 分发到本地事件表。
  window.__biliEmit = function (event, payloadJson) {
    var payload;
    try {
      payload = typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson;
    } catch (e) {
      return;
    }
    var bucket = events[event];
    if (!bucket) return;
    Object.keys(bucket).forEach(function (eventId) {
      var cb = callbacks[bucket[eventId]];
      if (!cb) return;
      try {
        cb.fn({ event: event, payload: payload, id: bucket[eventId] });
      } catch (e) {
        // 单个监听器异常不影响其它监听器
      }
      if (cb.once) delete callbacks[bucket[eventId]];
    });
  };

  window.__TAURI_INTERNALS__ = internals;
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener: function () {},
  };
  window.__TAURI__ = {
    core: { invoke: internals.invoke, transformCallback: internals.transformCallback },
  };

  // 事件源：Rust 端点推 cli-line / cli-done，转成 __biliEmit 交给事件表。
  try {
    var es = new EventSource('/api/events');
    es.addEventListener('message', function (e) {
      try {
        var msg = JSON.parse(e.data);
        if (msg && msg.event) window.__biliEmit(msg.event, JSON.stringify(msg.payload));
      } catch (err) {
        // 忽略非法事件帧
      }
    });
  } catch (e) {
    // EventSource 不可用时不影响命令调用
  }
})();
