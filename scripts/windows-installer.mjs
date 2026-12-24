/**
 * 从任意已暂存的应用目录构建 Windows 安装版（NSIS exe + WiX MSI）。
 *
 * 通用版与 compat 兼容版共用此模块：不依赖 Tauri bundle，只要求 staging 目录
 * 内已经放好可执行文件与全部资源（绿色版解包后即可直接作为 staging）。
 *
 * 工具链自动探测顺序：显式环境变量 → Tauri 缓存目录 → PATH → 官方 GitHub
 * Release 下载到 .deps-cache（新机器无人值守可用）。
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEPS = path.join(ROOT, '.deps-cache');
const LOCAL = process.env.LOCALAPPDATA || path.join(process.env.HOME || '', 'AppData', 'Local');

const WIX_URL = process.env.BILI_WIX_URL
  || 'https://github.com/wixtoolset/wix3/releases/download/wix3141rtm/wix314-binaries.zip';
const NSIS_URL = process.env.BILI_NSIS_URL
  || 'https://github.com/tauri-apps/binary-releases/releases/download/nsis-3.11/nsis-3.11.zip';

function log(msg) {
  process.stdout.write(`[windows-installer] ${msg}\n`);
}

function run(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: options.stdio ?? 'inherit',
    shell: false,
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} 失败（退出码 ${r.status}）`);
  return r;
}

function download(url, dest) {
  if (existsSync(dest)) {
    log(`复用缓存: ${path.basename(dest)}`);
    return;
  }
  mkdirSync(path.dirname(dest), { recursive: true });
  log(`下载工具链: ${path.basename(dest)}`);
  run('curl', ['-fL', '--retry', '3', '--max-time', '900', url, '-o', dest]);
  if (!statOk(dest)) throw new Error(`下载结果为空: ${dest}`);
}

function statOk(file) {
  try { return readFileSync(file).length > 0; } catch { return false; }
}

function unzip(zip, dest) {
  mkdirSync(dest, { recursive: true });
  run('powershell.exe', [
    '-NoProfile', '-Command',
    `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${dest}' -Force`,
  ]);
}

function findTool(envVar, candidates, exeName) {
  const envDir = process.env[envVar];
  const list = [
    ...(envDir ? [path.join(envDir, exeName)] : []),
    ...candidates.map((dir) => path.join(dir, exeName)),
  ];
  return list.find((p) => existsSync(p)) || null;
}

function ensureWix() {
  const dirs = [
    path.join(LOCAL, 'tauri', 'WixTools314'),
    path.join(ROOT, 'tools', 'wix314'),
  ];
  const found = findTool('BILI_WIX_DIR', dirs, 'candle.exe');
  if (found && existsSync(path.join(path.dirname(found), 'light.exe'))
      && existsSync(path.join(path.dirname(found), 'heat.exe'))) {
    return { dir: path.dirname(found), candle: found };
  }
  const dest = path.join(DEPS, 'wix314-binaries.zip');
  download(WIX_URL, dest);
  const target = path.join(DEPS, 'wix314');
  if (!existsSync(path.join(target, 'candle.exe'))) unzip(dest, target);
  const candle = path.join(target, 'candle.exe');
  if (!existsSync(candle) || !existsSync(path.join(target, 'light.exe'))
      || !existsSync(path.join(target, 'heat.exe'))) {
    throw new Error(`WiX 工具链不完整: ${target}`);
  }
  return { dir: target, candle };
}

function ensureNsis() {
  const dirs = [
    path.join(LOCAL, 'tauri', 'NSIS'),
    path.join(ROOT, 'tools', 'nsis'),
  ];
  const found = findTool('BILI_NSIS_DIR', dirs, 'makensis.exe');
  if (found) return found;
  const dest = path.join(DEPS, 'nsis-3.11.zip');
  download(NSIS_URL, dest);
  const target = path.join(DEPS, 'nsis-3.11');
  if (!existsSync(path.join(target, 'makensis.exe'))) unzip(dest, target);
  const nested = path.join(target, 'nsis-3.11', 'makensis.exe');
  const exe = existsSync(path.join(target, 'makensis.exe')) ? path.join(target, 'makensis.exe') : nested;
  if (!existsSync(exe)) throw new Error(`NSIS 工具链不完整: ${target}`);
  return exe;
}

/** 稳定 GUID：同一产品/架构每次构建结果一致，避免 MSI 升级时换 UpgradeCode。 */
function guid(seed) {
  const hex = createHash('sha1').update(seed).digest('hex').slice(0, 32).toUpperCase();
  return `{${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}}`;
}

