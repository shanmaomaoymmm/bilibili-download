/**
 * 打包参数与当前环境识别。
 *
 * 统一 `--arch` / `--type` 的解析和「不填=当前架构/当前系统优先包类型」的默认值，
 * 供 Windows / Linux / macOS 各打包入口复用。
 */
import { readFileSync } from 'node:fs';

/** Node process.arch → 各平台使用的架构名。 */
export function currentArch(platform = process.platform, nodeArch = process.arch) {
  const tables = {
    win32: { x64: 'x64', ia32: 'x86', arm64: 'arm64' },
    linux: {
      x64: 'x64', ia32: 'i386', arm64: 'arm64', arm: 'armhf',
      riscv64: 'riscv64', loong64: 'loongarch64',
    },
    darwin: { x64: 'x64', arm64: 'arm64' },
  };
  return (tables[platform] ?? tables.linux)[nodeArch] ?? nodeArch;
}

/**
 * 当前系统最优先支持的安装包类型。
 * Debian/Ubuntu 系返回 deb，RHEL/Fedora/SUSE/Arch 系返回 rpm，其他返回 portable。
 */
export function preferredType(platform = process.platform) {
  if (platform === 'win32') return 'setup';
  if (platform === 'darwin') return 'dmg';
  if (platform !== 'linux') return 'portable';
  try {
    const text = readFileSync('/etc/os-release', 'utf8');
    const field = (name) => new RegExp(`^${name}="?([^"\\n]+)"?`, 'm').exec(text)?.[1]?.toLowerCase() ?? '';
    const id = field('ID');
    const ids = `${id} ${field('ID_LIKE')}`;
    if (/(debian|ubuntu|mint|raspbian|pop|kali|elementary|zorin|deepin|uos)/.test(ids)) return 'deb';
    if (/(fedora|rhel|centos|rocky|alma|suse|arch|manjaro)/.test(ids)) return 'rpm';
  } catch {
    // 非 Linux 或没有 os-release：回退到绿色版。
  }
  return 'portable';
}

/**
 * 解析 `--arch` / `--type`（也支持位置参数与逗号分隔值）。
 *
 * @returns {{archs:string[], types:string[], rest:string[], explicitArch:boolean, explicitType:boolean}}
 */
export function parseSelection(argv, options) {
  const {
    archValues = [],
    typeValues = [],
    archAliases = {},
    typeAliases = {},
    defaultArch,
    defaultType,
  } = options;
  const archSet = new Set(archValues);
  const typeSet = new Set(typeValues);
  const archs = [];
  const types = [];
  const rest = [];

  const push = (target, value, values, aliases, label) => {
    for (const raw of String(value).split(',')) {
      const token = raw.trim();
      if (!token) continue;
      const mapped = aliases[token] ?? token;
      for (const item of (Array.isArray(mapped) ? mapped : [mapped])) {
        if (item !== 'all' && !values.includes(item)) {
          throw new Error(`未知${label}: ${token}（可选: ${[...values, 'all'].join(', ')}）`);
        }
        if (!target.includes(item)) target.push(item);
      }
    }
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--arch' || arg === '-a' || arg === '--archs') {
      if (!argv[i + 1]) throw new Error('--arch 需要一个值');
      push(archs, argv[++i], archValues, archAliases, '架构');
    } else if (arg.startsWith('--arch=')) {
      push(archs, arg.slice('--arch='.length), archValues, archAliases, '架构');
    } else if (arg === '--type' || arg === '-t' || arg === '--types') {
      if (!argv[i + 1]) throw new Error('--type 需要一个值');
      push(types, argv[++i], typeValues, typeAliases, '包类型');
    } else if (arg.startsWith('--type=')) {
      push(types, arg.slice('--type='.length), typeValues, typeAliases, '包类型');
    } else if (!arg.startsWith('-') && archSet.has(arg)) {
      if (!archs.includes(arg)) archs.push(arg);
    } else if (!arg.startsWith('-') && typeSet.has(arg)) {
      if (!types.includes(arg)) types.push(arg);
    } else {
      rest.push(arg);
    }
  }

  const explicitArch = archs.length > 0;
  const explicitType = types.length > 0;
  const selectedArchs = !explicitArch ? [defaultArch] : (archs.includes('all') ? ['all'] : archs);
  const selectedTypes = !explicitType ? [defaultType] : (types.includes('all') ? ['all'] : types);
  return {
    archs: selectedArchs,
    types: selectedTypes,
    rest,
    explicitArch,
    explicitType,
  };
}
