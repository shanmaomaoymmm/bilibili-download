#Requires -Version 5.1
# 兼容入口：实际脚本已移到 scripts/container/linux/build.ps1。
# 保留此转发是为了不破坏已有命令与文档路径。
& (Join-Path -Path $PSScriptRoot -ChildPath 'linux/build.ps1') @args
exit $LASTEXITCODE