function xml(value) {
  return String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function winPath(value) {
  return value.replace(/\//g, '\\');
}

/**
 * 构建 NSIS 安装版。staging 为已完成暂存的目录（其全部内容安装到 installdir）。
 */
export function buildNsisInstaller({
  staging,
  output,
  version,
  arch,
  appExe = 'bili-desktop.exe',
  productName = 'Bilibili Downloader',
  installDirName = 'bilidler',
  icon,
  license,
  keepWork = false,
}) {
  if (!existsSync(path.join(staging, appExe))) throw new Error(`staging 缺少 ${appExe}: ${staging}`);
  const nsis = ensureNsis();
  mkdirSync(path.dirname(output), { recursive: true });
  const work = path.join(DEPS, `nsis-build-${arch}-${Date.now()}`);
  mkdirSync(work, { recursive: true });
  const script = path.join(work, 'installer.nsi');
  const uninstallKey = `Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${productName.replace(/\s+/g, '')}${arch}`;
  // MUI2 标准向导：欢迎 → 许可 → 组件（可取消快捷方式）→ 目录 → 安装 → 完成。
  // 用户可随时「上一步 / 取消」，可改安装目录、勾选是否创建开始菜单与桌面快捷方式。
  const licenseFile = license && existsSync(license) ? path.join(work, 'LICENSE.txt') : '';
  if (licenseFile) {
    // MUI 许可页按 UTF-16LE(BOM) 读取 Unicode 安装包脚本的许可文本；UTF-8 会显示成乱码。
    const raw = readFileSync(license);
    let text;
    if (raw.length >= 2 && raw[0] === 0xFF && raw[1] === 0xFE) text = raw.toString('utf16le', 2);
    else text = raw.toString('utf8').replace(/^\uFEFF/, '');
    writeFileSync(licenseFile, Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(text, 'utf16le')]));
  }
  const iconName = icon && existsSync(icon) ? path.basename(icon) : 'app.ico';
  const lines = [
    'Unicode true',
    `Name "${productName}"`,
    `OutFile "${winPath(output)}"`,
    `InstallDir "$LOCALAPPDATA\\${installDirName}"`,
    'RequestExecutionLevel user',
    'SetCompressor /SOLID lzma',
    'ShowInstDetails show',
    '!include "MUI2.nsh"',
    '!include "LogicLib.nsh"',
    '!define MUI_ABORTWARNING',
    `!define MUI_WELCOMEPAGE_TITLE "Bilibili Downloader ${version} 安装向导"`,
    '!define MUI_WELCOMEPAGE_TEXT "本向导将引导你完成安装。你可以随时点击「取消」终止安装，并在后续页面选择安装目录与快捷方式。"',
    '!insertmacro MUI_PAGE_WELCOME',
  ];
  if (licenseFile) lines.push(`!insertmacro MUI_PAGE_LICENSE "${winPath(licenseFile)}"`);
  lines.push(
    '!insertmacro MUI_PAGE_COMPONENTS',
    '!insertmacro MUI_PAGE_DIRECTORY',
    '!insertmacro MUI_PAGE_INSTFILES',
    '!insertmacro MUI_PAGE_FINISH',
    '!insertmacro MUI_UNPAGE_CONFIRM',
    '!insertmacro MUI_UNPAGE_INSTFILES',
    '!insertmacro MUI_LANGUAGE "SimpChinese"',
    `VIProductVersion "${version}.0"`,
    `VIAddVersionKey "ProductName" "${productName}"`,
    `VIAddVersionKey "FileDescription" "${productName} Installer"`,
    `VIAddVersionKey "FileVersion" "${version}.0"`,
    'VIAddVersionKey "LegalCopyright" "Qisato"',
  );
  if (icon && existsSync(icon)) lines.push(`Icon "${winPath(icon)}"`, `UninstallIcon "${winPath(icon)}"`);
  lines.push(
    '; 主程序（必选，不可取消）',
    'Section "主程序 (必需)" SEC_MAIN',
    '  SectionIn RO',
    '  SetOutPath "$INSTDIR"',
    `  File /r "${winPath(staging)}\\*.*"`,
    '  WriteUninstaller "$INSTDIR\\uninstall.exe"',
    `  WriteRegStr HKCU "${uninstallKey}" "DisplayName" "${productName}"`,
    `  WriteRegStr HKCU "${uninstallKey}" "UninstallString" "$\\"$INSTDIR\\uninstall.exe$\\""`,
    `  WriteRegStr HKCU "${uninstallKey}" "DisplayIcon" "$INSTDIR\\${iconName},0"`,
    `  WriteRegStr HKCU "${uninstallKey}" "DisplayVersion" "${version}"`,
    `  WriteRegDWORD HKCU "${uninstallKey}" "NoRepair" 1`,
    'SectionEnd',
    '; 可选：开始菜单快捷方式（默认勾选）',
    'Section "创建开始菜单快捷方式" SEC_STARTMENU',
    `  CreateDirectory "$SMPROGRAMS\\${productName}"`,
    `  CreateShortCut "$SMPROGRAMS\\${productName}\\${productName}.lnk" "$INSTDIR\\${appExe}" "" "$INSTDIR\\${iconName}" 0`,
    'SectionEnd',
    '; 可选：桌面快捷方式（默认勾选）',
    'Section "创建桌面快捷方式" SEC_DESKTOP',
    `  CreateShortCut "$DESKTOP\\${productName}.lnk" "$INSTDIR\\${appExe}" "" "$INSTDIR\\${iconName}" 0`,
    'SectionEnd',
    '; 语言字符串（简体中文向导）',
    'LangString DESC_SEC_MAIN ${LANG_SIMPCHINESE} "安装 Bilibili Downloader 主程序、命令行工具与内置运行环境。"',
    'LangString DESC_SEC_STARTMENU ${LANG_SIMPCHINESE} "在开始菜单中创建程序快捷方式。"',
    'LangString DESC_SEC_DESKTOP ${LANG_SIMPCHINESE} "在桌面上创建程序快捷方式。"',
    '!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN',
    '  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_MAIN} $(DESC_SEC_MAIN)',
    '  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_STARTMENU} $(DESC_SEC_STARTMENU)',
    '  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_DESKTOP} $(DESC_SEC_DESKTOP)',
    '!insertmacro MUI_FUNCTION_DESCRIPTION_END',
    '; 卸载前关闭仍在运行的程序：taskkill 退出码 0 表示确实找到并结束了进程。',
    'Function un.CloseRunningApps',
    '  Push $0',
    '  nsExec::Exec \'"$SYSDIR\\taskkill.exe" /F /T /IM bili-desktop.exe\'',
    '  Pop $0',
    '  StrCmp $0 "0" 0 no_desktop',
    '    MessageBox MB_ICONINFORMATION|MB_OK "检测到兼容版正在运行，已自动关闭。"',
    '  no_desktop:',
    '  nsExec::Exec \'"$SYSDIR\\taskkill.exe" /F /T /IM bili-dl.exe\'',
    '  Pop $0',
    '  StrCmp $0 "0" 0 no_cli',
    '    MessageBox MB_ICONINFORMATION|MB_OK "检测到命令行服务仍在运行，已自动关闭。"',
    '  no_cli:',
    '  Pop $0',
    'FunctionEnd',
    'Section "Uninstall"',
    '  Call un.CloseRunningApps',
    `  Delete "$SMPROGRAMS\\${productName}\\${productName}.lnk"`,
    `  RMDir "$SMPROGRAMS\\${productName}"`,
    `  Delete "$DESKTOP\\${productName}.lnk"`,
    '  Delete "$INSTDIR\\uninstall.exe"',
    '  RMDir /r "$INSTDIR"',
    `  DeleteRegKey HKCU "${uninstallKey}"`,
    'SectionEnd',
    '',
  );
  writeFileSync(script, `\uFEFF${lines.join('\r\n')}`, 'utf8');
  log(`NSIS 脚本: ${script}`);
  // 不传 /NOCD、/INPUTCHARSET：Git Bash 会把以 / 开头的参数改写成路径，
  // 而 BOM 已足够让 NSIS 3 识别 UTF-8 脚本。
  run(nsis, [script]);
  if (!existsSync(output)) throw new Error(`NSIS 安装版未生成: ${output}`);
  if (!keepWork) rmSync(work, { recursive: true, force: true });
  log(`安装版(NSIS): ${output}`);
  return output;
}

