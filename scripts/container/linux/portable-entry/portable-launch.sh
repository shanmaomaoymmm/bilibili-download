#!/usr/bin/env bash
# bili-dl Linux 便携版公共启动逻辑。
# 由 bili-desktop / bili-dl 入口脚本 source 后调用，不要直接执行。
# 所有入口统一走包内动态加载器，避免老系统（glibc < 2.34）用系统加载器加载包内 libc 失败。

portable_init() {
  local caller="$1" cand
  ROOT="$(cd "$(dirname "$caller")" && pwd -P)"
  cd "$ROOT"

  export GST_PLUGIN_PATH="$ROOT/lib/gstreamer-1.0${GST_PLUGIN_PATH:+:$GST_PLUGIN_PATH}"
  export GSETTINGS_SCHEMA_DIR="$ROOT/share/glib-2.0/schemas"
  : "${XDG_DATA_DIRS:=/usr/local/share:/usr/share}"
  export XDG_DATA_DIRS="$ROOT/share:$XDG_DATA_DIRS"
  export SSL_CERT_FILE="$ROOT/etc/ssl/certs/ca-certificates.crt"

  # arm64-hw 麒麟专用包：内置 Mesa 25 + mesa 兼容 shim。source 软件渲染变量，
  # 并用绝对路径 LD_PRELOAD shim（LD_PRELOAD 不接受相对路径），兜住系统 Mesa /
  # Vulkan ICD 对麒麟私有符号 mesa_memcpy@GLIBC_2.17 的引用。通用包无这些文件，
  # 此分支完全不生效。
  if [ -f "$ROOT/kylin-mesa.env" ]; then
    . "$ROOT/kylin-mesa.env"
    if [ -f "$ROOT/lib/libmesa17.so" ]; then
      export LD_PRELOAD="$ROOT/lib/libmesa17.so${LD_PRELOAD:+:$LD_PRELOAD}"
    fi
  fi

  CACHE_HOME="${HOME:-$ROOT/.cache-home}"
  export GST_REGISTRY="$CACHE_HOME/.cache/bili-dl/gstreamer-registry"
  mkdir -p "$(dirname "$GST_REGISTRY")"

  LOADER=""
  for cand in "$ROOT"/lib/ld-linux* "$ROOT"/lib/ld.so; do
    [ -x "$cand" ] || continue
    LOADER="$cand"
    break
  done

  portable_wrap_helpers
}

# WebKit helper 由系统加载器 exec 时会加载包内较新的 libc，老系统（glibc<2.34）
# 以及 Ubuntu 24.04（glibc 2.39 但包内二进制要求 2.41）都会崩溃。统一把 helper
# 换成走包内加载器的包装脚本，幂等；包装后新旧系统行为一致。
portable_wrap_helpers() {
  local name f
  for name in WebKitNetworkProcess WebKitWebProcess WebKitGPUProcess; do
    f="$ROOT/webkit/$name"
    [ -f "$f" ] && [ ! -e "$f.bin" ] || continue
    head -c 4 "$f" 2>/dev/null | grep -q 'ELF' || continue
    mv -f "$f" "$f.bin"
    cat > "$f" <<WRAP
#!/bin/sh
HERE=\$(cd "\$(dirname "\$0")" && pwd -P)
LOADER=\$(ls "\$HERE/../lib"/ld-linux* 2>/dev/null | head -1)
exec "\$LOADER" --library-path "\$HERE/../lib" "\$HERE/$name.bin" "\$@"
WRAP
    chmod 755 "$f"
  done
}

portable_exec() {
  local target="$1"
  shift
  if [ -n "$LOADER" ]; then
    exec "$LOADER" --library-path "$ROOT/lib" "$target" "$@"
  fi
  exec "$target" "$@"
}

portable_gui() { portable_exec "$ROOT/bili-desktop.bin" "$@"; }
portable_cli() { portable_exec "$ROOT/bili-dl.bin" "$@"; }
