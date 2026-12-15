---
name: question-bank-intake
description: 采集高考/质检真题原卷（content/raw_papers/）、拆解录入五科独立题库（content/question_bank/）、裁剪配图、绑定 knowledge_id、审定原创好题及运行 qbank_gate 一键门禁时使用。
---

# 五科真题入库与扩题标准流水线

> 单一权威源：字段格式与已知坑见 [docs/29](../../../docs/29-题库扩展操作手册.md)；好题准则与负面清单见 [docs/26](../../../docs/26-写题与好题审定规范.md)；合规来源与进度表见 [docs/28](../../../docs/28-题库真题重建与入库计划.md)。机器红线由 `tools/qbank_gate.py` 强制校验。

## 一、人工判断红线

1. **严禁 AI 题冒充真题**：`origin: "sourced"` 须 100% 对应已归档原卷并通过 `audit_question_sources.py --strict`；确缺官方答案时单轮强模型求解验算后标 `answer_source: "ai_solved"`、`human_reviewed: false`；原创题 `id` 含 `ORIG`、`source` 含「原创」。
2. **合规寻源**：仅用 `docs/28` §3 公开通道或 `content/raw_papers/inbox/` 用户自备卷，不绕登录/付费墙/验证码，不对 VIP 站反复写脚本盲探。
3. **单卷闭环**：以单份试卷为单位收口，不写一次性 `tmp/setup_*` 胶水脚本；五科构建只写 `js/data/questionBank5.js`，绝不碰英语 `js/data/questionBank.js`。

## 二、单卷 6 步命令流

```sh
# 1. 查缺口 + 扫描远端/本地库存
python -X utf8 tools/qbank_scaffold.py --gaps
python -X utf8 tools/fetch_gaokao_paper.py --scan-remote --subject <学科>

# 2. 归档 + 预处理（掌上高考 / 自备 inbox / 已有原卷）
python -X utf8 tools/fetch_gaokao_paper.py --id <detail_id> --paper <paper_id> [--questions 14,23] [--sheet]
python -X utf8 tools/raw_papers.py --ingest-inbox
python -X utf8 tools/raw_papers.py --prepare --paper <paper_id> [--pages 1-8 --answer-pages 9-12] [--ocr]

# 3. 批量裁图验收（先 --extract-embedded 或 --grid-pages --auto-boxes，再 --batch spec.json）
python -X utf8 tools/crop_figure.py --batch spec.json

# 4. 补全 + 沙盒校验（快车道 --import-batch 或单卷 --hydrate + --verify-scaffold）
python -X utf8 tools/qbank_scaffold.py --import-batch tmp/batch.json --dry-run
python -X utf8 tools/qbank_scaffold.py --import-batch tmp/batch.json --finalize

# 5. 一键验收门禁（收口必全量）
python -X utf8 tools/qbank_gate.py

# 6. 同步文档事实与仓库卫生门禁
python -X utf8 tools/check_repo_hygiene.py --sync-facts
```
