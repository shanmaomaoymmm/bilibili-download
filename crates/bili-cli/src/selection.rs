use crate::i18n::{tr, trf};
use anyhow::{anyhow, Result};
use std::collections::BTreeSet;

#[derive(Debug, Clone)]
pub struct SelectionEntry {
    pub from: usize,
    pub to: usize,
    pub pages: Option<Vec<u32>>,
}

#[derive(Debug, Clone)]
pub struct Selection {
    pub entries: Vec<SelectionEntry>,
    pub raw: String,
}

fn split_top_level(input: &str) -> Vec<String> {
    let mut parts = Vec::new();
    let mut depth = 0i32;
    let mut buf = String::new();
    for ch in input.chars() {
        if ch == '(' {
            depth += 1;
        } else if ch == ')' {
            depth -= 1;
        }
        if ch == ',' && depth == 0 {
            if !buf.trim().is_empty() {
                parts.push(buf.trim().to_string());
            }
            buf.clear();
        } else {
            buf.push(ch);
        }
    }
    if !buf.trim().is_empty() {
        parts.push(buf.trim().to_string());
    }
    parts
}

fn parse_range(token: &str, label: &str) -> Result<(usize, usize)> {
    let token = token.trim();
    if let Some((a, b)) = token.split_once('-') {
        let from = a.trim().parse::<usize>()?;
        let to = b.trim().parse::<usize>()?;
        if from < 1 || to < 1 || from > to {
            return Err(anyhow!(trf("{label}范围无效: {token}", &[("label", (label).to_string()), ("token", (token).to_string())])));
        }
        return Ok((from, to));
    }
    let n = token.parse::<usize>()?;
    if n < 1 {
        return Err(anyhow!(trf("{label}序号必须大于 0", &[("label", (label).to_string())])));
    }
    Ok((n, n))
}

fn parse_pages(inner: &str) -> Result<Vec<u32>> {
    let mut set = BTreeSet::new();
    for token in split_top_level(inner) {
        let (from, to) = parse_range(&token, &tr("分 P"))?;
        for i in from..=to {
            set.insert(i as u32);
        }
    }
    if set.is_empty() {
        return Err(anyhow!(tr("分 P 选择为空")));
    }
    Ok(set.into_iter().collect())
}

pub fn parse_selection(input: Option<&str>) -> Result<Option<Selection>> {
    let raw = input.unwrap_or("").trim();
    if raw.is_empty() {
        return Ok(None);
    }
    if raw.contains('(') && !raw.contains(')') {
        return Err(anyhow!(tr("-p 语法错误: 括号未闭合")));
    }
    let mut entries = Vec::new();
    for token in split_top_level(raw) {
        let (head, pages) = if let Some(pos) = token.find('(') {
            if !token.ends_with(')') {
                return Err(anyhow!(trf("-p 语法错误: {token} 括号未闭合", &[("token", (token).to_string())])));
            }
            (
                &token[..pos],
                Some(parse_pages(&token[pos + 1..token.len() - 1])?),
            )
        } else {
            (token.as_str(), None)
        };
        let (from, to) = parse_range(head, &tr("序号"))?;
        entries.push(SelectionEntry { from, to, pages });
    }
    if entries.is_empty() {
        return Err(anyhow!(tr("-p 未解析出任何序号")));
    }
    Ok(Some(Selection { entries, raw: raw.into() }))
}

pub fn indices(sel: &Selection) -> Vec<usize> {
    let mut set = BTreeSet::new();
    for e in &sel.entries {
        for i in e.from..=e.to {
            set.insert(i);
        }
    }
    set.into_iter().collect()
}

pub fn pages_for(sel: &Selection, index: usize) -> Option<Vec<u32>> {
    let mut set = BTreeSet::new();
    for e in &sel.entries {
        if index >= e.from && index <= e.to {
            if let Some(pages) = &e.pages {
                for p in pages {
                    set.insert(*p);
                }
            }
        }
    }
    if set.is_empty() {
        None
    } else {
        Some(set.into_iter().collect())
    }
}

pub fn preview(sel: &Selection) -> String {
    sel.entries
        .iter()
        .map(|e| {
            let idx = if e.from == e.to {
                e.from.to_string()
            } else {
                format!("{}-{}", e.from, e.to)
            };
            match &e.pages {
                Some(p) => format!("{idx}({})", p.iter().map(u32::to_string).collect::<Vec<_>>().join(",")),
                None => idx,
            }
        })
        .collect::<Vec<_>>()
        .join(",")
}
