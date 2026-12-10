#!/usr/bin/env bash
# bili-dl Linux 便携版公共启动逻辑。
# 由 run-portable.sh / bili-desktop / bili-dl / run-cli.sh source 后调用，不要直接执行。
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

# 老系统上 WebKit helper 由系统加载器 exec，会加载包内较新的 libc 而报 GLIBC_xxx not found。
# 首次运行时把 helper 换成包装脚本，让它也走包内加载器；幂等，新系统不改动任何文件。
portable_wrap_helpers() {
  local sys_glibc_minor name f ver first_line
  # 不用管道取版本号：入口脚本启用了 pipefail，head 提前退出会让 ldd 收到 SIGPIPE，
  # 命令替换返回 141 后在 set -e 下直接中断脚本（CLI 入口静默退出）。
  sys_glibc_minor=""
  first_line="$(ldd --version 2>/dev/null)" || first_line=""
  first_line="${first_line%%$'\n'*}"
  set -- $first_line
  if [ "$#" -gt 0 ]; then
    ver="${!#}"
    case "$ver" in
      *.*) sys_glibc_minor="${ver#*.}" ;;
    esac
  fi
  if [ -n "$sys_glibc_minor" ] && [ "$sys_glibc_minor" -lt 34 ] 2>/dev/null; then
    for name in WebKitNetworkProcess WebKitWebProcess WebKitGPUProcess; do
      f="$ROOT/webkit/$name"
      [ -f "$f" ] && [ ! -e "$f.bin" ] || continue
      head -c 4 "$f" | grep -q 'ELF' || continue
      mv -f "$f" "$f.bin"
      cat > "$f" <<WRAP
#!/bin/sh
HERE=\$(cd "\$(dirname "\$0")" && pwd -P)
LOADER=\$(ls "\$HERE/../lib"/ld-linux* 2>/dev/null | head -1)
exec "\$LOADER" --library-path "\$HERE/../lib" "\$HERE/$name.bin" "\$@"
WRAP
      chmod 755 "$f"
    done
  fi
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
