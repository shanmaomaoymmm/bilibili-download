use crate::i18n::tr;
use crate::types::{DownloadItemEvent, DownloadPlanItem, DownloadProgressEvent};
use serde_json::{json, Value};
use std::io::{self, Write};
use std::sync::Arc;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Level {
    Info,
    Warn,
    Error,
    Success,
}

impl Level {
    fn as_str(self) -> &'static str {
        match self {
            Level::Info => "info",
            Level::Warn => "warn",
            Level::Error => "error",
            Level::Success => "success",
        }
    }
}

#[derive(Clone)]
pub struct Reporter {
    pub json: bool,
    /// 进程内调用时把 NDJSON 事件交给宿主，而不是写到 stdout。
    sink: Option<Arc<dyn Fn(Value) + Send + Sync>>,
}

impl Reporter {
    pub fn new(json: bool) -> Self {
        Self { json, sink: None }
    }

    /// 构造一个把事件转发给宿主的 Reporter。json 参数保留给 log/data 的分支语义。
    pub fn with_sink(json: bool, sink: Arc<dyn Fn(Value) + Send + Sync>) -> Self {
        Self { json, sink: Some(sink) }
    }

    pub fn emit(&self, value: Value) {
        if let Some(sink) = &self.sink {
            sink(value);
            return;
        }
        let mut out = io::stdout().lock();
        let _ = serde_json::to_writer(&mut out, &value);
        let _ = out.write_all(b"\n");
        let _ = out.flush();
    }

    pub fn log(&self, message: impl AsRef<str>, level: Level) {
        let msg = message.as_ref();
        if self.json {
            self.emit(json!({ "type": "log", "level": level.as_str(), "message": msg }));
        } else {
            let prefix = match level {
                Level::Info => "",
                Level::Warn => "[warn] ",
                Level::Error => "[error] ",
                Level::Success => "[ok] ",
            };
            if level == Level::Error {
                eprintln!("{prefix}{msg}");
            } else {
                println!("{prefix}{msg}");
            }
        }
    }

    pub fn info(&self, msg: impl AsRef<str>) {
        self.log(msg, Level::Info);
    }
    pub fn warn(&self, msg: impl AsRef<str>) {
        self.log(msg, Level::Warn);
    }
    pub fn error(&self, msg: impl AsRef<str>) {
        self.log(msg, Level::Error);
    }
    pub fn success(&self, msg: impl AsRef<str>) {
        self.log(msg, Level::Success);
    }

    pub fn data(&self, payload: Value) {
        if self.json {
            self.emit(payload);
        } else {
            println!("{}", serde_json::to_string_pretty(&payload).unwrap_or_default());
        }
    }

    pub fn progress(&self, current: usize, total: usize, label: Option<&str>) {
        if self.json {
            self.emit(json!({
                "type": "progress",
                "current": current,
                "total": total,
                "label": label,
            }));
        } else {
            print!("\r  [{current}/{total}] {}   ", label.unwrap_or(""));
            let _ = io::stdout().flush();
            if current >= total {
                println!();
            }
        }
    }

    pub fn plan(&self, items: &[DownloadPlanItem]) {
        if self.json {
            self.emit(json!({ "type": "plan", "items": items }));
        }
    }

    pub fn item(&self, ev: &DownloadItemEvent) {
        if self.json {
            self.emit(json!({ "type": "item", "bvid": ev.bvid, "page": ev.page, "file": ev.file, "status": ev.status }));
        }
    }

    pub fn progress_item(&self, ev: &DownloadProgressEvent) {
        if self.json {
            self.emit(json!({
                "type": "progress-item",
                "bvid": ev.bvid,
                "page": ev.page,
                "file": ev.file,
                "percent": ev.percent,
                "stage": ev.stage,
            }));
        }
    }

    pub fn qrcode(&self, content: &str) {
        if self.json {
            self.emit(json!({ "type": "qrcode", "content": content }));
        } else {
            println!("\n{content}\n");
        }
    }

    /// JSON 模式绝不阻塞：默认选游客项，避免 GUI 不消费 ask 时挂住。
    pub fn ask(&self, question: &str, options: &[String]) -> usize {
        if self.json {
            self.emit(json!({ "type": "ask", "question": question, "options": options }));
            return options
                .iter()
                .position(|o| o.contains(&tr("游客")))
                .map(|i| i + 1)
                .unwrap_or(options.len());
        }
        println!("\n{question}");
        for (i, option) in options.iter().enumerate() {
            println!("  [{}] {option}", i + 1);
        }
        print!("{}", tr("请选择: "));
        let _ = io::stdout().flush();
        let mut line = String::new();
        let _ = io::stdin().read_line(&mut line);
        let n = line.trim().parse::<usize>().unwrap_or(1);
        if (1..=options.len()).contains(&n) {
            n
        } else {
            1
        }
    }
}
