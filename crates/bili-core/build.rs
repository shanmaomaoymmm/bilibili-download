use std::env;
use std::path::PathBuf;

fn main() {
    println!("cargo:rerun-if-env-changed=CARGO_CFG_TARGET_ENV");
    println!("cargo:rerun-if-env-changed=CARGO_CFG_TARGET_ARCH");
    if env::var("CARGO_CFG_TARGET_ENV").unwrap_or_default() != "ohos" {
        return;
    }

    let arch = env::var("CARGO_CFG_TARGET_ARCH").unwrap_or_default();
    let abi = match arch.as_str() {
        "x86_64" => "x86_64",
        "aarch64" => "arm64-v8a",
        _ => {
            println!("cargo:warning=未找到适配 {arch} 的 FFmpeg 预编译库，鸿蒙端将走合流 MP4 降级");
            return;
        }
    };
    let root = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap_or_default())
        .join("../../third_party/ffmpeg-ohos")
        .join(abi)
        .join("lib");
    if !root.join("libavformat.so.63").is_file() {
        println!("cargo:warning=缺少 {} 下的 FFmpeg 库，请先下载预编译包", root.display());
        return;
    }
    println!("cargo:rustc-link-search=native={}", root.display());
    for lib in [
        "libavformat.so.63",
        "libavcodec.so.63",
        "libavutil.so.61",
        "libswresample.so.7",
        "libffz.so.1",
        "libmp3lame.so.0",
    ] {
        println!("cargo:rustc-link-lib=dylib:+verbatim={lib}");
    }
    println!("cargo:rustc-link-arg=-Wl,-z,max-page-size=16384");
    println!("cargo:rustc-link-arg=-Wl,-z,common-page-size=16384");
}
