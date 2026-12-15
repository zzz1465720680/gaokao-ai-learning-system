# 新学科知识库接入与打包说明

本压缩包提取自「高考 AI 学习系统」，包含新学科（以物理为例）知识库建设的标准 Schema、模板与示例。

## 文件列表
1. `PROMPT_FOR_AI.md`：专门写给其他大模型的提示词，直接复制粘贴即可获得格式完全规范的 JSON。
2. `SCHEMA_SPEC.md`：详细的 24 字段定义与约束说明表。
3. `knowledge_card_template.json`：单张知识卡片的空白/注释模板。
4. `sample_physics_card.json`：物理标准知识卡参考示例（含 LaTeX 公式）。
5. `sample_english_card.json`：源系统运行中的真实英语卡片示例。

## 如何接入系统？
1. 将其他 AI 生成的 JSON 保存为文件，例如 `js/data/physicsKnowledgeBase.js`（格式为 `window.PHYSICS_KB = { "entries": [...] }`）。
2. 在系统界面中通过学科切换器直接载入即可。
