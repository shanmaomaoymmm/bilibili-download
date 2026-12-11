/**
 * 编译 winlegacy 构建链所需的 CLI（默认 target 目录，便于 prepare-win7.mjs 取用）。
 * 用法：node scripts/win7-compat/build-cli.mjs --arch=x64|x86
 */
import { spawnSync } from 'node:child_process';
import { ROOT, resolveArch, winlegacyPaths, clangEnvFor } from './config.mjs';

const ARCH = resolveArch();
const P = winlegacyPaths(ARCH);
const env = {
  ...process.env,
  ...clangEnvFor(ARCH),
  RUSTFLAGS: `${process.env.RUSTFLAGS ?? ''} -C target-feature=+crt-static`.trim(),
};

process.stdout.write(`[winlegacy-cli:${ARCH}] cargo build -p bili-cli --release --target ${P.triple}\n`);
const r = spawnSync('cargo', ['build', '-p', 'bili-cli', '--release', '--target', P.triple], {
  cwd: ROOT, stdio: 'inherit', shell: false, env,
});
if (r.error) throw r.error;
if (r.status !== 0) throw new Error(`CLI 编译失败（退出码 ${r.status}）`);
