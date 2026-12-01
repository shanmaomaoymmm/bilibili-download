/*
 * Tauri 兼容层：在桌面端 Vue 应用脚本执行前注入，让同一份 dist 以为自己运行在 Tauri 里。
 * - invoke 落到 window.__BiliNative.invoke（鸿蒙本地 ArkTS 实现）
 * - plugin:event|listen/unlisten 在本地维护事件表，不改走原生
 * - ArkTS 通过 window.__biliEmit(event, payloadJson) 推送 cli-line / cli-done / close-requested
 */
(function () {
  'use strict';

  // callbacks: callbackId -> {fn, once}；events: eventName -> {eventId -> callbackId}
  var callbacks = {};
  var events = {};
  var seq = 1;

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

  // 同步调用原生 invoke，返回 Promise<data>
  function nativeInvoke(payload) {
    return new Promise(function (resolve, reject) {
      var attempts = 0;
      var maxAttempts = 100;
      function call() {
        if (typeof window.__BiliNative === 'undefined' ||
            typeof window.__BiliNative.invoke !== 'function') {
          attempts++;
          if (attempts >= maxAttempts) { reject(new Error('鸿蒙原生桥接未就绪')); return; }
          setTimeout(call, 50);
          return;
        }
        try {
          finish(window.__BiliNative.invoke(payload), resolve, reject);
        } catch (e) {
          reject(new Error(toError(e)));
        }
      }
      call();
    });
  }

  // 异步命令：先拿 __asyncKey，再轮询 poll_result 直到 done
  function asyncInvoke(payload) {
    return nativeInvoke(payload).then(function (data) {
      var key = data && data.__asyncKey;
      if (!key) return data;
      return new Promise(function (resolve, reject) {
        var tries = 0;
        var maxTries = 600; // 最多约 60 秒，解析合集/登录可能较慢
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
    // getCurrentWindow() 读取 metadata.currentWindow.label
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

      // 事件监听完全在本地维护，无需原生参与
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

      // window 插件：2in1 自由窗口隐藏系统标题栏后，三键和拖动都由自绘标题栏转发到 ArkTS。
      // __BiliNative.invoke 是同步桥；startMoving 必须在 pointerdown 当下执行，不能走异步轮询。
      var nativeWindow = function (name) {
        if (typeof window.__BiliNative === 'undefined' ||
            typeof window.__BiliNative.invoke !== 'function') return null;
        try {
          var raw = window.__BiliNative.invoke(JSON.stringify({ cmd: name, args: {} }));
          var env = JSON.parse(raw);
          return env && env.ok ? env.data : null;
        } catch (e) {
          return null;
        }
      };
      if (cmd === 'window_start_move') {
        nativeWindow('window_start_move');
        return Promise.resolve();
      }
      if (cmd === 'plugin:window|isMaximized') {
        return Promise.resolve(nativeWindow('window_is_maximized') === true);
      }
      if (cmd === 'plugin:window|minimize') {
        nativeWindow('window_minimize');
        return Promise.resolve();
      }
      if (cmd === 'plugin:window|toggleMaximize') {
        nativeWindow('window_toggle_maximize');
        return Promise.resolve();
      }
      if (cmd === 'plugin:window|setTheme') return Promise.resolve();
      if (cmd === 'plugin:window|close') {
        if (typeof window.__BiliNative !== 'undefined') {
          try { window.__BiliNative.invoke(JSON.stringify({ cmd: 'shutdown_app', args: {} })); } catch (e) {}
        }
        return Promise.resolve();
      }

      // 所有业务命令统一走 Rust 核心；同步包在 __asyncKey 里由 JS 轮询。
      var payload = JSON.stringify({ cmd: cmd, args: args });
      return asyncInvoke(payload);
    },
  };

  // 由 ArkTS 通过 runJavaScript 调用：__biliEmit("cli-line", "{\"run_id\":...}")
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
})();
