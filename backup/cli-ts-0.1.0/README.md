# TypeScript CLI 备份（v0.1.0）

这是 CLI Rust 化之前的源码备份，对应 git 标签 `pre-rust-cli`（提交 `f8c3bcd`）。

目录内容：

- `packages/cli`：TypeScript CLI 入口与终端 Reporter
- `packages/core`：B 站 API、WBI、解析、登录、配置、下载调度等全部业务逻辑
- `packages/native`：Rust N-API 原生下载/合成模块（本备份保留源码，不含编译产物）

恢复方式：

```bash
# 查看历史提交
git show pre-rust-cli:packages/cli/src/index.ts

# 整包恢复（会覆盖当前同名文件，请先确认）
cp -r backup/cli-ts-0.1.0/packages/cli/src/* packages/cli/src/
cp -r backup/cli-ts-0.1.0/packages/core/src/* packages/core/src/
cp -r backup/cli-ts-0.1.0/packages/native/src/* packages/native/src/
```

或直接回到标签：

```bash
git checkout pre-rust-cli
git switch -c restore-ts-cli
```
