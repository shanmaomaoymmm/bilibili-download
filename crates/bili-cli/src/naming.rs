use crate::api::VideoInfo;
use crate::types::{CollectionMeta, Config};
use regex::Regex;
use std::collections::BTreeMap;

const MAX_NAME: usize = 90;
const MAX_DIR: usize = 60;

fn sanitize(name: &str, max_len: usize) -> String {
    let re_tag = Regex::new(r"<[^>]*>").unwrap();
    let re_bad = Regex::new(r#"[\\/:*?"<>|\x00-\x1F\x7F]"#).unwrap();
    let stripped = re_tag.replace_all(name, "");
    let cleaned = re_bad.replace_all(&stripped, "_");
    let mut out = cleaned.trim().trim_matches('.').chars().take(max_len).collect::<String>();
    let lower = out.to_lowercase();
    let reserved = matches!(lower.as_str(), "con" | "prn" | "aux" | "nul")
        || (lower.len() == 4 && (lower.starts_with("com") || lower.starts_with("lpt")) && lower.chars().last().unwrap().is_ascii_digit());
    if reserved {
        out = format!("_{out}");
    }
    if out.is_empty() {
        out = "untitled".into();
    }
    out.trim_end_matches(['.', ' ']).to_string()
}

fn render(template: &str, vars: &BTreeMap<&str, String>, max_len: usize, ext: &str) -> String {
    let mut name = template.to_string();
    for (k, v) in vars {
        name = name.replace(&format!("{{{k}}}"), v);
    }
    let re_unknown = Regex::new(r#"\{[^}]+\}"#).unwrap();
    name = re_unknown.replace_all(&name, "").to_string();
    name = sanitize(&name, max_len);
    if !ext.is_empty() && !name.to_lowercase().ends_with(&ext.to_lowercase()) {
        let take = max_len.saturating_sub(ext.len());
        name = name.chars().take(take).collect::<String>() + ext;
    }
    name
}

pub fn render_name(cfg: &Config, info: &VideoInfo, page: u32) -> String {
    let p = info.pages.iter().find(|x| x.page == page);
    let part = p.map(|x| x.part.clone()).unwrap_or_else(|| info.title.clone());
    let title = if info.pages.len() > 1 && part != info.title {
        format!("{}_{}", info.title, part)
    } else {
        info.title.clone()
    };
    let vars: BTreeMap<&str, String> = BTreeMap::from([
        ("title", sanitize(&title, 40)),
        ("bvid", info.bvid.clone()),
        ("aid", info.aid.to_string()),
        ("owner", sanitize(&info.owner, 30)),
        ("ownerMid", info.owner_mid.to_string()),
        ("page", if info.pages.len() == 1 { String::new() } else { page.to_string() }),
        ("part", sanitize(&part, 40)),
        ("quality", String::new()),
        ("cid", p.map(|x| x.cid.to_string()).unwrap_or_default()),
    ]);
    let mut template = cfg.naming_template.clone();
    if info.pages.len() == 1 {
        template = template.replace("_{page}", "{page}").replace("{page}_", "{page}");
    }
    let name = render(&template, &vars, MAX_NAME, ".mp4");
    if info.pages.len() == 1 {
        name.strip_suffix("_.mp4").map(|s| format!("{s}.mp4")).unwrap_or(name)
    } else {
        name
    }
}

pub fn render_collection_dir(cfg: &Config, col: &CollectionMeta) -> String {
    let budget = MAX_DIR.saturating_sub(col.id.to_string().len() + 1);
    let vars: BTreeMap<&str, String> = BTreeMap::from([
        ("name", sanitize(&col.name, budget)),
        ("id", col.id.to_string()),
        ("kind", col.kind.clone()),
    ]);
    render(&cfg.collection_dir_template, &vars, MAX_DIR, "")
}

pub fn render_multi_page_dir(cfg: &Config, info: &VideoInfo) -> String {
    let budget = MAX_DIR.saturating_sub(info.bvid.len() + 2);
    let owner_budget = std::cmp::max(8, budget * 35 / 100);
    let title_budget = std::cmp::max(8, budget.saturating_sub(owner_budget + 1));
    let vars: BTreeMap<&str, String> = BTreeMap::from([
        ("title", sanitize(&info.title, title_budget)),
        ("bvid", info.bvid.clone()),
        ("aid", info.aid.to_string()),
        ("owner", sanitize(&info.owner, owner_budget)),
        ("ownerMid", info.owner_mid.to_string()),
    ]);
    render(&cfg.multi_page_dir_template, &vars, MAX_DIR, "")
}