/**
 * 构建 WiX MSI。资源目录固定为 %LOCALAPPDATA%\bilidler（符合无空格安装目录约定）。
 */
export function buildMsiInstaller({
  staging,
  output,
  version,
  arch,
  appExe = 'bili-desktop.exe',
  productName = 'Bilibili Downloader',
  installDirName = 'bilidler',
  manufacturer = 'Qisato',
  icon = '',
  closeHelper = '',
  keepWork = false,
}) {
  if (!existsSync(path.join(staging, appExe))) throw new Error(`staging 缺少 ${appExe}: ${staging}`);
  const { candle, dir } = ensureWix();
  const light = path.join(dir, 'light.exe');
  const heat = path.join(dir, 'heat.exe');
  const iconSource = icon && existsSync(icon) ? icon : path.join(staging, 'app.ico');
  const hasIcon = existsSync(iconSource);
  const closeHelperPath = closeHelper && existsSync(closeHelper) ? closeHelper : '';
  mkdirSync(path.dirname(output), { recursive: true });
  const work = path.join(DEPS, `msi-build-${arch}-${Date.now()}`);
  mkdirSync(work, { recursive: true });
  const seed = `${productName}-${arch}-${installDirName}`;
  const version4 = /^\d+\.\d+\.\d+$/.test(version) ? `${version}.0` : version;
  const main = path.join(work, 'main.wxs');
  const harvested = path.join(work, 'harvest.wxs');
  writeFileSync(main, `<?xml version="1.0" encoding="utf-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
  <Product Id="*" Name="${xml(productName)}" Language="1033" Version="${xml(version4)}"
           Manufacturer="${xml(manufacturer)}" UpgradeCode="${guid(`upgrade:${seed}`)}">
    <Package Id="*" InstallerVersion="200" Compressed="yes" InstallScope="perUser"
             Description="${xml(productName)}" />
    <MajorUpgrade DowngradeErrorMessage="A newer version is already installed." />
    <Property Id="MSIRESTARTMANAGERCONTROL" Value="DisableShutdown" />
    <MediaTemplate EmbedCab="yes" />
    ${hasIcon ? `<Icon Id="BiliAppIcon" SourceFile="${xml(winPath(iconSource))}" />` : ''}
    ${closeHelperPath ? `<Binary Id="CompatCloseBinary" SourceFile="${xml(winPath(closeHelperPath))}" />
    <CustomAction Id="CloseCompatApps" BinaryKey="CompatCloseBinary"
                  ExeCommand="&quot;[INSTALLFOLDER]&quot;" Execute="immediate" Impersonate="yes"
                  Return="ignore" />
    <InstallExecuteSequence>
      <Custom Action="CloseCompatApps" Before="InstallValidate" />
    </InstallExecuteSequence>` : ''}
    <Directory Id="TARGETDIR" Name="SourceDir">
      <Directory Id="LocalAppDataFolder">
        <Directory Id="INSTALLFOLDER" Name="${xml(installDirName)}" />
      </Directory>
      <Directory Id="ProgramMenuFolder">
        <Directory Id="BiliProgramsFolder" Name="${xml(productName)}">
          <Component Id="StartMenuShortcut" Guid="${guid(`shortcut:start:${seed}`)}">
            <Shortcut Id="AppShortcut" Name="${xml(productName)}" Description="${xml(productName)}"
                      Target="[INSTALLFOLDER]${xml(appExe)}" WorkingDirectory="INSTALLFOLDER"
                      ${hasIcon ? 'Icon="BiliAppIcon"' : ''} />
            <RemoveFolder Id="BiliProgramsFolder" On="uninstall" />
            <RegistryValue Root="HKCU" Key="Software\\${xml(productName.replace(/\s+/g, ''))}"
                           Name="start-menu" Type="integer" Value="1" KeyPath="yes" />
          </Component>
        </Directory>
      </Directory>
      <Directory Id="DesktopFolder" Name="Desktop">
        <Component Id="DesktopShortcut" Guid="${guid(`shortcut:desktop:${seed}`)}">
          <Shortcut Id="DesktopAppShortcut" Name="${xml(productName)}" Description="${xml(productName)}"
                    Target="[INSTALLFOLDER]${xml(appExe)}" WorkingDirectory="INSTALLFOLDER"
                    ${hasIcon ? 'Icon="BiliAppIcon"' : ''} />
          <RegistryValue Root="HKCU" Key="Software\\${xml(productName.replace(/\s+/g, ''))}"
                         Name="desktop" Type="integer" Value="1" KeyPath="yes" />
        </Component>
      </Directory>
    </Directory>
    <Feature Id="Main" Title="${xml(productName)}" Level="1">
      <ComponentGroupRef Id="ProductComponents" />
      <ComponentRef Id="StartMenuShortcut" />
      <ComponentRef Id="DesktopShortcut" />
    </Feature>
  </Product>
</Wix>
`, 'utf8');
  run(heat, [
    'dir', winPath(staging), '-nologo', '-gg', '-scom', '-sreg', '-sfrag', '-srd',
    '-cg', 'ProductComponents', '-dr', 'INSTALLFOLDER', '-var', 'var.SourceDir',
    '-out', harvested,
  ]);
  run(candle, [
    '-nologo', `-dSourceDir=${winPath(staging)}`, '-out', `${winPath(work)}\\`,
    winPath(main), winPath(harvested),
  ]);
  // 某些受限环境无法访问 Windows Installer 服务，ICE 校验会全部报 LGHT0217；
  // 这里显式关闭 ICE（静态 MSI 仍由 candle/light 完整编译），与 Tauri 的校验策略一致。
  run(light, [
    '-nologo', '-sval', '-spdb', '-b', winPath(staging), '-out', winPath(output),
    path.join(work, 'main.wixobj'), path.join(work, 'harvest.wixobj'),
  ]);
  if (!existsSync(output)) throw new Error(`MSI 未生成: ${output}`);
  if (!keepWork) rmSync(work, { recursive: true, force: true });
  log(`安装版(MSI): ${output}`);
  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write('本模块由 package.mjs / build-compat.mjs 调用，不单独执行。\n');
}
