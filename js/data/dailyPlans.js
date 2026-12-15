// 自动生成，请勿手改；改课程请编辑 tools/curriculum.py 后运行 tools/build_plan.py
window.DAILY_PLANS = {
 "days": [
  {
   "day": 1,
   "date": "2026-09-13",
   "weekday": "周日",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": true,
   "module": "H",
   "unitId": "P0-INIT",
   "unitName": "系统初始化",
   "objective": "确认档案与目标（120 分 / 5 小时 / Day 001 = 2026-09-13），跑通系统，准备明日诊断。",
   "estMinutes": 240,
   "blocks": [
    {
     "name": "档案与目标确认",
     "minutes": 90,
     "tasks": [
      {
       "id": "d1-b0-t0",
       "text": "核对学生档案：省份/试卷/现状 95/目标 120",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d1-b0-t1",
       "text": "阅读 Master Plan v1.0 与 Knowledge Map，确认阶段划分",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d1-b0-t2",
       "text": "标记待修正的 [DEFAULT] 项",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "setup"
    },
    {
     "name": "工具准备",
     "minutes": 90,
     "tasks": [
      {
       "id": "d1-b1-t0",
       "text": "建立错题本 / 素材本 / 辨析组本三本",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d1-b1-t1",
       "text": "选定词汇主表（700 基础词表 + 3500 词表）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "setup"
    },
    {
     "name": "环境跑通",
     "minutes": 60,
     "tasks": [
      {
       "id": "d1-b2-t0",
       "text": "在 Settings 页确认设置并保存",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d1-b2-t1",
       "text": "试填一次今日数据 + 生成今日报告",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "setup"
    }
   ],
   "reviewTasks": [],
   "assessment": [
    "系统检查",
    "档案完整、数据可保存、报告可生成"
   ],
   "completionCriteria": "完成档案确认与工具准备。",
   "nextDayDependency": "Day 002 开始全卷限时诊断（P0-001）。"
  },
  {
   "day": 2,
   "date": "2026-09-14",
   "weekday": "周一",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P0-001",
   "unitName": "全卷限时诊断",
   "objective": "在真实限时条件下取得客观题与写作的基线数据，作为能力评分与 Confidence 的唯一初始依据。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d2-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d2-b1-t0",
       "text": "全卷 120 分钟限时诊断（客观题 110 分部分）",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d2-b1-t1",
       "text": "应用文写作（限时 20 分钟）",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d2-b1-t2",
       "text": "读后续写（限时 30 分钟）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d2-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d2-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d2-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d2-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "诊断卷",
    "criteria": "完整完成客观题 + 应用文 + 续写；记录各题型得分与耗时"
   },
   "completionCriteria": "诊断卷（完整完成客观题 + 应用文 + 续写；记录各题型得分与耗时）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全卷限时诊断"
  },
  {
   "day": 3,
   "date": "2026-09-15",
   "weekday": "周二",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P0-001",
   "unitName": "全卷限时诊断",
   "objective": "在真实限时条件下取得客观题与写作的基线数据，作为能力评分与 Confidence 的唯一初始依据。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d3-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d3-b1-t0",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d3-b1-t1",
       "text": "能力基线评分（0–100）与 Confidence 标注",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d3-b1-t2",
       "text": "弱项排序与 Master Plan 校验",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d3-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d3-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d3-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d3-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "诊断卷",
    "criteria": "完整完成客观题 + 应用文 + 续写；记录各题型得分与耗时"
   },
   "completionCriteria": "诊断卷（完整完成客观题 + 应用文 + 续写；记录各题型得分与耗时）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：学习工具与纪律建立"
  },
  {
   "day": 4,
   "date": "2026-09-16",
   "weekday": "周三",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "H",
   "unitId": "P0-002",
   "unitName": "学习工具与纪律建立",
   "objective": "建立错题本、素材本、辨析组本与三色标记法；跑通每日闭环流程。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d4-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d4-b1-t0",
       "text": "错题本 / 素材本 / 辨析组本三本建立与分区",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d4-b1-t1",
       "text": "三色标记法规则落地（红/黄/绿）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d4-b1-t2",
       "text": "三步法纪律演练（完形）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "H",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d4-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d4-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d4-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d4-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "流程演练",
    "criteria": "能独立完成一次「学习→练习→测试→错题→归因→复习」闭环"
   },
   "completionCriteria": "流程演练（能独立完成一次「学习→练习→测试→错题→归因→复习」闭环）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：学习工具与纪律建立"
  },
  {
   "day": 5,
   "date": "2026-09-17",
   "weekday": "周四",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "H",
   "unitId": "P0-002",
   "unitName": "学习工具与纪律建立",
   "objective": "建立错题本、素材本、辨析组本与三色标记法；跑通每日闭环流程。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d5-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d5-b1-t0",
       "text": "词汇打卡流程与记忆法（新词40 + 复习80）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d5-b1-t1",
       "text": "每日闭环流程走查与打卡跑通",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d5-b1-t2",
       "text": "周回流夜流程演练",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "H",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d5-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d5-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d5-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d5-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "流程演练",
    "criteria": "能独立完成一次「学习→练习→测试→错题→归因→复习」闭环"
   },
   "completionCriteria": "流程演练（能独立完成一次「学习→练习→测试→错题→归因→复习」闭环）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：基础摸底专项"
  },
  {
   "day": 6,
   "date": "2026-09-18",
   "weekday": "周五",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "P0-003",
   "unitName": "基础摸底专项",
   "objective": "量化词汇量与语法/阅读/完形/续写分项基线，定位最薄弱模块。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d6-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d6-b1-t0",
       "text": "词汇量测评（700 基础词 + 3500 核心词抽样）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d6-b1-t1",
       "text": "语法诊断卷（覆盖 A–D 类考点）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d6-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d6-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d6-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d6-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "摸底卷",
    "criteria": "词汇量估算 + 语法诊断 + 各模块正确率"
   },
   "completionCriteria": "摸底卷（词汇量估算 + 语法诊断 + 各模块正确率）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：基础摸底专项"
  },
  {
   "day": 7,
   "date": "2026-09-19",
   "weekday": "周六",
   "week": 1,
   "phase": 0,
   "phaseName": "基础诊断",
   "weekTheme": "基础诊断",
   "weekTarget": "完成诊断卷并生成能力基线",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "P0-003",
   "unitName": "基础摸底专项",
   "objective": "量化词汇量与语法/阅读/完形/续写分项基线，定位最薄弱模块。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d7-b0-t0",
       "text": "词汇摸底与打卡流程建立（700 基础词表抽样）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 130,
     "tasks": [
      {
       "id": "d7-b1-t0",
       "text": "阅读 2 篇 + 完形 1 篇摸底计时",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d7-b1-t1",
       "text": "续写试写 1 篇（限时 30 分钟）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d7-b2-t0",
       "text": "阅读 2 篇摸底（计时）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d7-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d7-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d7-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "摸底卷",
    "criteria": "词汇量估算 + 语法诊断 + 各模块正确率"
   },
   "completionCriteria": "摸底卷（词汇量估算 + 语法诊断 + 各模块正确率）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 8,
   "date": "2026-09-20",
   "weekday": "周日",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-2",
   "unitName": "周回流夜（W2）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d8-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d8-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d8-b1-t0",
       "text": "本周达标线：语法填空 ≥12/15；从句 20 题 ≥80%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d8-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d8-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d8-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "语法填空 ≥12/15；从句 20 题 ≥80%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W3 新单元。"
  },
  {
   "day": 9,
   "date": "2026-09-21",
   "weekday": "周一",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-001",
   "unitName": "句子结构基础与三大从句",
   "objective": "能划分句子成分、识别主谓宾，正确选择定语/名词性/状语从句关系词，为语法填空与长难句打地基。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d9-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d9-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d9-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d9-b1-t0",
       "text": "五种基本句型与句子成分划分",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d9-b1-t1",
       "text": "找谓语定主干：长句拆分演练",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d9-b1-t2",
       "text": "定语从句关系词选择流程",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d9-b1-t3",
       "text": "真题句例对照分析",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d9-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d9-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d9-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d9-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d9-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "从句专项 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "从句专项 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：句子结构基础与三大从句"
  },
  {
   "day": 10,
   "date": "2026-09-22",
   "weekday": "周二",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-001",
   "unitName": "句子结构基础与三大从句",
   "objective": "能划分句子成分、识别主谓宾，正确选择定语/名词性/状语从句关系词，为语法填空与长难句打地基。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d10-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d10-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d10-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d10-b1-t0",
       "text": "名词性从句：that vs what 辨析",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d10-b1-t1",
       "text": "状语从句与并列句辨析",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d10-b1-t2",
       "text": "从句专项练习 20 题",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d10-b1-t3",
       "text": "错题归因 + 从句判断流程默写",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d10-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d10-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d10-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d10-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d10-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "从句专项 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "从句专项 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：时态与语态系统"
  },
  {
   "day": 11,
   "date": "2026-09-23",
   "weekday": "周三",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-002",
   "unitName": "时态与语态系统",
   "objective": "建立时间轴思维，能在语篇中判定时态与主被动，掌握完成时与主谓一致。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d11-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d11-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d11-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d11-b1-t0",
       "text": "时间轴与十种时态标志词",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d11-b1-t1",
       "text": "一般/进行/完成三组对比",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d11-b1-t2",
       "text": "练习 20 题",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d11-b1-t3",
       "text": "真题句时态标注",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d11-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d11-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d11-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d11-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d11-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "时态语态混合 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "时态语态混合 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：时态与语态系统"
  },
  {
   "day": 12,
   "date": "2026-09-24",
   "weekday": "周四",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-002",
   "unitName": "时态与语态系统",
   "objective": "建立时间轴思维，能在语篇中判定时态与主被动，掌握完成时与主谓一致。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d12-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d12-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d12-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d12-b1-t0",
       "text": "被动语态构建：be done 与主被动判断",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d12-b1-t1",
       "text": "完成时被动与情态被动",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d12-b1-t2",
       "text": "练习 20 题",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d12-b1-t3",
       "text": "错题归因",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d12-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d12-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d12-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d12-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d12-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "时态语态混合 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "时态语态混合 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：时态与语态系统"
  },
  {
   "day": 13,
   "date": "2026-09-25",
   "weekday": "周五",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-002",
   "unitName": "时态与语态系统",
   "objective": "建立时间轴思维，能在语篇中判定时态与主被动，掌握完成时与主谓一致。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d13-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d13-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d13-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d13-b1-t0",
       "text": "主谓一致（就近/就远/集合名词）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d13-b1-t1",
       "text": "时态混合判断流程",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d13-b1-t2",
       "text": "综合练习 25 题",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d13-b1-t3",
       "text": "错题归因 + 流程默写",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d13-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d13-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d13-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d13-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d13-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "时态语态混合 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "时态语态混合 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：非谓语动词系统"
  },
  {
   "day": 14,
   "date": "2026-09-26",
   "weekday": "周六",
   "week": 2,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·时态语态 + 句子结构",
   "weekTarget": "语法填空 ≥12/15；从句 20 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-003",
   "unitName": "非谓语动词系统",
   "objective": "掌握不定式/动名词/分词的用法与三选一判断流程，能识别「一句两谓语」等高频错误。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d14-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d14-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d14-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d14-b1-t0",
       "text": "不定式功能：表目的/作宾语/作定语/结果状语",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d14-b1-t1",
       "text": "不定式 vs 动名词意义差异（remember/forget/stop）",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d14-b1-t2",
       "text": "练习 20 题",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d14-b1-t3",
       "text": "真题句例分析",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d14-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d14-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d14-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d14-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d14-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "非谓语专项 25 题",
    "criteria": "≥80%；三选一流程能口述"
   },
   "completionCriteria": "非谓语专项 25 题（≥80%；三选一流程能口述）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 15,
   "date": "2026-09-27",
   "weekday": "周日",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-3",
   "unitName": "周回流夜（W3）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d15-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d15-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d15-b1-t0",
       "text": "本周达标线：非谓语 25 题 ≥80%；语法填空 ≥12/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d15-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d15-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d15-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "非谓语 25 题 ≥80%；语法填空 ≥12/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W4 新单元。"
  },
  {
   "day": 16,
   "date": "2026-09-28",
   "weekday": "周一",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-003",
   "unitName": "非谓语动词系统",
   "objective": "掌握不定式/动名词/分词的用法与三选一判断流程，能识别「一句两谓语」等高频错误。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d16-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d16-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d16-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d16-b1-t0",
       "text": "动名词功能与固定搭配（enjoy/suggest/avoid/mind）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d16-b1-t1",
       "text": "动名词复合结构与完成式",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d16-b1-t2",
       "text": "练习 20 题",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d16-b1-t3",
       "text": "错题归因",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d16-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d16-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d16-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d16-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d16-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "非谓语专项 25 题",
    "criteria": "≥80%；三选一流程能口述"
   },
   "completionCriteria": "非谓语专项 25 题（≥80%；三选一流程能口述）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：非谓语动词系统"
  },
  {
   "day": 17,
   "date": "2026-09-29",
   "weekday": "周二",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-003",
   "unitName": "非谓语动词系统",
   "objective": "掌握不定式/动名词/分词的用法与三选一判断流程，能识别「一句两谓语」等高频错误。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d17-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d17-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d17-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d17-b1-t0",
       "text": "现在分词 vs 过去分词：主动进行 / 被动完成",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d17-b1-t1",
       "text": "逻辑主语判定方法",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d17-b1-t2",
       "text": "练习 20 题",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d17-b1-t3",
       "text": "真题句例分析",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d17-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d17-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d17-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d17-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d17-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "非谓语专项 25 题",
    "criteria": "≥80%；三选一流程能口述"
   },
   "completionCriteria": "非谓语专项 25 题（≥80%；三选一流程能口述）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：非谓语动词系统"
  },
  {
   "day": 18,
   "date": "2026-09-30",
   "weekday": "周三",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "B",
   "unitId": "B-003",
   "unitName": "非谓语动词系统",
   "objective": "掌握不定式/动名词/分词的用法与三选一判断流程，能识别「一句两谓语」等高频错误。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d18-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d18-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d18-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d18-b1-t0",
       "text": "非谓语三选一判断流程固化",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d18-b1-t1",
       "text": "非谓语综合练习 25 题",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d18-b1-t2",
       "text": "高频错误清单自查（两句一谓语/悬垂）",
       "minutes": 25,
       "done": false
      },
      {
       "id": "d18-b1-t3",
       "text": "流程默写 + 错题归因",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "B",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d18-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d18-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d18-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d18-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d18-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "非谓语专项 25 题",
    "criteria": "≥80%；三选一流程能口述"
   },
   "completionCriteria": "非谓语专项 25 题（≥80%；三选一流程能口述）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·有提示词·时态语态"
  },
  {
   "day": 19,
   "date": "2026-10-01",
   "weekday": "周四",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-001",
   "unitName": "语法填空·有提示词·时态语态",
   "objective": "用四步判断流程（时间状语→主被动→时态→主将从现）稳定拿分。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d19-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d19-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d19-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d19-b1-t0",
       "text": "四步判断流程拆解与示范",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d19-b1-t1",
       "text": "真题拆解 3 篇（该考点空逐空讲）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d19-b1-t2",
       "text": "限时 1 篇实训",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d19-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d19-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d19-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d19-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d19-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇（真题风格）",
    "criteria": "该考点空全对"
   },
   "completionCriteria": "语法填空整篇（真题风格）（该考点空全对）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·有提示词·时态语态"
  },
  {
   "day": 20,
   "date": "2026-10-02",
   "weekday": "周五",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-001",
   "unitName": "语法填空·有提示词·时态语态",
   "objective": "用四步判断流程（时间状语→主被动→时态→主将从现）稳定拿分。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d20-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d20-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d20-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d20-b1-t0",
       "text": "限时 2 篇实训",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d20-b1-t1",
       "text": "错题归因到考点编号（E1.1）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d20-b1-t2",
       "text": "判断流程复述默写",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d20-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d20-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d20-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d20-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d20-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇（真题风格）",
    "criteria": "该考点空全对"
   },
   "completionCriteria": "语法填空整篇（真题风格）（该考点空全对）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·有提示词·非谓语"
  },
  {
   "day": 21,
   "date": "2026-10-03",
   "weekday": "周六",
   "week": 3,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·非谓语 + 时态语态",
   "weekTarget": "非谓语 25 题 ≥80%；语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-002",
   "unitName": "语法填空·有提示词·非谓语",
   "objective": "在语篇中稳定判定 doing / done / to do，避免写出第二个谓语。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d21-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d21-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d21-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d21-b1-t0",
       "text": "三选一流程与逻辑主语判定复习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d21-b1-t1",
       "text": "真题拆解 3 篇（非谓语空逐空讲）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d21-b1-t2",
       "text": "限时 1 篇实训",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d21-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d21-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d21-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d21-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d21-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "非谓语空 ≥90% 正确"
   },
   "completionCriteria": "语法填空整篇（非谓语空 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 22,
   "date": "2026-10-04",
   "weekday": "周日",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-4",
   "unitName": "周回流夜（W4）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d22-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d22-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d22-b1-t0",
       "text": "本周达标线：语法填空 ≥12/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d22-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d22-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d22-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "语法填空 ≥12/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W5 新单元。"
  },
  {
   "day": 23,
   "date": "2026-10-05",
   "weekday": "周一",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-002",
   "unitName": "语法填空·有提示词·非谓语",
   "objective": "在语篇中稳定判定 doing / done / to do，避免写出第二个谓语。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d23-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d23-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d23-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d23-b1-t0",
       "text": "限时 2 篇实训",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d23-b1-t1",
       "text": "错题归因（区分「不会」与「粗心」）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d23-b1-t2",
       "text": "流程默写",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d23-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d23-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d23-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d23-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d23-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "非谓语空 ≥90% 正确"
   },
   "completionCriteria": "语法填空整篇（非谓语空 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·有提示词·词性转换"
  },
  {
   "day": 24,
   "date": "2026-10-06",
   "weekday": "周二",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-003",
   "unitName": "语法填空·有提示词·词性转换",
   "objective": "按空格在句中的位置职能判断词性，熟记高频后缀与反义前缀。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d24-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d24-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d24-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d24-b1-t0",
       "text": "位置职能定词性（名词/形容词/副词）",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d24-b1-t1",
       "text": "高频后缀 -ment/-ness/-tion/-ful/-ous/-ive/-ly",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d24-b1-t2",
       "text": "真题拆解 2 篇",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d24-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d24-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d24-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d24-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d24-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "词性转换空 ≥90% 正确"
   },
   "completionCriteria": "语法填空整篇（词性转换空 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·有提示词·词性转换"
  },
  {
   "day": 25,
   "date": "2026-10-07",
   "weekday": "周三",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-003",
   "unitName": "语法填空·有提示词·词性转换",
   "objective": "按空格在句中的位置职能判断词性，熟记高频后缀与反义前缀。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d25-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d25-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d25-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d25-b1-t0",
       "text": "反义前缀 dis-/un-/in-/im- 与拼写易错词",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d25-b1-t1",
       "text": "限时 2 篇实训",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d25-b1-t2",
       "text": "错题归因 + 后缀默写",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d25-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d25-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d25-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d25-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d25-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "词性转换空 ≥90% 正确"
   },
   "completionCriteria": "语法填空整篇（词性转换空 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·无提示词·冠词与介词"
  },
  {
   "day": 26,
   "date": "2026-10-08",
   "weekday": "周四",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-004",
   "unitName": "语法填空·无提示词·冠词与介词",
   "objective": "无提示词空先问「缺什么职能词」，掌握泛指/特指与高频介词搭配。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d26-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d26-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d26-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d26-b1-t0",
       "text": "冠词 a/an/the：泛指首次 vs 特指再次",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d26-b1-t1",
       "text": "发音决定 an（an hour / a university）",
       "minutes": 25,
       "done": false
      },
      {
       "id": "d26-b1-t2",
       "text": "介词固定搭配表（on time/in addition/by accident）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d26-b1-t3",
       "text": "真题拆解 2 篇",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d26-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d26-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d26-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d26-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d26-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "冠词/介词空 ≥85% 正确"
   },
   "completionCriteria": "语法填空整篇（冠词/介词空 ≥85% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·无提示词·冠词与介词"
  },
  {
   "day": 27,
   "date": "2026-10-09",
   "weekday": "周五",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-004",
   "unitName": "语法填空·无提示词·冠词与介词",
   "objective": "无提示词空先问「缺什么职能词」，掌握泛指/特指与高频介词搭配。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d27-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d27-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d27-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d27-b1-t0",
       "text": "限时 2 篇实训",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d27-b1-t1",
       "text": "错题归因归纳「空的位置 → 职能词」决策表",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d27-b1-t2",
       "text": "决策表默写",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d27-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d27-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d27-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d27-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d27-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "冠词/介词空 ≥85% 正确"
   },
   "completionCriteria": "语法填空整篇（冠词/介词空 ≥85% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·无提示词·代词与连接词"
  },
  {
   "day": 28,
   "date": "2026-10-10",
   "weekday": "周六",
   "week": 4,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·词性转换 + 冠词介词",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-005",
   "unitName": "语法填空·无提示词·代词与连接词",
   "objective": "用「两问定位」区分代词指代与从句连接词，攻克 that/what 混用。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d28-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d28-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d28-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d28-b1-t0",
       "text": "代词 it/they/them/those/one 指代判定",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d28-b1-t1",
       "text": "从句缺成分 → what/who/which；不缺 → that/which",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d28-b1-t2",
       "text": "真题拆解 2 篇",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d28-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d28-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d28-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d28-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d28-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "代词/连接词空 ≥85% 正确"
   },
   "completionCriteria": "语法填空整篇（代词/连接词空 ≥85% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 29,
   "date": "2026-10-11",
   "weekday": "周日",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-5",
   "unitName": "周回流夜（W5）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d29-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d29-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d29-b1-t0",
       "text": "本周达标线：语法填空 ≥12/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d29-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d29-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d29-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "语法填空 ≥12/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W6 新单元。"
  },
  {
   "day": 30,
   "date": "2026-10-12",
   "weekday": "周一",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-005",
   "unitName": "语法填空·无提示词·代词与连接词",
   "objective": "用「两问定位」区分代词指代与从句连接词，攻克 that/what 混用。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d30-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d30-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d30-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d30-b1-t0",
       "text": "关系副词 where/when/why 与 whatever/whoever",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d30-b1-t1",
       "text": "限时 2 篇实训",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d30-b1-t2",
       "text": "错题归因 + 判断流程默写",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d30-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d30-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d30-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d30-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d30-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "代词/连接词空 ≥85% 正确"
   },
   "completionCriteria": "语法填空整篇（代词/连接词空 ≥85% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空·无提示词·并列与逻辑词"
  },
  {
   "day": 31,
   "date": "2026-10-13",
   "weekday": "周二",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "E-006",
   "unitName": "语法填空·无提示词·并列与逻辑词",
   "objective": "识别并列连词与句首逻辑词，掌握 or 表「否则」等近年常考用法。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d31-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d31-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d31-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d31-b1-t0",
       "text": "并列连词 both...and / either...or / not only...but also",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d31-b1-t1",
       "text": "句首逻辑词：因果/转折/递进/让步",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d31-b1-t2",
       "text": "or 表否则与祈使句搭配",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d31-b1-t3",
       "text": "限时 1 篇实训 + 归因",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d31-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d31-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d31-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d31-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d31-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空整篇",
    "criteria": "逻辑词空 ≥85% 正确"
   },
   "completionCriteria": "语法填空整篇（逻辑词空 ≥85% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·三段式结构与功能句"
  },
  {
   "day": 32,
   "date": "2026-10-14",
   "weekday": "周三",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-001",
   "unitName": "应用文·三段式结构与功能句",
   "objective": "掌握约 80 词应用文的三段式骨架与万能功能句，做到「要点不漏、结构清晰」。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d32-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d32-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d32-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d32-b1-t0",
       "text": "三段式结构：身份+目的 / 2–3 要点 / 期待回复",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d32-b1-t1",
       "text": "万能功能句背诵（目的/建议/结尾）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d32-b1-t2",
       "text": "范文骨架拆解 3 篇",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d32-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d32-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d32-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d32-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d32-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 1 篇",
    "criteria": "四要素齐全，≥11/15"
   },
   "completionCriteria": "应用文 1 篇（四要素齐全，≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·三段式结构与功能句"
  },
  {
   "day": 33,
   "date": "2026-10-15",
   "weekday": "周四",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-001",
   "unitName": "应用文·三段式结构与功能句",
   "objective": "掌握约 80 词应用文的三段式骨架与万能功能句，做到「要点不漏、结构清晰」。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d33-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d33-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d33-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d33-b1-t0",
       "text": "按骨架写 1 篇（限时 20 分钟）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d33-b1-t1",
       "text": "对照要点清单自评与逐句修改",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d33-b1-t2",
       "text": "功能句默写",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d33-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d33-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d33-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d33-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d33-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 1 篇",
    "criteria": "四要素齐全，≥11/15"
   },
   "completionCriteria": "应用文 1 篇（四要素齐全，≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·格式规范与降档雷区"
  },
  {
   "day": 34,
   "date": "2026-10-16",
   "weekday": "周五",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-002",
   "unitName": "应用文·格式规范与降档雷区",
   "objective": "杜绝漏称呼/落款、字数不足、时态混乱、中式直译四类降档失分。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d34-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d34-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d34-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d34-b1-t0",
       "text": "称呼/正文/落款格式规范",
       "minutes": 25,
       "done": false
      },
      {
       "id": "d34-b1-t1",
       "text": "四类雷区案例对照",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d34-b1-t2",
       "text": "中式直译改写练习（10 句）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d34-b1-t3",
       "text": "限时 1 篇 + 自查清单过一遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d34-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d34-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d34-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d34-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d34-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 1 篇",
    "criteria": "无格式失分项"
   },
   "completionCriteria": "应用文 1 篇（无格式失分项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·各类型信函"
  },
  {
   "day": 35,
   "date": "2026-10-17",
   "weekday": "周六",
   "week": 5,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "语法填空·代词连接词 + 并列逻辑",
   "weekTarget": "语法填空 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-003",
   "unitName": "应用文·各类型信函",
   "objective": "覆盖建议信/邀请信/申请信/感谢信/通知五类，形成可迁移的写作流程。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d35-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d35-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d35-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d35-b1-t0",
       "text": "建议信 + 邀请信：要点展开与语气",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d35-b1-t1",
       "text": "各写 1 篇骨架（限时 15 分钟/篇）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d35-b1-t2",
       "text": "对照范文修改",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d35-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d35-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d35-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d35-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d35-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 36,
   "date": "2026-10-18",
   "weekday": "周日",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-6",
   "unitName": "周回流夜（W6）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d36-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d36-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d36-b1-t0",
       "text": "本周达标线：应用文 ≥11/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d36-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d36-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d36-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "应用文 ≥11/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W7 新单元。"
  },
  {
   "day": 37,
   "date": "2026-10-19",
   "weekday": "周一",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-003",
   "unitName": "应用文·各类型信函",
   "objective": "覆盖建议信/邀请信/申请信/感谢信/通知五类，形成可迁移的写作流程。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d37-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d37-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d37-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d37-b1-t0",
       "text": "申请信 + 感谢信：个人信息与情感表达",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d37-b1-t1",
       "text": "各写 1 篇（限时 20 分钟/篇）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d37-b1-t2",
       "text": "对照范文修改",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d37-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d37-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d37-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d37-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d37-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·各类型信函"
  },
  {
   "day": 38,
   "date": "2026-10-20",
   "weekday": "周二",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-003",
   "unitName": "应用文·各类型信函",
   "objective": "覆盖建议信/邀请信/申请信/感谢信/通知五类，形成可迁移的写作流程。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d38-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d38-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d38-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d38-b1-t0",
       "text": "通知类（含变更类三步走：原计划被动 + 新安排 + 歉意）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d38-b1-t1",
       "text": "写 1 篇变更通知（限时 20 分钟）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d38-b1-t2",
       "text": "五类信函功能句总默写",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d38-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d38-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d38-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d38-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d38-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·句式升级"
  },
  {
   "day": 39,
   "date": "2026-10-21",
   "weekday": "周三",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-004",
   "unitName": "应用文·句式升级",
   "objective": "在模板正确的基础上用「一处非谓语 + 一处强调/倒装 + 一处高级衔接」再提 2 分。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d39-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d39-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d39-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d39-b1-t0",
       "text": "升级三处法讲解与示例",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d39-b1-t1",
       "text": "10 组原句升级改写",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d39-b1-t2",
       "text": "升级后自查语法硬伤",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d39-b1-t3",
       "text": "整合进 1 篇成文",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d39-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d39-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d39-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d39-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d39-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "升级对比练习",
    "criteria": "10 组原句 → 升级句，句句无语法错"
   },
   "completionCriteria": "升级对比练习（10 组原句 → 升级句，句句无语法错）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空整篇限时实训"
  },
  {
   "day": 40,
   "date": "2026-10-22",
   "weekday": "周四",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-001",
   "unitName": "语法填空整篇限时实训",
   "objective": "把 6 个考点整合为稳定得分能力，达成 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d40-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d40-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d40-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d40-b1-t0",
       "text": "限时 2 篇（10 分钟/篇）+ 逐空归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d40-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d40-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d40-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d40-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d40-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空 6 篇限时",
    "criteria": "平均 ≥12/15，考点错误率 <15%"
   },
   "completionCriteria": "语法填空 6 篇限时（平均 ≥12/15，考点错误率 <15%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空整篇限时实训"
  },
  {
   "day": 41,
   "date": "2026-10-23",
   "weekday": "周五",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-001",
   "unitName": "语法填空整篇限时实训",
   "objective": "把 6 个考点整合为稳定得分能力，达成 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d41-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d41-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d41-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d41-b1-t0",
       "text": "限时 2 篇 + 按考点统计错误分布",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d41-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d41-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d41-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d41-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d41-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空 6 篇限时",
    "criteria": "平均 ≥12/15，考点错误率 <15%"
   },
   "completionCriteria": "语法填空 6 篇限时（平均 ≥12/15，考点错误率 <15%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：语法填空整篇限时实训"
  },
  {
   "day": 42,
   "date": "2026-10-24",
   "weekday": "周六",
   "week": 6,
   "phase": 1,
   "phaseName": "词汇筑基 + 语法填空规律",
   "weekTheme": "应用文五类信函 + 句式升级",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-001",
   "unitName": "语法填空整篇限时实训",
   "objective": "把 6 个考点整合为稳定得分能力，达成 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 60,
     "tasks": [
      {
       "id": "d42-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d42-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d42-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d42-b1-t0",
       "text": "限时 2 篇 + 最弱考点回炉 + 阶段自评",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 60,
     "tasks": [
      {
       "id": "d42-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d42-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 24,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d42-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d42-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d42-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "语法填空 6 篇限时",
    "criteria": "平均 ≥12/15，考点错误率 <15%"
   },
   "completionCriteria": "语法填空 6 篇限时（平均 ≥12/15，考点错误率 <15%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 43,
   "date": "2026-10-25",
   "weekday": "周日",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-1",
   "unitName": "Phase 1 阶段测试：词汇筑基 + 语法填空规律",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d43-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d43-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d43-b1-t0",
       "text": "对照通过标准：语法填空 ≥12/15；应用文 ≥11/15",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d43-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d43-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d43-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d43-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "语法填空整篇限时 + 应用文成篇",
    "语法填空 ≥12/15；应用文 ≥11/15"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M1 里程碑对照：2026-10-25 客观题 ≥75 / 写作 ≥24 / 总分 ≈100"
  },
  {
   "day": 44,
   "date": "2026-10-26",
   "weekday": "周一",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-001",
   "unitName": "阅读·细节理解·关键词定位",
   "objective": "用「不可替换词」定位 + 同义替换比对稳定拿下细节题。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d44-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d44-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d44-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d44-b1-t0",
       "text": "关键词定位法：人名/数字/专有名词",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d44-b1-t1",
       "text": "回原文定位与逐项比对示范",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d44-b1-t2",
       "text": "真题 4 题精做",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d44-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d44-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d44-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d44-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d44-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "细节题 12 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "细节题 12 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·细节理解·关键词定位"
  },
  {
   "day": 45,
   "date": "2026-10-27",
   "weekday": "周二",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-001",
   "unitName": "阅读·细节理解·关键词定位",
   "objective": "用「不可替换词」定位 + 同义替换比对稳定拿下细节题。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d45-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d45-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d45-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d45-b1-t0",
       "text": "同义替换识别（benefit ↔ do good to）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d45-b1-t1",
       "text": "真题 6 题精做",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d45-b1-t2",
       "text": "错题标注定位失误 vs 理解失误",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d45-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d45-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d45-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d45-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d45-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "细节题 12 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "细节题 12 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·细节理解·关键词定位"
  },
  {
   "day": 46,
   "date": "2026-10-28",
   "weekday": "周三",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-001",
   "unitName": "阅读·细节理解·关键词定位",
   "objective": "用「不可替换词」定位 + 同义替换比对稳定拿下细节题。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d46-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d46-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d46-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d46-b1-t0",
       "text": "限时 8 题（7 分钟/篇）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d46-b1-t1",
       "text": "错题归因 + 定位流程默写",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d46-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d46-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d46-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d46-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d46-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "细节题 12 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "细节题 12 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·细节理解·四大陷阱"
  },
  {
   "day": 47,
   "date": "2026-10-29",
   "weekday": "周四",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-002",
   "unitName": "阅读·细节理解·四大陷阱",
   "objective": "识别张冠李戴/程度扩大/无中生有/正反混淆，不再被「眼熟选项」骗。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d47-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d47-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d47-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d47-b1-t0",
       "text": "四大陷阱逐类讲解与例证",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d47-b1-t1",
       "text": "真题 6 题：给每个错项贴陷阱标签",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d47-b1-t2",
       "text": "总结「原词照搬常是陷阱」",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d47-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d47-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d47-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d47-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d47-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "陷阱识别 10 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "陷阱识别 10 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·细节理解·四大陷阱"
  },
  {
   "day": 48,
   "date": "2026-10-30",
   "weekday": "周五",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-002",
   "unitName": "阅读·细节理解·四大陷阱",
   "objective": "识别张冠李戴/程度扩大/无中生有/正反混淆，不再被「眼熟选项」骗。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d48-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d48-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d48-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d48-b1-t0",
       "text": "限时 8 题 + 逐项标注陷阱类型",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d48-b1-t1",
       "text": "错题归因统计",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d48-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d48-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d48-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d48-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d48-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "陷阱识别 10 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "陷阱识别 10 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·推理判断·证据链"
  },
  {
   "day": 49,
   "date": "2026-10-31",
   "weekday": "周六",
   "week": 7,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·细节理解（定位 + 陷阱）",
   "weekTarget": "细节题 12 题 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-003",
   "unitName": "阅读·推理判断·证据链",
   "objective": "所有推断都能指出原文证据，排除「常识对但原文无关」的选项。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d49-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d49-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d49-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d49-b1-t0",
       "text": "三类合法推理：数据→趋势 / 行为→态度 / 对比→差异",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d49-b1-t1",
       "text": "真题 4 题：写出证据链",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d49-b1-t2",
       "text": "排除常识干扰项",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d49-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d49-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d49-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d49-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d49-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "推理题 10 题",
    "criteria": "≥75%，每题能写出证据句"
   },
   "completionCriteria": "推理题 10 题（≥75%，每题能写出证据句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 50,
   "date": "2026-11-01",
   "weekday": "周日",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-8",
   "unitName": "周回流夜（W8）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d50-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d50-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d50-b1-t0",
       "text": "本周达标线：推理 ≥75%，主旨 ≥80%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d50-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d50-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d50-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "推理 ≥75%，主旨 ≥80%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W9 新单元。"
  },
  {
   "day": 51,
   "date": "2026-11-02",
   "weekday": "周一",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-003",
   "unitName": "阅读·推理判断·证据链",
   "objective": "所有推断都能指出原文证据，排除「常识对但原文无关」的选项。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d51-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d51-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d51-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d51-b1-t0",
       "text": "真题 6 题：逐题写证据句",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d51-b1-t1",
       "text": "错题归因（过度推断 vs 证据不足）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d51-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d51-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d51-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d51-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d51-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "推理题 10 题",
    "criteria": "≥75%，每题能写出证据句"
   },
   "completionCriteria": "推理题 10 题（≥75%，每题能写出证据句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·推理判断·证据链"
  },
  {
   "day": 52,
   "date": "2026-11-03",
   "weekday": "周二",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-003",
   "unitName": "阅读·推理判断·证据链",
   "objective": "所有推断都能指出原文证据，排除「常识对但原文无关」的选项。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d52-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d52-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d52-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d52-b1-t0",
       "text": "限时 8 题 + 证据句抽查",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d52-b1-t1",
       "text": "推理题判断流程默写",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d52-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d52-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d52-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d52-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d52-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "推理题 10 题",
    "criteria": "≥75%，每题能写出证据句"
   },
   "completionCriteria": "推理题 10 题（≥75%，每题能写出证据句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·主旨大意与标题"
  },
  {
   "day": 53,
   "date": "2026-11-04",
   "weekday": "周三",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-004",
   "unitName": "阅读·主旨大意与标题",
   "objective": "用「各段首句串读」快速定主旨，用三标准排除过宽/过窄标题。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d53-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d53-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d53-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d53-b1-t0",
       "text": "主旨句位置：首段末句 > 末段 > 各段首句",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d53-b1-t1",
       "text": "标题三标准与过宽/过窄案例",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d53-b1-t2",
       "text": "真题 3 题精做",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d53-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d53-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d53-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d53-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d53-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "主旨/标题题 8 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "主旨/标题题 8 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·主旨大意与标题"
  },
  {
   "day": 54,
   "date": "2026-11-05",
   "weekday": "周四",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-004",
   "unitName": "阅读·主旨大意与标题",
   "objective": "用「各段首句串读」快速定主旨，用三标准排除过宽/过窄标题。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d54-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d54-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d54-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d54-b1-t0",
       "text": "各段首句串读法演练（说明文/议论文各 1 篇）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d54-b1-t1",
       "text": "真题 5 题精做",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d54-b1-t2",
       "text": "错题归因",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d54-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d54-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d54-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d54-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d54-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "主旨/标题题 8 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "主旨/标题题 8 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·主旨大意与标题"
  },
  {
   "day": 55,
   "date": "2026-11-06",
   "weekday": "周五",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-004",
   "unitName": "阅读·主旨大意与标题",
   "objective": "用「各段首句串读」快速定主旨，用三标准排除过宽/过窄标题。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d55-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d55-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d55-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d55-b1-t0",
       "text": "限时 8 题 + 结构图默写",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d55-b1-t1",
       "text": "主旨题流程默写",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d55-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d55-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d55-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d55-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d55-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "主旨/标题题 8 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "主旨/标题题 8 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·词义猜测·四线索"
  },
  {
   "day": 56,
   "date": "2026-11-07",
   "weekday": "周六",
   "week": 8,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·推理判断 + 主旨标题",
   "weekTarget": "推理 ≥75%，主旨 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-005",
   "unitName": "阅读·词义猜测·四线索",
   "objective": "按定义/举例/对比/因果四线索猜词，并代入原句检验。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d56-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d56-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d56-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d56-b1-t0",
       "text": "四线索按序排查 + 破折号/or/that is",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d56-b1-t1",
       "text": "真题 5 题精做（区分熟词生义）",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d56-b1-t2",
       "text": "总结「背过的第一词义常是陷阱」",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d56-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d56-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d56-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d56-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d56-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "猜词题 10 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "猜词题 10 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 57,
   "date": "2026-11-08",
   "weekday": "周日",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-9",
   "unitName": "周回流夜（W9）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d57-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d57-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d57-b1-t0",
       "text": "本周达标线：猜词/态度 ≥80%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d57-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d57-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d57-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "猜词/态度 ≥80%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W10 新单元。"
  },
  {
   "day": 58,
   "date": "2026-11-09",
   "weekday": "周一",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-005",
   "unitName": "阅读·词义猜测·四线索",
   "objective": "按定义/举例/对比/因果四线索猜词，并代入原句检验。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d58-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d58-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d58-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d58-b1-t0",
       "text": "限时 8 题 + 逐题标注所用线索",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d58-b1-t1",
       "text": "错题归因",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d58-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d58-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d58-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d58-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d58-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "猜词题 10 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "猜词题 10 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·作者观点态度"
  },
  {
   "day": 59,
   "date": "2026-11-10",
   "weekday": "周二",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-006",
   "unitName": "阅读·作者观点态度",
   "objective": "用态度词三档库判定作者态度，抓住转折/让步句后半句。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d59-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d59-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d59-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d59-b1-t0",
       "text": "积极/消极/中性态度词三档库",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d59-b1-t1",
       "text": "转折让步句后半句定真态度",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d59-b1-t2",
       "text": "indifferent 为何几乎永远是干扰项",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d59-b1-t3",
       "text": "真题 4 题",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d59-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d59-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d59-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d59-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d59-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "态度题 8 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "态度题 8 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·作者观点态度"
  },
  {
   "day": 60,
   "date": "2026-11-11",
   "weekday": "周三",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-006",
   "unitName": "阅读·作者观点态度",
   "objective": "用态度词三档库判定作者态度，抓住转折/让步句后半句。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d60-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d60-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d60-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d60-b1-t0",
       "text": "限时 8 题 + 归因",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d60-b1-t1",
       "text": "态度词库默写",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d60-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d60-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d60-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d60-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d60-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "态度题 8 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "态度题 8 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：七选五·逻辑衔接定位"
  },
  {
   "day": 61,
   "date": "2026-11-12",
   "weekday": "周四",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-007",
   "unitName": "七选五·逻辑衔接定位",
   "objective": "用「逻辑一致 + 词汇复现 + 代词指代」三步判定七选五，段首空统领下文、段尾空总结上文。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d61-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d61-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d61-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d61-b1-t0",
       "text": "做题顺序：先看空前空后，再看选项",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d61-b1-t1",
       "text": "逻辑一致：因果/转折同向延续",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d61-b1-t2",
       "text": "真题 1 篇精做",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d61-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d61-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d61-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d61-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d61-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 3 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 3 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：七选五·逻辑衔接定位"
  },
  {
   "day": 62,
   "date": "2026-11-13",
   "weekday": "周五",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-007",
   "unitName": "七选五·逻辑衔接定位",
   "objective": "用「逻辑一致 + 词汇复现 + 代词指代」三步判定七选五，段首空统领下文、段尾空总结上文。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d62-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d62-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d62-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d62-b1-t0",
       "text": "词汇复现（原词/同义/上义词）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d62-b1-t1",
       "text": "代词指代锁定与就近原则",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d62-b1-t2",
       "text": "真题 2 篇精做",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d62-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d62-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d62-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d62-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d62-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 3 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 3 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：七选五·逻辑衔接定位"
  },
  {
   "day": 63,
   "date": "2026-11-14",
   "weekday": "周六",
   "week": 9,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "阅读·词义猜测 + 作者态度",
   "weekTarget": "猜词/态度 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-007",
   "unitName": "七选五·逻辑衔接定位",
   "objective": "用「逻辑一致 + 词汇复现 + 代词指代」三步判定七选五，段首空统领下文、段尾空总结上文。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d63-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d63-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d63-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d63-b1-t0",
       "text": "限时 2 篇（8 分钟/篇）+ 归因",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d63-b1-t1",
       "text": "段首空/段尾空判定口诀默写",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d63-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d63-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d63-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d63-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d63-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 3 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 3 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 64,
   "date": "2026-11-15",
   "weekday": "周日",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-10",
   "unitName": "周回流夜（W10）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d64-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d64-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d64-b1-t0",
       "text": "本周达标线：七选五每篇 ≥4/5",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d64-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d64-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d64-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "七选五每篇 ≥4/5"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W11 新单元。"
  },
  {
   "day": 65,
   "date": "2026-11-16",
   "weekday": "周一",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-008",
   "unitName": "七选五·代词指代强化",
   "objective": "凡出现 they/it/this method 必能找到先行词，找不到即排除。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d65-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d65-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d65-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d65-b1-t0",
       "text": "指代词先行词匹配单复数训练",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d65-b1-t1",
       "text": "两个空疑似同选项时的就近原则",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d65-b1-t2",
       "text": "真题 1 篇",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d65-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d65-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d65-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d65-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d65-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 2 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 2 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：七选五·代词指代强化"
  },
  {
   "day": 66,
   "date": "2026-11-17",
   "weekday": "周二",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-008",
   "unitName": "七选五·代词指代强化",
   "objective": "凡出现 they/it/this method 必能找到先行词，找不到即排除。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d66-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d66-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d66-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d66-b1-t0",
       "text": "限时 2 篇 + 归因",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d66-b1-t1",
       "text": "易错类型统计",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d66-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d66-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d66-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d66-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d66-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 2 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 2 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·词汇复现线索"
  },
  {
   "day": 67,
   "date": "2026-11-18",
   "weekday": "周三",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-001",
   "unitName": "完形·词汇复现线索",
   "objective": "建立「先通读抓主题，再找原文线索」的纪律，识别同词/同义/上下义复现。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d67-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d67-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d67-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d67-b1-t0",
       "text": "三步法纪律：3 分钟通读抓主题（人+事+情感基调）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d67-b1-t1",
       "text": "同词复现（300 词后再现）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d67-b1-t2",
       "text": "真题 1 篇精做（标出每空呼应点）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d67-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d67-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d67-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d67-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d67-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·词汇复现线索"
  },
  {
   "day": 68,
   "date": "2026-11-19",
   "weekday": "周四",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-001",
   "unitName": "完形·词汇复现线索",
   "objective": "建立「先通读抓主题，再找原文线索」的纪律，识别同词/同义/上下义复现。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d68-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d68-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d68-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d68-b1-t0",
       "text": "同义复现（problem ↔ difficulty）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d68-b1-t1",
       "text": "上下义复现（apple/banana → food）",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d68-b1-t2",
       "text": "真题 1 篇精做",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d68-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d68-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d68-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d68-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d68-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·词汇复现线索"
  },
  {
   "day": 69,
   "date": "2026-11-20",
   "weekday": "周五",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-001",
   "unitName": "完形·词汇复现线索",
   "objective": "建立「先通读抓主题，再找原文线索」的纪律，识别同词/同义/上下义复现。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d69-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d69-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d69-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d69-b1-t0",
       "text": "真题 2 篇限时（15 分钟/篇）+ 呼应点行号标注",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d69-b1-t1",
       "text": "错题归因（是否找到线索）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d69-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d69-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d69-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d69-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d69-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·逻辑关系线索"
  },
  {
   "day": 70,
   "date": "2026-11-21",
   "weekday": "周六",
   "week": 10,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "七选五·逻辑衔接 + 代词指代",
   "weekTarget": "七选五每篇 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-002",
   "unitName": "完形·逻辑关系线索",
   "objective": "but/however/instead 取反，so/therefore 取同，while 对比；动词服务于情节目标。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d70-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d70-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d70-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d70-b1-t0",
       "text": "转折取反：but/however/instead 识别",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d70-b1-t1",
       "text": "因果取同：so/therefore 识别",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d70-b1-t2",
       "text": "真题 1 篇精做",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d70-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d70-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d70-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d70-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d70-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 71,
   "date": "2026-11-22",
   "weekday": "周日",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-11",
   "unitName": "周回流夜（W11）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d71-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d71-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d71-b1-t0",
       "text": "本周达标线：完形 ≥12/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d71-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d71-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d71-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "完形 ≥12/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W12 新单元。"
  },
  {
   "day": 72,
   "date": "2026-11-23",
   "weekday": "周一",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-002",
   "unitName": "完形·逻辑关系线索",
   "objective": "but/however/instead 取反，so/therefore 取同，while 对比；动词服务于情节目标。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d72-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d72-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d72-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d72-b1-t0",
       "text": "while 对比与并列逻辑",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d72-b1-t1",
       "text": "动词选择题：主人公此刻的目标决定答案",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d72-b1-t2",
       "text": "真题 1 篇精做",
       "minutes": 45,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d72-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d72-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d72-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d72-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d72-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·逻辑关系线索"
  },
  {
   "day": 73,
   "date": "2026-11-24",
   "weekday": "周二",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-002",
   "unitName": "完形·逻辑关系线索",
   "objective": "but/however/instead 取反，so/therefore 取同，while 对比；动词服务于情节目标。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d73-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d73-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d73-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d73-b1-t0",
       "text": "真题 2 篇限时 + 归因（逻辑方向是否判反）",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d73-b1-t1",
       "text": "逻辑词清单默写",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d73-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d73-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d73-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d73-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d73-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥11/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·情感线索"
  },
  {
   "day": 74,
   "date": "2026-11-25",
   "weekday": "周三",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-003",
   "unitName": "完形·情感线索",
   "objective": "画情感地图（遇挫→转折→升华），先分积极/消极再定夺。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d74-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d74-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d74-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d74-b1-t0",
       "text": "情感地图：worried/nervous → encouraged/determined → proud/grateful",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d74-b1-t1",
       "text": "选项先分积极/消极两派",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d74-b1-t2",
       "text": "真题 1 篇精做（画情感线）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d74-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d74-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d74-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d74-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d74-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥12/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·情感线索"
  },
  {
   "day": 75,
   "date": "2026-11-26",
   "weekday": "周四",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-003",
   "unitName": "完形·情感线索",
   "objective": "画情感地图（遇挫→转折→升华），先分积极/消极再定夺。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d75-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d75-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d75-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d75-b1-t0",
       "text": "段落情感基调定夺法",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d75-b1-t1",
       "text": "真题 1 篇精做",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d75-b1-t2",
       "text": "易错：四词都认识但方向判错",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d75-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d75-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d75-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d75-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d75-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥12/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·情感线索"
  },
  {
   "day": 76,
   "date": "2026-11-27",
   "weekday": "周五",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-003",
   "unitName": "完形·情感线索",
   "objective": "画情感地图（遇挫→转折→升华），先分积极/消极再定夺。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d76-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d76-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d76-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d76-b1-t0",
       "text": "真题 2 篇限时 + 归因",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d76-b1-t1",
       "text": "情感词汇分派默写",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d76-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d76-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d76-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d76-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d76-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇",
    "criteria": "每篇 ≥12/15"
   },
   "completionCriteria": "完形 3 篇（每篇 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·固定搭配与熟词生义"
  },
  {
   "day": 77,
   "date": "2026-11-28",
   "weekday": "周六",
   "week": 11,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·词汇复现 + 逻辑线索",
   "weekTarget": "完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-004",
   "unitName": "完形·固定搭配与熟词生义",
   "objective": "按动词归组记短语，用「代入语境通不通」检验熟词生义。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d77-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d77-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d77-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d77-b1-t0",
       "text": "动词短语按 take/come/turn/put/go 归组",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d77-b1-t1",
       "text": "face one's fear 类搭配 20 组",
       "minutes": 35,
       "done": false
      },
      {
       "id": "d77-b1-t2",
       "text": "真题 1 篇",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d77-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d77-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d77-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d77-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d77-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "搭配题 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "搭配题 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 78,
   "date": "2026-11-29",
   "weekday": "周日",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-12",
   "unitName": "周回流夜（W12）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d78-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d78-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d78-b1-t0",
       "text": "本周达标线：完形 ≥12/15；阅读 ≥80%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d78-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d78-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d78-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "完形 ≥12/15；阅读 ≥80%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W13 新单元。"
  },
  {
   "day": 79,
   "date": "2026-11-30",
   "weekday": "周一",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-004",
   "unitName": "完形·固定搭配与熟词生义",
   "objective": "按动词归组记短语，用「代入语境通不通」检验熟词生义。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d79-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d79-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d79-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d79-b1-t0",
       "text": "熟词生义代入检验法 + 真题 2 篇限时",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d79-b1-t1",
       "text": "搭配清单默写与错题归因",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d79-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d79-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d79-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d79-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d79-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "搭配题 20 题",
    "criteria": "≥80%"
   },
   "completionCriteria": "搭配题 20 题（≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·主题把握与整篇纪律"
  },
  {
   "day": 80,
   "date": "2026-12-01",
   "weekday": "周二",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-005",
   "unitName": "完形·主题把握与整篇纪律",
   "objective": "固化「通读→逐题→带答案通读查逻辑」三步，杜绝从第 1 题逐空硬选。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d80-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d80-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d80-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d80-b1-t0",
       "text": "三步法全流程演练 1 篇",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d80-b1-t1",
       "text": "首句定主题（人+事+基调）专项",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d80-b1-t2",
       "text": "真题 1 篇",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d80-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d80-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d80-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d80-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d80-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 2 篇",
    "criteria": "每篇 ≥12/15"
   },
   "completionCriteria": "完形 2 篇（每篇 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·主题把握与整篇纪律"
  },
  {
   "day": 81,
   "date": "2026-12-02",
   "weekday": "周三",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-005",
   "unitName": "完形·主题把握与整篇纪律",
   "objective": "固化「通读→逐题→带答案通读查逻辑」三步，杜绝从第 1 题逐空硬选。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d81-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d81-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d81-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d81-b1-t0",
       "text": "真题 2 篇限时（15 分钟/篇）",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d81-b1-t1",
       "text": "错题写「线索类型 + 呼应点行号」",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d81-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d81-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d81-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d81-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d81-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 2 篇",
    "criteria": "每篇 ≥12/15"
   },
   "completionCriteria": "完形 2 篇（每篇 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读限时综合（P2）"
  },
  {
   "day": 82,
   "date": "2026-12-03",
   "weekday": "周四",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-002",
   "unitName": "阅读限时综合（P2）",
   "objective": "整合六大阅读题型，达成限时条件下稳定正确率。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d82-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d82-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d82-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d82-b1-t0",
       "text": "限时 4 篇（7 分钟/篇）+ 逐题归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d82-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d82-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d82-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d82-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d82-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇 + 七选五 1 篇",
    "criteria": "细节/推理 ≥80%，七选五 ≥4/5"
   },
   "completionCriteria": "阅读 4 篇 + 七选五 1 篇（细节/推理 ≥80%，七选五 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读限时综合（P2）"
  },
  {
   "day": 83,
   "date": "2026-12-04",
   "weekday": "周五",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-002",
   "unitName": "阅读限时综合（P2）",
   "objective": "整合六大阅读题型，达成限时条件下稳定正确率。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d83-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d83-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d83-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d83-b1-t0",
       "text": "七选五 2 篇 + 阅读 2 篇",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d83-b2-t0",
       "text": "听力 1 组（20 题）限时",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d83-b2-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d83-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d83-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d83-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇 + 七选五 1 篇",
    "criteria": "细节/推理 ≥80%，七选五 ≥4/5"
   },
   "completionCriteria": "阅读 4 篇 + 七选五 1 篇（细节/推理 ≥80%，七选五 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读限时综合（P2）"
  },
  {
   "day": 84,
   "date": "2026-12-05",
   "weekday": "周六",
   "week": 12,
   "phase": 2,
   "phaseName": "阅读方法全覆盖 + 完形线索体系",
   "weekTheme": "完形·情感线索 + 搭配 + 阅读综合",
   "weekTarget": "完形 ≥12/15；阅读 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-002",
   "unitName": "阅读限时综合（P2）",
   "objective": "整合六大阅读题型，达成限时条件下稳定正确率。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 55,
     "tasks": [
      {
       "id": "d84-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d84-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d84-b0-t2",
       "text": "一轮：滚动复现",
       "minutes": 7,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d84-b1-t0",
       "text": "整组限时 + 错误类型统计（定位/推理/主旨/猜词/态度）",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d84-b2-t0",
       "text": "限时阅读 2 篇（7 分钟/篇）+ 逐句查生词",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d84-b2-t1",
       "text": "摘 3 个好句进素材本",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 60,
     "tasks": [
      {
       "id": "d84-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 24,
       "done": false
      },
      {
       "id": "d84-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d84-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 18,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇 + 七选五 1 篇",
    "criteria": "细节/推理 ≥80%，七选五 ≥4/5"
   },
   "completionCriteria": "阅读 4 篇 + 七选五 1 篇（细节/推理 ≥80%，七选五 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 85,
   "date": "2026-12-06",
   "weekday": "周日",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-2",
   "unitName": "Phase 2 阶段测试：阅读方法全覆盖 + 完形线索体系",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d85-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d85-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d85-b1-t0",
       "text": "对照通过标准：阅读细节/推理正确率 ≥80%；完形 ≥12/15",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d85-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d85-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d85-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d85-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "阅读限时综合 + 完形整篇",
    "阅读细节/推理正确率 ≥80%；完形 ≥12/15"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M2 里程碑对照：2026-12-06 客观题 ≥85 / 写作 ≥26 / 总分 ≈112"
  },
  {
   "day": 86,
   "date": "2026-12-07",
   "weekday": "周一",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-006",
   "unitName": "完形·线索混合与整篇实训",
   "objective": "四类线索混合应用，弱项定向突破到稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d86-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d86-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d86-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d86-b1-t0",
       "text": "混合线索 2 篇：每空标注线索类型",
       "minutes": 100,
       "done": false
      },
      {
       "id": "d86-b1-t1",
       "text": "错题归因与最弱线索定位",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d86-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d86-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d86-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d86-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d86-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "完形 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·线索混合与整篇实训"
  },
  {
   "day": 87,
   "date": "2026-12-08",
   "weekday": "周二",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-006",
   "unitName": "完形·线索混合与整篇实训",
   "objective": "四类线索混合应用，弱项定向突破到稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d87-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d87-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d87-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d87-b1-t0",
       "text": "限时 2 篇（15 分钟/篇）",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d87-b1-t1",
       "text": "错题重做原题",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d87-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d87-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d87-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d87-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d87-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "完形 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·线索混合与整篇实训"
  },
  {
   "day": 88,
   "date": "2026-12-09",
   "weekday": "周三",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-006",
   "unitName": "完形·线索混合与整篇实训",
   "objective": "四类线索混合应用，弱项定向突破到稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d88-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d88-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d88-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d88-b1-t0",
       "text": "最弱线索定向加练 10 题",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d88-b1-t1",
       "text": "真题 1 篇 + 归因",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d88-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d88-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d88-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d88-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d88-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "完形 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·线索混合与整篇实训"
  },
  {
   "day": 89,
   "date": "2026-12-10",
   "weekday": "周四",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-006",
   "unitName": "完形·线索混合与整篇实训",
   "objective": "四类线索混合应用，弱项定向突破到稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d89-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d89-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d89-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d89-b1-t0",
       "text": "限时 2 篇 + 与阶段初对比",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d89-b1-t1",
       "text": "弱项是否改善的结论与调整建议",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d89-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d89-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d89-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d89-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d89-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "完形 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·错误模式识别与清零"
  },
  {
   "day": 90,
   "date": "2026-12-11",
   "weekday": "周五",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-007",
   "unitName": "完形·错误模式识别与清零",
   "objective": "从最近 30 道完形错题中寻找稳定薄弱点，提高权重并缩短复习周期。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d90-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d90-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d90-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d90-b1-t0",
       "text": "近 30 道完形错题分类统计（复现/逻辑/情感/搭配）",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d90-b1-t1",
       "text": "定位最集中的 1–2 类错误",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d90-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d90-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d90-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d90-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d90-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题模式报告",
    "criteria": "能指出「为什么总是错」并给出 3 条对策"
   },
   "completionCriteria": "错题模式报告（能指出「为什么总是错」并给出 3 条对策）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·错误模式识别与清零"
  },
  {
   "day": 91,
   "date": "2026-12-12",
   "weekday": "周六",
   "week": 13,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·线索混合整篇实训",
   "weekTarget": "完形平均 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-007",
   "unitName": "完形·错误模式识别与清零",
   "objective": "从最近 30 道完形错题中寻找稳定薄弱点，提高权重并缩短复习周期。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d91-b0-t0",
       "text": "新词 40 个（700 基础词表）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d91-b0-t1",
       "text": "复习 80 词（错词优先）",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d91-b0-t2",
       "text": "一轮：周六辨析组加练",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d91-b1-t0",
       "text": "错误模式结论撰写",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d91-b1-t1",
       "text": "针对最弱模式加练 10 题",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d91-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d91-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d91-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d91-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d91-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题模式报告",
    "criteria": "能指出「为什么总是错」并给出 3 条对策"
   },
   "completionCriteria": "错题模式报告（能指出「为什么总是错」并给出 3 条对策）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 92,
   "date": "2026-12-13",
   "weekday": "周日",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-14",
   "unitName": "周回流夜（W14）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d92-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d92-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d92-b1-t0",
       "text": "本周达标线：指出最弱线索并给出对策",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d92-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d92-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d92-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "指出最弱线索并给出对策"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W15 新单元。"
  },
  {
   "day": 93,
   "date": "2026-12-14",
   "weekday": "周一",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-007",
   "unitName": "完形·错误模式识别与清零",
   "objective": "从最近 30 道完形错题中寻找稳定薄弱点，提高权重并缩短复习周期。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d93-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d93-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d93-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d93-b1-t0",
       "text": "针对性 1 篇 + 原错题重做",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d93-b1-t1",
       "text": "确认是否真正掌握（连续两轮做对）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d93-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d93-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d93-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d93-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d93-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题模式报告",
    "criteria": "能指出「为什么总是错」并给出 3 条对策"
   },
   "completionCriteria": "错题模式报告（能指出「为什么总是错」并给出 3 条对策）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·错误模式识别与清零"
  },
  {
   "day": 94,
   "date": "2026-12-15",
   "weekday": "周二",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-007",
   "unitName": "完形·错误模式识别与清零",
   "objective": "从最近 30 道完形错题中寻找稳定薄弱点，提高权重并缩短复习周期。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d94-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d94-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d94-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d94-b1-t0",
       "text": "限时 2 篇验证 + 复习周期调整",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d94-b1-t1",
       "text": "写入 Review Queue 与 Change Log 建议",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d94-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d94-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d94-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d94-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d94-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题模式报告",
    "criteria": "能指出「为什么总是错」并给出 3 条对策"
   },
   "completionCriteria": "错题模式报告（能指出「为什么总是错」并给出 3 条对策）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·速度与长难句"
  },
  {
   "day": 95,
   "date": "2026-12-16",
   "weekday": "周三",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-009",
   "unitName": "阅读·速度与长难句",
   "objective": "提速到 7 分钟/篇，能拆解长难句主干。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d95-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d95-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d95-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d95-b1-t0",
       "text": "长难句拆解：找主干、剥离从句与插入语",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d95-b1-t1",
       "text": "10 个长难句拆解练习",
       "minutes": 70,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d95-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d95-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d95-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d95-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d95-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇限时",
    "criteria": "7 分钟/篇且正确率 ≥80%"
   },
   "completionCriteria": "阅读 4 篇限时（7 分钟/篇且正确率 ≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·速度与长难句"
  },
  {
   "day": 96,
   "date": "2026-12-17",
   "weekday": "周四",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-009",
   "unitName": "阅读·速度与长难句",
   "objective": "提速到 7 分钟/篇，能拆解长难句主干。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d96-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d96-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d96-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d96-b1-t0",
       "text": "限时 4 篇（7 分钟/篇）",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d96-b1-t1",
       "text": "错题归因（时间不够 vs 理解错误）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d96-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d96-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d96-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d96-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d96-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇限时",
    "criteria": "7 分钟/篇且正确率 ≥80%"
   },
   "completionCriteria": "阅读 4 篇限时（7 分钟/篇且正确率 ≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·速度与长难句"
  },
  {
   "day": 97,
   "date": "2026-12-18",
   "weekday": "周五",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-009",
   "unitName": "阅读·速度与长难句",
   "objective": "提速到 7 分钟/篇，能拆解长难句主干。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d97-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d97-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d97-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d97-b1-t0",
       "text": "限时 4 篇 + 速度与正确率曲线记录",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d97-b1-t1",
       "text": "提速策略结论",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d97-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d97-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d97-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d97-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d97-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇限时",
    "criteria": "7 分钟/篇且正确率 ≥80%"
   },
   "completionCriteria": "阅读 4 篇限时（7 分钟/篇且正确率 ≥80%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·读透原文六要素"
  },
  {
   "day": 98,
   "date": "2026-12-19",
   "weekday": "周六",
   "week": 14,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "完形·错误模式识别",
   "weekTarget": "指出最弱线索并给出对策",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-005",
   "unitName": "续写·读透原文六要素",
   "objective": "3 分钟划出人物/矛盾/情感线/时空/两个段首句/未回收伏笔。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d98-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d98-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d98-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d98-b1-t0",
       "text": "六要素划线法与示范 1 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d98-b1-t1",
       "text": "独立划线 2 篇 + 对比检查",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d98-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d98-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d98-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d98-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d98-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "划线演练 3 篇",
    "criteria": "六要素标注齐全，伏笔全部找出"
   },
   "completionCriteria": "划线演练 3 篇（六要素标注齐全，伏笔全部找出）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 99,
   "date": "2026-12-20",
   "weekday": "周日",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-15",
   "unitName": "周回流夜（W15）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d99-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d99-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d99-b1-t0",
       "text": "本周达标线：7 分钟/篇且 ≥80%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d99-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d99-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d99-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "7 分钟/篇且 ≥80%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W16 新单元。"
  },
  {
   "day": 100,
   "date": "2026-12-21",
   "weekday": "周一",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-005",
   "unitName": "续写·读透原文六要素",
   "objective": "3 分钟划出人物/矛盾/情感线/时空/两个段首句/未回收伏笔。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d100-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d100-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d100-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d100-b1-t0",
       "text": "伏笔回收专项：出现过的物品/承诺/人物",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d100-b1-t1",
       "text": "划线 2 篇 + 列出必须回收的伏笔",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d100-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d100-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d100-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d100-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d100-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "划线演练 3 篇",
    "criteria": "六要素标注齐全，伏笔全部找出"
   },
   "completionCriteria": "划线演练 3 篇（六要素标注齐全，伏笔全部找出）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·读透原文六要素"
  },
  {
   "day": 101,
   "date": "2026-12-22",
   "weekday": "周二",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-005",
   "unitName": "续写·读透原文六要素",
   "objective": "3 分钟划出人物/矛盾/情感线/时空/两个段首句/未回收伏笔。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d101-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d101-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d101-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d101-b1-t0",
       "text": "限时 3 分钟划线 3 篇 + 自评",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d101-b1-t1",
       "text": "误判案例复盘（伏笔失踪/情节跑偏）",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d101-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d101-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d101-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d101-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d101-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "划线演练 3 篇",
    "criteria": "六要素标注齐全，伏笔全部找出"
   },
   "completionCriteria": "划线演练 3 篇（六要素标注齐全，伏笔全部找出）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·两段五步情节设计"
  },
  {
   "day": 102,
   "date": "2026-12-23",
   "weekday": "周三",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-006",
   "unitName": "续写·两段五步情节设计",
   "objective": "锁死情节链：一段尝试与波折、二段解决与升华；不新增人物、不切场景、不空降巧合。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d102-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d102-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d102-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d102-b1-t0",
       "text": "两段五步标准情节链讲解",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d102-b1-t1",
       "text": "真题 1 篇：写情节框架（不写全文）",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d102-b1-t2",
       "text": "框架互评要点",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d102-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d102-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d102-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d102-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d102-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情节框架 4 篇",
    "criteria": "每篇两段各司其职，伏笔回收"
   },
   "completionCriteria": "情节框架 4 篇（每篇两段各司其职，伏笔回收）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·两段五步情节设计"
  },
  {
   "day": 103,
   "date": "2026-12-24",
   "weekday": "周四",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-006",
   "unitName": "续写·两段五步情节设计",
   "objective": "锁死情节链：一段尝试与波折、二段解决与升华；不新增人物、不切场景、不空降巧合。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d103-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d103-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d103-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d103-b1-t0",
       "text": "第 1 段「尝试与波折」设计专项",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d103-b1-t1",
       "text": "2 篇写第 1 段（限时 12 分钟）",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d103-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d103-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d103-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d103-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d103-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情节框架 4 篇",
    "criteria": "每篇两段各司其职，伏笔回收"
   },
   "completionCriteria": "情节框架 4 篇（每篇两段各司其职，伏笔回收）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·两段五步情节设计"
  },
  {
   "day": 104,
   "date": "2026-12-25",
   "weekday": "周五",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-006",
   "unitName": "续写·两段五步情节设计",
   "objective": "锁死情节链：一段尝试与波折、二段解决与升华；不新增人物、不切场景、不空降巧合。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d104-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d104-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d104-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d104-b1-t0",
       "text": "第 2 段「解决与升华」设计专项",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d104-b1-t1",
       "text": "2 篇写第 2 段（限时 12 分钟）",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d104-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d104-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d104-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d104-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d104-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情节框架 4 篇",
    "criteria": "每篇两段各司其职，伏笔回收"
   },
   "completionCriteria": "情节框架 4 篇（每篇两段各司其职，伏笔回收）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·两段五步情节设计"
  },
  {
   "day": 105,
   "date": "2026-12-26",
   "weekday": "周六",
   "week": 15,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "阅读速度 + 长难句",
   "weekTarget": "7 分钟/篇且 ≥80%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-006",
   "unitName": "续写·两段五步情节设计",
   "objective": "锁死情节链：一段尝试与波折、二段解决与升华；不新增人物、不切场景、不空降巧合。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d105-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d105-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d105-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d105-b1-t0",
       "text": "完整成文 1 篇（限时 30 分钟）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d105-b1-t1",
       "text": "按铁律自查（新增人物/切场景/空降巧合）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d105-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d105-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d105-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d105-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d105-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情节框架 4 篇",
    "criteria": "每篇两段各司其职，伏笔回收"
   },
   "completionCriteria": "情节框架 4 篇（每篇两段各司其职，伏笔回收）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 106,
   "date": "2026-12-27",
   "weekday": "周日",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-16",
   "unitName": "周回流夜（W16）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d106-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d106-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d106-b1-t0",
       "text": "本周达标线：情节框架合格，伏笔回收",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d106-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d106-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d106-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "情节框架合格，伏笔回收"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W17 新单元。"
  },
  {
   "day": 107,
   "date": "2026-12-28",
   "weekday": "周一",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-007",
   "unitName": "续写·动作描写（五感+小动作链）",
   "objective": "把「干瘪句」升级为「做 + 小动作 + 五感」，摆脱堆形容词。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d107-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d107-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d107-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d107-b1-t0",
       "text": "扩写公式：核心动作 + 身体部位/工具 + 环境反应",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d107-b1-t1",
       "text": "升级 8 句练习",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d107-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d107-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d107-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d107-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d107-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "升级练习 15 句",
    "criteria": "每句含动作链或五感，无语法错"
   },
   "completionCriteria": "升级练习 15 句（每句含动作链或五感，无语法错）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·动作描写（五感+小动作链）"
  },
  {
   "day": 108,
   "date": "2026-12-29",
   "weekday": "周二",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-007",
   "unitName": "续写·动作描写（五感+小动作链）",
   "objective": "把「干瘪句」升级为「做 + 小动作 + 五感」，摆脱堆形容词。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d108-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d108-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d108-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d108-b1-t0",
       "text": "紧张/恐惧/希望三类场景词块背诵",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d108-b1-t1",
       "text": "升级 8 句练习",
       "minutes": 70,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d108-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d108-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d108-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d108-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d108-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "升级练习 15 句",
    "criteria": "每句含动作链或五感，无语法错"
   },
   "completionCriteria": "升级练习 15 句（每句含动作链或五感，无语法错）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·动作描写（五感+小动作链）"
  },
  {
   "day": 109,
   "date": "2026-12-30",
   "weekday": "周三",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-007",
   "unitName": "续写·动作描写（五感+小动作链）",
   "objective": "把「干瘪句」升级为「做 + 小动作 + 五感」，摆脱堆形容词。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d109-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d109-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d109-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d109-b1-t0",
       "text": "动作链仿写 1 篇（用满 6 处动作描写）",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d109-b1-t1",
       "text": "对照范文修改",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d109-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d109-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d109-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d109-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d109-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "升级练习 15 句",
    "criteria": "每句含动作链或五感，无语法错"
   },
   "completionCriteria": "升级练习 15 句（每句含动作链或五感，无语法错）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·动作描写（五感+小动作链）"
  },
  {
   "day": 110,
   "date": "2026-12-31",
   "weekday": "周四",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-007",
   "unitName": "续写·动作描写（五感+小动作链）",
   "objective": "把「干瘪句」升级为「做 + 小动作 + 五感」，摆脱堆形容词。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d110-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d110-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d110-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d110-b1-t0",
       "text": "素材本动作类归档 15 句 + 背诵抽查",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d110-b1-t1",
       "text": "限时 1 段动作描写",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d110-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d110-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d110-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d110-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d110-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "升级练习 15 句",
    "criteria": "每句含动作链或五感，无语法错"
   },
   "completionCriteria": "升级练习 15 句（每句含动作链或五感，无语法错）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·情感描写与升华句"
  },
  {
   "day": 111,
   "date": "2027-01-01",
   "weekday": "周五",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-008",
   "unitName": "续写·情感描写与升华句",
   "objective": "三层递进（身体信号→比喻→升华），升华句由本次经历自然推出。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d111-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d111-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d111-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d111-b1-t0",
       "text": "三层递进讲解与范文对照",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d111-b1-t1",
       "text": "写情感段落 2 段",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d111-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d111-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d111-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d111-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d111-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情感段落 3 段 + 升华句 5 句",
    "criteria": "贴合情节，不超 2 句"
   },
   "completionCriteria": "情感段落 3 段 + 升华句 5 句（贴合情节，不超 2 句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·情感描写与升华句"
  },
  {
   "day": 112,
   "date": "2027-01-02",
   "weekday": "周六",
   "week": 16,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·读透原文 + 情节设计",
   "weekTarget": "情节框架合格，伏笔回收",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-008",
   "unitName": "续写·情感描写与升华句",
   "objective": "三层递进（身体信号→比喻→升华），升华句由本次经历自然推出。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d112-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d112-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d112-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d112-b1-t0",
       "text": "升华句型库（It was then that... / Never had she...）",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d112-b1-t1",
       "text": "为 5 个情节写升华句",
       "minutes": 80,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d112-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d112-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d112-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d112-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d112-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情感段落 3 段 + 升华句 5 句",
    "criteria": "贴合情节，不超 2 句"
   },
   "completionCriteria": "情感段落 3 段 + 升华句 5 句（贴合情节，不超 2 句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 113,
   "date": "2027-01-03",
   "weekday": "周日",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-17",
   "unitName": "周回流夜（W17）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d113-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d113-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d113-b1-t0",
       "text": "本周达标线：升级 15 句无语法错",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d113-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d113-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d113-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "升级 15 句无语法错"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W18 新单元。"
  },
  {
   "day": 114,
   "date": "2027-01-04",
   "weekday": "周一",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-008",
   "unitName": "续写·情感描写与升华句",
   "objective": "三层递进（身体信号→比喻→升华），升华句由本次经历自然推出。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d114-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d114-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d114-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d114-b1-t0",
       "text": "整合成 1 篇完整续写",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d114-b1-t1",
       "text": "升华与伏笔呼应自查",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d114-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d114-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d114-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d114-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d114-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "情感段落 3 段 + 升华句 5 句",
    "criteria": "贴合情节，不超 2 句"
   },
   "completionCriteria": "情感段落 3 段 + 升华句 5 句（贴合情节，不超 2 句）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·语言硬伤自查清单"
  },
  {
   "day": 115,
   "date": "2027-01-05",
   "weekday": "周二",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-009",
   "unitName": "续写·语言硬伤自查清单",
   "objective": "交卷前 3 分钟按清单清零时态/主谓/段首句/中式英语/拼写/代词失分。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d115-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d115-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d115-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d115-b1-t0",
       "text": "六项自查清单讲解 + 标出旧文中所有硬伤",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d115-b1-t1",
       "text": "中式英语改写 15 句",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d115-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d115-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d115-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d115-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d115-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "自查演练 3 篇",
    "criteria": "硬伤数从基线下降 ≥50%"
   },
   "completionCriteria": "自查演练 3 篇（硬伤数从基线下降 ≥50%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·语言硬伤自查清单"
  },
  {
   "day": 116,
   "date": "2027-01-06",
   "weekday": "周三",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-009",
   "unitName": "续写·语言硬伤自查清单",
   "objective": "交卷前 3 分钟按清单清零时态/主谓/段首句/中式英语/拼写/代词失分。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d116-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d116-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d116-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d116-b1-t0",
       "text": "限时 1 篇 + 3 分钟自查演练",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d116-b1-t1",
       "text": "硬伤统计与个人高频错误清单定稿",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d116-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d116-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d116-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d116-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d116-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "自查演练 3 篇",
    "criteria": "硬伤数从基线下降 ≥50%"
   },
   "completionCriteria": "自查演练 3 篇（硬伤数从基线下降 ≥50%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·素材本与仿写"
  },
  {
   "day": 117,
   "date": "2027-01-07",
   "weekday": "周四",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-010",
   "unitName": "续写·素材本与仿写",
   "objective": "建立四类归档（动作/情感/环境/升华）的素材本并形成每周背诵节奏。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d117-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d117-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d117-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d117-b1-t0",
       "text": "四类归档体系建立 + 从精读摘 12 句",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d117-b1-t1",
       "text": "背诵 12 句",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d117-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d117-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d117-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d117-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d117-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "素材本 60 句 + 抽查背诵",
    "criteria": "抽查 ≥90% 正确"
   },
   "completionCriteria": "素材本 60 句 + 抽查背诵（抽查 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·素材本与仿写"
  },
  {
   "day": 118,
   "date": "2027-01-08",
   "weekday": "周五",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-010",
   "unitName": "续写·素材本与仿写",
   "objective": "建立四类归档（动作/情感/环境/升华）的素材本并形成每周背诵节奏。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d118-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d118-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d118-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d118-b1-t0",
       "text": "仿写 1 篇（给范文照写）",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d118-b1-t1",
       "text": "对照范文逐句改",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d118-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d118-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d118-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d118-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d118-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "素材本 60 句 + 抽查背诵",
    "criteria": "抽查 ≥90% 正确"
   },
   "completionCriteria": "素材本 60 句 + 抽查背诵（抽查 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·素材本与仿写"
  },
  {
   "day": 119,
   "date": "2027-01-09",
   "weekday": "周六",
   "week": 17,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·动作与情感描写",
   "weekTarget": "升级 15 句无语法错",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-010",
   "unitName": "续写·素材本与仿写",
   "objective": "建立四类归档（动作/情感/环境/升华）的素材本并形成每周背诵节奏。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d119-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d119-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d119-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d119-b1-t0",
       "text": "再摘 12 句 + 背诵",
       "minutes": 70,
       "done": false
      },
      {
       "id": "d119-b1-t1",
       "text": "环境/升华类专项仿写 1 段",
       "minutes": 50,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d119-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d119-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d119-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d119-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d119-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "素材本 60 句 + 抽查背诵",
    "criteria": "抽查 ≥90% 正确"
   },
   "completionCriteria": "素材本 60 句 + 抽查背诵（抽查 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 120,
   "date": "2027-01-10",
   "weekday": "周日",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-18",
   "unitName": "周回流夜（W18）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d120-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d120-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d120-b1-t0",
       "text": "本周达标线：应用文 ≥11/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d120-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d120-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d120-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "应用文 ≥11/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W19 新单元。"
  },
  {
   "day": 121,
   "date": "2027-01-11",
   "weekday": "周一",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-010",
   "unitName": "续写·素材本与仿写",
   "objective": "建立四类归档（动作/情感/环境/升华）的素材本并形成每周背诵节奏。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d121-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d121-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d121-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d121-b1-t0",
       "text": "仿写 1 篇 + 素材本第一轮抽查",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d121-b1-t1",
       "text": "归档整理与缺口补充",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d121-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d121-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d121-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d121-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d121-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "素材本 60 句 + 抽查背诵",
    "criteria": "抽查 ≥90% 正确"
   },
   "completionCriteria": "素材本 60 句 + 抽查背诵（抽查 ≥90% 正确）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·实战与批改"
  },
  {
   "day": 122,
   "date": "2027-01-12",
   "weekday": "周二",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-005",
   "unitName": "应用文·实战与批改",
   "objective": "五类信函在限时条件下稳定 ≥11/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d122-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d122-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d122-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d122-b1-t0",
       "text": "限时 1 篇（20 分钟）+ 对照要点清单批改",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d122-b1-t1",
       "text": "失分点归类",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d122-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d122-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d122-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d122-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d122-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "平均 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（平均 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·实战与批改"
  },
  {
   "day": 123,
   "date": "2027-01-13",
   "weekday": "周三",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-005",
   "unitName": "应用文·实战与批改",
   "objective": "五类信函在限时条件下稳定 ≥11/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d123-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d123-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d123-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d123-b1-t0",
       "text": "限时 1 篇 + 句式升级",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d123-b1-t1",
       "text": "与上篇对比进步点",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d123-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d123-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d123-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d123-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d123-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "平均 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（平均 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·实战与批改"
  },
  {
   "day": 124,
   "date": "2027-01-14",
   "weekday": "周四",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-005",
   "unitName": "应用文·实战与批改",
   "objective": "五类信函在限时条件下稳定 ≥11/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d124-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d124-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d124-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d124-b1-t0",
       "text": "限时 1 篇（陌生题型）+ 全流程自查",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d124-b1-t1",
       "text": "三篇横向对比与个人模板定稿",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d124-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d124-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d124-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d124-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d124-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "应用文 3 篇",
    "criteria": "平均 ≥11/15"
   },
   "completionCriteria": "应用文 3 篇（平均 ≥11/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形+续写联合训练（P3）"
  },
  {
   "day": 125,
   "date": "2027-01-15",
   "weekday": "周五",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-003",
   "unitName": "完形+续写联合训练（P3）",
   "objective": "在 45 分钟内完成 1 篇完形 + 1 篇续写框架，模拟真实写作压力。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d125-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d125-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d125-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d125-b1-t0",
       "text": "完形 1 篇（15 分钟）+ 续写框架（15 分钟）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d125-b1-t1",
       "text": "复盘时间分配与失误",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d125-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 39,
       "done": false
      },
      {
       "id": "d125-b2-t1",
       "text": "错题句跟读",
       "minutes": 26,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d125-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d125-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d125-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "联合训练 2 组",
    "criteria": "完形 ≥12/15 且续写框架合格"
   },
   "completionCriteria": "联合训练 2 组（完形 ≥12/15 且续写框架合格）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形+续写联合训练（P3）"
  },
  {
   "day": 126,
   "date": "2027-01-16",
   "weekday": "周六",
   "week": 18,
   "phase": 3,
   "phaseName": "完形强化 + 续写入门",
   "weekTheme": "续写·硬伤自查 + 素材本 + 应用文实战",
   "weekTarget": "应用文 ≥11/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-003",
   "unitName": "完形+续写联合训练（P3）",
   "objective": "在 45 分钟内完成 1 篇完形 + 1 篇续写框架，模拟真实写作压力。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 50,
     "tasks": [
      {
       "id": "d126-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d126-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 22,
       "done": false
      },
      {
       "id": "d126-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 6,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d126-b1-t0",
       "text": "同型训练 1 组 + 与上组对比",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d126-b1-t1",
       "text": "结论写入 Change Log 建议",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 65,
     "tasks": [
      {
       "id": "d126-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d126-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 23,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d126-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d126-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d126-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "联合训练 2 组",
    "criteria": "完形 ≥12/15 且续写框架合格"
   },
   "completionCriteria": "联合训练 2 组（完形 ≥12/15 且续写框架合格）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 127,
   "date": "2027-01-17",
   "weekday": "周日",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-3",
   "unitName": "Phase 3 阶段测试：完形强化 + 续写入门",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d127-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d127-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d127-b1-t0",
       "text": "对照通过标准：完形 ≥12/15；续写（仿写）≥18/25",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d127-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d127-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d127-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d127-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "完形 2 篇连做 + 续写仿写 1 篇",
    "完形 ≥12/15；续写（仿写）≥18/25"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M3 里程碑对照：2027-01-17 客观题 ≥88 / 写作 ≥27 / 总分 ≈116"
  },
  {
   "day": 128,
   "date": "2027-01-18",
   "weekday": "周一",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d128-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d128-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d128-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d128-b1-t0",
       "text": "独立成文第 1 篇（限时 30 分钟）+ 对照范文逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d128-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d128-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d128-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d128-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d128-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 129,
   "date": "2027-01-19",
   "weekday": "周二",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d129-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d129-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d129-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d129-b1-t0",
       "text": "独立成文第 2 篇 + 逐句改 + 硬伤统计",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d129-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d129-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d129-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d129-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d129-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 130,
   "date": "2027-01-20",
   "weekday": "周三",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d130-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d130-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d130-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d130-b1-t0",
       "text": "独立成文第 3 篇 + 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d130-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d130-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d130-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d130-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d130-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 131,
   "date": "2027-01-21",
   "weekday": "周四",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d131-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d131-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d131-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d131-b1-t0",
       "text": "独立成文第 4 篇 + 逐句改 + 与前 3 篇对比",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d131-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d131-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d131-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d131-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d131-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 132,
   "date": "2027-01-22",
   "weekday": "周五",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d132-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d132-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d132-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d132-b1-t0",
       "text": "独立成文第 5 篇（换题材）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d132-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d132-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d132-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d132-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d132-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 133,
   "date": "2027-01-23",
   "weekday": "周六",
   "week": 19,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（1–4 篇）",
   "weekTarget": "每篇 ≥19/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d133-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d133-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d133-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d133-b1-t0",
       "text": "独立成文第 6 篇 + 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d133-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d133-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d133-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d133-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d133-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 134,
   "date": "2027-01-24",
   "weekday": "周日",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-20",
   "unitName": "周回流夜（W20）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d134-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d134-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d134-b1-t0",
       "text": "本周达标线：平均 ≥20/25",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d134-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d134-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d134-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "平均 ≥20/25"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W21 新单元。"
  },
  {
   "day": 135,
   "date": "2027-01-25",
   "weekday": "周一",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d135-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d135-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d135-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d135-b1-t0",
       "text": "独立成文第 7 篇 + 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d135-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d135-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d135-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d135-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d135-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·独立成文实训（8 篇）"
  },
  {
   "day": 136,
   "date": "2027-01-26",
   "weekday": "周二",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-011",
   "unitName": "续写·独立成文实训（8 篇）",
   "objective": "在 30 分钟限时内独立完成 8 篇续写，稳定 ≥20/25。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d136-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d136-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d136-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d136-b1-t0",
       "text": "独立成文第 8 篇 + 8 篇横向复盘与个人高分模板定稿",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d136-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d136-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d136-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d136-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d136-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写独立成文 8 篇",
    "criteria": "平均 ≥20/25"
   },
   "completionCriteria": "续写独立成文 8 篇（平均 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·对照范文精改"
  },
  {
   "day": 137,
   "date": "2027-01-27",
   "weekday": "周三",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-012",
   "unitName": "续写·对照范文精改",
   "objective": "把「写完」升级为「改到位」，聚焦情节方向与语言两处失分。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d137-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d137-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d137-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d137-b1-t0",
       "text": "情节方向对标：与范文差在哪",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d137-b1-t1",
       "text": "改写 1 篇的情节框架",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d137-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d137-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d137-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d137-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d137-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "精改 3 篇",
    "criteria": "每篇列出 ≥5 处具体改进"
   },
   "completionCriteria": "精改 3 篇（每篇列出 ≥5 处具体改进）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·对照范文精改"
  },
  {
   "day": 138,
   "date": "2027-01-28",
   "weekday": "周四",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-012",
   "unitName": "续写·对照范文精改",
   "objective": "把「写完」升级为「改到位」，聚焦情节方向与语言两处失分。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d138-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d138-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d138-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d138-b1-t0",
       "text": "语言对标：动词精确度与句式多样性",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d138-b1-t1",
       "text": "改写 1 篇语言",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d138-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d138-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d138-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d138-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d138-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "精改 3 篇",
    "criteria": "每篇列出 ≥5 处具体改进"
   },
   "completionCriteria": "精改 3 篇（每篇列出 ≥5 处具体改进）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·对照范文精改"
  },
  {
   "day": 139,
   "date": "2027-01-29",
   "weekday": "周五",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-012",
   "unitName": "续写·对照范文精改",
   "objective": "把「写完」升级为「改到位」，聚焦情节方向与语言两处失分。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d139-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d139-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d139-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d139-b1-t0",
       "text": "综合精改 1 篇并重写定稿",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d139-b1-t1",
       "text": "个人失分归因结论",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d139-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d139-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d139-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d139-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d139-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "精改 3 篇",
    "criteria": "每篇列出 ≥5 处具体改进"
   },
   "completionCriteria": "精改 3 篇（每篇列出 ≥5 处具体改进）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·题材覆盖与限时提升"
  },
  {
   "day": 140,
   "date": "2027-01-30",
   "weekday": "周六",
   "week": 20,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·独立成文（5–8 篇）",
   "weekTarget": "平均 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-013",
   "unitName": "续写·题材覆盖与限时提升",
   "objective": "覆盖人与动物/亲情/救援三类高频题材，把限时稳定在 28 分钟内。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d140-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d140-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d140-b0-t2",
       "text": "二轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d140-b1-t0",
       "text": "题材 A（人与动物）限时成文 + 逐句改 + 素材归档",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d140-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d140-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d140-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d140-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d140-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写 3 篇（每类题材 1 篇）",
    "criteria": "平均 ≥21/25，限时 ≤28 分钟"
   },
   "completionCriteria": "续写 3 篇（每类题材 1 篇）（平均 ≥21/25，限时 ≤28 分钟）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 141,
   "date": "2027-01-31",
   "weekday": "周日",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-21",
   "unitName": "周回流夜（W21）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d141-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d141-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d141-b1-t0",
       "text": "本周达标线：精改 3 篇，七选五 ≥4/5",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d141-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d141-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d141-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "精改 3 篇，七选五 ≥4/5"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W22 新单元。"
  },
  {
   "day": 142,
   "date": "2027-02-01",
   "weekday": "周一",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-013",
   "unitName": "续写·题材覆盖与限时提升",
   "objective": "覆盖人与动物/亲情/救援三类高频题材，把限时稳定在 28 分钟内。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d142-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d142-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d142-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d142-b1-t0",
       "text": "题材 B（亲情）限时成文 + 逐句改 + 素材归档",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d142-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d142-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d142-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d142-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d142-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写 3 篇（每类题材 1 篇）",
    "criteria": "平均 ≥21/25，限时 ≤28 分钟"
   },
   "completionCriteria": "续写 3 篇（每类题材 1 篇）（平均 ≥21/25，限时 ≤28 分钟）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：续写·题材覆盖与限时提升"
  },
  {
   "day": 143,
   "date": "2027-02-02",
   "weekday": "周二",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "W-013",
   "unitName": "续写·题材覆盖与限时提升",
   "objective": "覆盖人与动物/亲情/救援三类高频题材，把限时稳定在 28 分钟内。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d143-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d143-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d143-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d143-b1-t0",
       "text": "题材 C（救援/冒险）限时成文 + 三类题材通用情节库总结",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d143-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d143-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d143-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d143-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d143-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "续写 3 篇（每类题材 1 篇）",
    "criteria": "平均 ≥21/25，限时 ≤28 分钟"
   },
   "completionCriteria": "续写 3 篇（每类题材 1 篇）（平均 ≥21/25，限时 ≤28 分钟）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·七选五与篇章结构强化"
  },
  {
   "day": 144,
   "date": "2027-02-03",
   "weekday": "周三",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-010",
   "unitName": "阅读·七选五与篇章结构强化",
   "objective": "七选五稳定 ≥4/5，能画出篇章结构图辅助主旨题。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d144-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d144-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d144-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d144-b1-t0",
       "text": "篇章结构图绘制法",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d144-b1-t1",
       "text": "七选五 2 篇 + 结构图",
       "minutes": 80,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d144-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d144-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d144-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d144-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d144-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 3 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 3 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·七选五与篇章结构强化"
  },
  {
   "day": 145,
   "date": "2027-02-04",
   "weekday": "周四",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "R-010",
   "unitName": "阅读·七选五与篇章结构强化",
   "objective": "七选五稳定 ≥4/5，能画出篇章结构图辅助主旨题。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d145-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d145-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d145-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d145-b1-t0",
       "text": "七选五 2 篇限时 + 归因",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d145-b1-t1",
       "text": "易错类型统计",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d145-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d145-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d145-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d145-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d145-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "七选五 3 篇",
    "criteria": "每篇 ≥4/5"
   },
   "completionCriteria": "七选五 3 篇（每篇 ≥4/5）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·篇章结构分析"
  },
  {
   "day": 146,
   "date": "2027-02-05",
   "weekday": "周五",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "C-001",
   "unitName": "阅读·篇章结构分析",
   "objective": "用结构意识预判出题点，提升主旨与推理题稳定性。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d146-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d146-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d146-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d146-b1-t0",
       "text": "说明文/议论文/记叙文三类结构模板",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d146-b1-t1",
       "text": "2 篇结构分析",
       "minutes": 75,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d146-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d146-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d146-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d146-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d146-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇",
    "criteria": "结构图 + 正确率 ≥85%"
   },
   "completionCriteria": "阅读 4 篇（结构图 + 正确率 ≥85%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读·篇章结构分析"
  },
  {
   "day": 147,
   "date": "2027-02-06",
   "weekday": "周六",
   "week": 21,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "续写·对照范文精改 + 七选五强化",
   "weekTarget": "精改 3 篇，七选五 ≥4/5",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "C-001",
   "unitName": "阅读·篇章结构分析",
   "objective": "用结构意识预判出题点，提升主旨与推理题稳定性。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d147-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d147-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d147-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d147-b1-t0",
       "text": "限时 4 篇 + 结构图",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d147-b1-t1",
       "text": "出题点预判复盘",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d147-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d147-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d147-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d147-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d147-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇",
    "criteria": "结构图 + 正确率 ≥85%"
   },
   "completionCriteria": "阅读 4 篇（结构图 + 正确率 ≥85%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 148,
   "date": "2027-02-07",
   "weekday": "周日",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-22",
   "unitName": "周回流夜（W22）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d148-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d148-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d148-b1-t0",
       "text": "本周达标线：阅读 ≥85%；完形 ≥12/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d148-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d148-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d148-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "阅读 ≥85%；完形 ≥12/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W23 新单元。"
  },
  {
   "day": 149,
   "date": "2027-02-08",
   "weekday": "周一",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "C-001",
   "unitName": "阅读·篇章结构分析",
   "objective": "用结构意识预判出题点，提升主旨与推理题稳定性。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d149-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d149-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d149-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d149-b1-t0",
       "text": "限时 4 篇 + 正确率曲线记录",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d149-b1-t1",
       "text": "结论与调整建议",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d149-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d149-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d149-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d149-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d149-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读 4 篇",
    "criteria": "结构图 + 正确率 ≥85%"
   },
   "completionCriteria": "阅读 4 篇（结构图 + 正确率 ≥85%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·保温与错题重做"
  },
  {
   "day": 150,
   "date": "2027-02-09",
   "weekday": "周二",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-008",
   "unitName": "完形·保温与错题重做",
   "objective": "完形保持 ≥12/15，历史错题连续两轮做对后划掉。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d150-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d150-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d150-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d150-b1-t0",
       "text": "每日 2 题保温 + 红标错题重做",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d150-b1-t1",
       "text": "限时 1 篇（15 分钟）",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d150-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d150-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d150-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d150-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d150-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇 + 错题重做",
    "criteria": "≥12/15，错题二轮正确率 ≥90%"
   },
   "completionCriteria": "完形 3 篇 + 错题重做（≥12/15，错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·保温与错题重做"
  },
  {
   "day": 151,
   "date": "2027-02-10",
   "weekday": "周三",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-008",
   "unitName": "完形·保温与错题重做",
   "objective": "完形保持 ≥12/15，历史错题连续两轮做对后划掉。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d151-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d151-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d151-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d151-b1-t0",
       "text": "每日 2 题保温 + 红标错题重做",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d151-b1-t1",
       "text": "限时 1 篇 + 归因",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d151-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d151-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d151-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d151-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d151-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇 + 错题重做",
    "criteria": "≥12/15，错题二轮正确率 ≥90%"
   },
   "completionCriteria": "完形 3 篇 + 错题重做（≥12/15，错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：完形·保温与错题重做"
  },
  {
   "day": 152,
   "date": "2027-02-11",
   "weekday": "周四",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "D-008",
   "unitName": "完形·保温与错题重做",
   "objective": "完形保持 ≥12/15，历史错题连续两轮做对后划掉。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d152-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d152-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d152-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d152-b1-t0",
       "text": "每日 2 题保温 + 错题二轮验收",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d152-b1-t1",
       "text": "限时 1 篇 + 弱项结论",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d152-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d152-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d152-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d152-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d152-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "完形 3 篇 + 错题重做",
    "criteria": "≥12/15，错题二轮正确率 ≥90%"
   },
   "completionCriteria": "完形 3 篇 + 错题重做（≥12/15，错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：听力·场景与数字专项"
  },
  {
   "day": 153,
   "date": "2027-02-12",
   "weekday": "周五",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "L-001",
   "unitName": "听力·场景与数字专项",
   "objective": "数字计算与场景推断稳定得分，建立场景标志词库。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d153-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d153-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d153-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d153-b1-t0",
       "text": "数字与计算类专练 + 换算词（half/twice/later/earlier）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d153-b1-t1",
       "text": "错题句跟读 3 遍",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d153-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d153-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d153-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d153-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d153-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "听力 1 组 20 题",
    "criteria": "≥16/20"
   },
   "completionCriteria": "听力 1 组 20 题（≥16/20）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：听力·场景与数字专项"
  },
  {
   "day": 154,
   "date": "2027-02-13",
   "weekday": "周六",
   "week": 22,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阅读篇章结构 + 完形保温",
   "weekTarget": "阅读 ≥85%；完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "L-001",
   "unitName": "听力·场景与数字专项",
   "objective": "数字计算与场景推断稳定得分，建立场景标志词库。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d154-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d154-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d154-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d154-b1-t0",
       "text": "六类场景标志词听写 + 场景推断 20 题",
       "minutes": 80,
       "done": false
      },
      {
       "id": "d154-b1-t1",
       "text": "易错复盘（过度推断）",
       "minutes": 40,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d154-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d154-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d154-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d154-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d154-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "听力 1 组 20 题",
    "criteria": "≥16/20"
   },
   "completionCriteria": "听力 1 组 20 题（≥16/20）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 155,
   "date": "2027-02-14",
   "weekday": "周日",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-23",
   "unitName": "周回流夜（W23）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d155-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d155-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d155-b1-t0",
       "text": "本周达标线：听力 ≥17/20；阅读 ≥42.5/50",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d155-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d155-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d155-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "听力 ≥17/20；阅读 ≥42.5/50"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W24 新单元。"
  },
  {
   "day": 156,
   "date": "2027-02-15",
   "weekday": "周一",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "L-002",
   "unitName": "听力·独白信息捕捉",
   "objective": "读题划关键词、听到即选，抓住结尾补充信息考点。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d156-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d156-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d156-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d156-b1-t0",
       "text": "独白读题策略 + 结尾补充信息考点",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d156-b1-t1",
       "text": "独白组限时训练 + 归因",
       "minutes": 70,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d156-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d156-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d156-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d156-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d156-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "听力 1 组 20 题",
    "criteria": "≥17/20"
   },
   "completionCriteria": "听力 1 组 20 题（≥17/20）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：听力·独白信息捕捉"
  },
  {
   "day": 157,
   "date": "2027-02-16",
   "weekday": "周二",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "L-002",
   "unitName": "听力·独白信息捕捉",
   "objective": "读题划关键词、听到即选，抓住结尾补充信息考点。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d157-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d157-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d157-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d157-b1-t0",
       "text": "转折定位（but/however 后是答案）专项",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d157-b1-t1",
       "text": "整组限时 20 题",
       "minutes": 70,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d157-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d157-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d157-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d157-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d157-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "听力 1 组 20 题",
    "criteria": "≥17/20"
   },
   "completionCriteria": "听力 1 组 20 题（≥17/20）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读整卷限时（P4）"
  },
  {
   "day": 158,
   "date": "2027-02-17",
   "weekday": "周三",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-004",
   "unitName": "阅读整卷限时（P4）",
   "objective": "阅读 50 分部分在 43 分钟内完成，正确率 ≥85%。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d158-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d158-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d158-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d158-b1-t0",
       "text": "限时整组（43 分钟）",
       "minutes": 43,
       "done": false
      },
      {
       "id": "d158-b1-t1",
       "text": "逐题归因",
       "minutes": 77,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d158-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d158-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d158-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d158-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d158-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读整组 50 分",
    "criteria": "≥42.5/50"
   },
   "completionCriteria": "阅读整组 50 分（≥42.5/50）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读整卷限时（P4）"
  },
  {
   "day": 159,
   "date": "2027-02-18",
   "weekday": "周四",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-004",
   "unitName": "阅读整卷限时（P4）",
   "objective": "阅读 50 分部分在 43 分钟内完成，正确率 ≥85%。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d159-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d159-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d159-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d159-b1-t0",
       "text": "限时整组 + 与上组对比",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d159-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d159-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d159-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d159-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d159-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读整组 50 分",
    "criteria": "≥42.5/50"
   },
   "completionCriteria": "阅读整组 50 分（≥42.5/50）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读整卷限时（P4）"
  },
  {
   "day": 160,
   "date": "2027-02-19",
   "weekday": "周五",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-004",
   "unitName": "阅读整卷限时（P4）",
   "objective": "阅读 50 分部分在 43 分钟内完成，正确率 ≥85%。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d160-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d160-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d160-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d160-b1-t0",
       "text": "限时整组 + 速度/正确率双曲线",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d160-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d160-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d160-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d160-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d160-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读整组 50 分",
    "criteria": "≥42.5/50"
   },
   "completionCriteria": "阅读整组 50 分（≥42.5/50）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阅读整卷限时（P4）"
  },
  {
   "day": 161,
   "date": "2027-02-20",
   "weekday": "周六",
   "week": 23,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "听力专项 + 阅读整卷限时",
   "weekTarget": "听力 ≥17/20；阅读 ≥42.5/50",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-004",
   "unitName": "阅读整卷限时（P4）",
   "objective": "阅读 50 分部分在 43 分钟内完成，正确率 ≥85%。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d161-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d161-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d161-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d161-b1-t0",
       "text": "弱题型定向加练 + 结论",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d161-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d161-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d161-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d161-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d161-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "阅读整组 50 分",
    "criteria": "≥42.5/50"
   },
   "completionCriteria": "阅读整组 50 分（≥42.5/50）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 162,
   "date": "2027-02-21",
   "weekday": "周日",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-24",
   "unitName": "周回流夜（W24）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d162-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d162-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d162-b1-t0",
       "text": "本周达标线：客观题 ≥92/110；续写 ≥20/25",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d162-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d162-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d162-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "客观题 ≥92/110；续写 ≥20/25"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W25 新单元。"
  },
  {
   "day": 163,
   "date": "2027-02-22",
   "weekday": "周一",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-005",
   "unitName": "阶段测试 P4",
   "objective": "检验 P4 阶段目标：阅读提速与续写独立成文是否达标。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d163-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d163-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d163-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d163-b1-t0",
       "text": "客观题综合卷限时",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d163-b1-t1",
       "text": "续写限时 1 篇",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d163-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d163-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d163-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d163-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d163-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "客观题综合卷 + 续写 1 篇",
    "criteria": "客观题 ≥92/110；续写 ≥20/25"
   },
   "completionCriteria": "客观题综合卷 + 续写 1 篇（客观题 ≥92/110；续写 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：阶段测试 P4"
  },
  {
   "day": 164,
   "date": "2027-02-23",
   "weekday": "周二",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-005",
   "unitName": "阶段测试 P4",
   "objective": "检验 P4 阶段目标：阅读提速与续写独立成文是否达标。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d164-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d164-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d164-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d164-b1-t0",
       "text": "逐题归因 + 是否进入 Remediation 判定",
       "minutes": 90,
       "done": false
      },
      {
       "id": "d164-b1-t1",
       "text": "写入 Change Log",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d164-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d164-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d164-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d164-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d164-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "客观题综合卷 + 续写 1 篇",
    "criteria": "客观题 ≥92/110；续写 ≥20/25"
   },
   "completionCriteria": "客观题综合卷 + 续写 1 篇（客观题 ≥92/110；续写 ≥20/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·真题应用文"
  },
  {
   "day": 165,
   "date": "2027-02-24",
   "weekday": "周三",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-006",
   "unitName": "应用文·真题应用文",
   "objective": "真题应用文稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d165-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d165-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d165-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d165-b1-t0",
       "text": "真题应用文 1 篇限时 + 逐点批改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d165-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d165-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d165-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d165-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d165-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题应用文 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "真题应用文 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·真题应用文"
  },
  {
   "day": 166,
   "date": "2027-02-25",
   "weekday": "周四",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-006",
   "unitName": "应用文·真题应用文",
   "objective": "真题应用文稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d166-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d166-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d166-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d166-b1-t0",
       "text": "真题应用文 1 篇 + 句式升级",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d166-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d166-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d166-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d166-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d166-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题应用文 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "真题应用文 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·真题应用文"
  },
  {
   "day": 167,
   "date": "2027-02-26",
   "weekday": "周五",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-006",
   "unitName": "应用文·真题应用文",
   "objective": "真题应用文稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d167-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d167-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d167-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d167-b1-t0",
       "text": "真题应用文 1 篇 + 与范文对标",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d167-b2-t0",
       "text": "听力 1 组限时 + 场景词补录",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d167-b2-t1",
       "text": "错题句跟读",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d167-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d167-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d167-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题应用文 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "真题应用文 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：应用文·真题应用文"
  },
  {
   "day": 168,
   "date": "2027-02-27",
   "weekday": "周六",
   "week": 24,
   "phase": 4,
   "phaseName": "阅读提速 + 续写独立成文",
   "weekTheme": "阶段测试 P4 + 真题应用文",
   "weekTarget": "客观题 ≥92/110；续写 ≥20/25",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "F-006",
   "unitName": "应用文·真题应用文",
   "objective": "真题应用文稳定 ≥12/15。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 45,
     "tasks": [
      {
       "id": "d168-b0-t0",
       "text": "每日 80 词快速过",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d168-b0-t1",
       "text": "辨析组 E7–E12 滚动",
       "minutes": 20,
       "done": false
      },
      {
       "id": "d168-b0-t2",
       "text": "二轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d168-b1-t0",
       "text": "真题应用文 1 篇 + 个人模板定稿",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d168-b2-t0",
       "text": "限时阅读 3–4 篇",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d168-b2-t1",
       "text": "长难句拆解 3 句 + 摘句",
       "minutes": 25,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 65,
     "tasks": [
      {
       "id": "d168-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 26,
       "done": false
      },
      {
       "id": "d168-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 19,
       "done": false
      },
      {
       "id": "d168-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 20,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题应用文 4 篇",
    "criteria": "平均 ≥12/15"
   },
   "completionCriteria": "真题应用文 4 篇（平均 ≥12/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 169,
   "date": "2027-02-28",
   "weekday": "周日",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-4",
   "unitName": "Phase 4 阶段测试：阅读提速 + 续写独立成文",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d169-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d169-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d169-b1-t0",
       "text": "对照通过标准：阅读整卷客观题 ≥92/110；续写独立成文 ≥20/25",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d169-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d169-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d169-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d169-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "阅读整卷限时 + 续写独立成文",
    "阅读整卷客观题 ≥92/110；续写独立成文 ≥20/25"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M4 里程碑对照：2027-02-28 客观题 ≥92 / 写作 ≥28 / 总分 ≈120"
  },
  {
   "day": 170,
   "date": "2027-03-01",
   "weekday": "周一",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d170-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d170-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d170-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d170-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d170-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d170-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d170-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d170-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d170-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·完形精做（近 5 年）"
  },
  {
   "day": 171,
   "date": "2027-03-02",
   "weekday": "周二",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d171-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d171-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d171-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d171-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d171-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d171-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d171-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d171-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d171-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·完形精做（近 5 年）"
  },
  {
   "day": 172,
   "date": "2027-03-03",
   "weekday": "周三",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d172-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d172-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d172-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d172-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d172-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d172-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d172-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d172-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d172-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·完形精做（近 5 年）"
  },
  {
   "day": 173,
   "date": "2027-03-04",
   "weekday": "周四",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d173-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d173-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d173-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d173-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d173-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d173-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d173-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d173-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d173-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·完形精做（近 5 年）"
  },
  {
   "day": 174,
   "date": "2027-03-05",
   "weekday": "周五",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d174-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d174-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d174-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d174-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d174-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d174-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d174-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d174-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d174-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·完形精做（近 5 年）"
  },
  {
   "day": 175,
   "date": "2027-03-06",
   "weekday": "周六",
   "week": 25,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（上）",
   "weekTarget": "真题完形 ≥12/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d175-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d175-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d175-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d175-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d175-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d175-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d175-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d175-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d175-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 176,
   "date": "2027-03-07",
   "weekday": "周日",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-26",
   "unitName": "周回流夜（W26）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d176-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d176-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d176-b1-t0",
       "text": "本周达标线：真题阅读 ≥85%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d176-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d176-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d176-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "真题阅读 ≥85%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W27 新单元。"
  },
  {
   "day": 177,
   "date": "2027-03-08",
   "weekday": "周一",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "D",
   "unitId": "T-006",
   "unitName": "真题·完形精做（近 5 年）",
   "objective": "逐套吃干近 5 年新课标 I 卷完形，错题 100% 归因。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d177-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d177-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d177-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d177-b1-t0",
       "text": "真题完形 1 篇精做（15 分钟）+ 逐空标线索 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "D",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d177-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d177-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d177-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d177-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d177-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题完形 7 篇",
    "criteria": "平均 ≥12/15，错题全部归因"
   },
   "completionCriteria": "真题完形 7 篇（平均 ≥12/15，错题全部归因）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 178,
   "date": "2027-03-09",
   "weekday": "周二",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d178-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d178-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d178-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d178-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d178-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d178-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d178-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d178-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d178-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 179,
   "date": "2027-03-10",
   "weekday": "周三",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d179-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d179-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d179-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d179-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d179-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d179-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d179-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d179-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d179-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 180,
   "date": "2027-03-11",
   "weekday": "周四",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d180-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d180-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d180-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d180-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d180-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d180-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d180-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d180-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d180-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 181,
   "date": "2027-03-12",
   "weekday": "周五",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d181-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d181-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d181-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d181-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d181-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d181-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d181-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d181-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d181-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 182,
   "date": "2027-03-13",
   "weekday": "周六",
   "week": 26,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·完形 + 阅读精做（下）",
   "weekTarget": "真题阅读 ≥85%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d182-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d182-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d182-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d182-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d182-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d182-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d182-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d182-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d182-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 183,
   "date": "2027-03-14",
   "weekday": "周日",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-27",
   "unitName": "周回流夜（W27）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d183-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d183-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d183-b1-t0",
       "text": "本周达标线：语法填空 ≥13/15",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d183-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d183-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d183-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "语法填空 ≥13/15"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W28 新单元。"
  },
  {
   "day": 184,
   "date": "2027-03-15",
   "weekday": "周一",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d184-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d184-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d184-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d184-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d184-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d184-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d184-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d184-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d184-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·阅读精做（近 5 年）"
  },
  {
   "day": 185,
   "date": "2027-03-16",
   "weekday": "周二",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "C",
   "unitId": "T-007",
   "unitName": "真题·阅读精做（近 5 年）",
   "objective": "逐篇精做真题阅读，定位长难句与出题点规律。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d185-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d185-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d185-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d185-b1-t0",
       "text": "真题阅读 4 篇（限时 28 分钟）+ 长难句拆解 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "C",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d185-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d185-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d185-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d185-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d185-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题阅读 7 天量",
    "criteria": "正确率 ≥85%，长难句全部拆解"
   },
   "completionCriteria": "真题阅读 7 天量（正确率 ≥85%，长难句全部拆解）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·语法填空精做"
  },
  {
   "day": 186,
   "date": "2027-03-17",
   "weekday": "周三",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-008",
   "unitName": "真题·语法填空精做",
   "objective": "真题语法填空稳定 ≥13/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d186-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d186-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d186-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d186-b1-t0",
       "text": "真题语法填空 3 篇限时 + 逐空归因到考点编号",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d186-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d186-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d186-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d186-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d186-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题语法填空 4 篇",
    "criteria": "平均 ≥13/15"
   },
   "completionCriteria": "真题语法填空 4 篇（平均 ≥13/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·语法填空精做"
  },
  {
   "day": 187,
   "date": "2027-03-18",
   "weekday": "周四",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-008",
   "unitName": "真题·语法填空精做",
   "objective": "真题语法填空稳定 ≥13/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d187-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d187-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d187-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d187-b1-t0",
       "text": "真题语法填空 3 篇限时 + 逐空归因到考点编号",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d187-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d187-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d187-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d187-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d187-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题语法填空 4 篇",
    "criteria": "平均 ≥13/15"
   },
   "completionCriteria": "真题语法填空 4 篇（平均 ≥13/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·语法填空精做"
  },
  {
   "day": 188,
   "date": "2027-03-19",
   "weekday": "周五",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-008",
   "unitName": "真题·语法填空精做",
   "objective": "真题语法填空稳定 ≥13/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d188-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d188-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d188-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d188-b1-t0",
       "text": "真题语法填空 3 篇限时 + 逐空归因到考点编号",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d188-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d188-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d188-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d188-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d188-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题语法填空 4 篇",
    "criteria": "平均 ≥13/15"
   },
   "completionCriteria": "真题语法填空 4 篇（平均 ≥13/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·语法填空精做"
  },
  {
   "day": 189,
   "date": "2027-03-20",
   "weekday": "周六",
   "week": 27,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·语法填空 + 写作实战",
   "weekTarget": "语法填空 ≥13/15",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "E",
   "unitId": "T-008",
   "unitName": "真题·语法填空精做",
   "objective": "真题语法填空稳定 ≥13/15。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d189-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d189-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d189-b0-t2",
       "text": "三轮：周六辨析组加练",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d189-b1-t0",
       "text": "真题语法填空 3 篇限时 + 逐空归因到考点编号",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "E",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d189-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d189-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d189-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d189-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d189-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题语法填空 4 篇",
    "criteria": "平均 ≥13/15"
   },
   "completionCriteria": "真题语法填空 4 篇（平均 ≥13/15）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 190,
   "date": "2027-03-21",
   "weekday": "周日",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-28",
   "unitName": "周回流夜（W28）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d190-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d190-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d190-b1-t0",
       "text": "本周达标线：听力 ≥24/30；红标二轮 ≥90%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d190-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d190-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d190-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "听力 ≥24/30；红标二轮 ≥90%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W29 新单元。"
  },
  {
   "day": 191,
   "date": "2027-03-22",
   "weekday": "周一",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "T-009",
   "unitName": "真题·写作实训",
   "objective": "真题应用文与续写各达成个人目标线。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d191-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d191-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d191-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d191-b1-t0",
       "text": "真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d191-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d191-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d191-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d191-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d191-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题写作 5 篇",
    "criteria": "应用文 ≥12/15，续写 ≥21/25"
   },
   "completionCriteria": "真题写作 5 篇（应用文 ≥12/15，续写 ≥21/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·写作实训"
  },
  {
   "day": 192,
   "date": "2027-03-23",
   "weekday": "周二",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "T-009",
   "unitName": "真题·写作实训",
   "objective": "真题应用文与续写各达成个人目标线。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d192-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d192-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d192-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d192-b1-t0",
       "text": "真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d192-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d192-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d192-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d192-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d192-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题写作 5 篇",
    "criteria": "应用文 ≥12/15，续写 ≥21/25"
   },
   "completionCriteria": "真题写作 5 篇（应用文 ≥12/15，续写 ≥21/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·写作实训"
  },
  {
   "day": 193,
   "date": "2027-03-24",
   "weekday": "周三",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "T-009",
   "unitName": "真题·写作实训",
   "objective": "真题应用文与续写各达成个人目标线。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d193-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d193-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d193-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d193-b1-t0",
       "text": "真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d193-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d193-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d193-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d193-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d193-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题写作 5 篇",
    "criteria": "应用文 ≥12/15，续写 ≥21/25"
   },
   "completionCriteria": "真题写作 5 篇（应用文 ≥12/15，续写 ≥21/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·写作实训"
  },
  {
   "day": 194,
   "date": "2027-03-25",
   "weekday": "周四",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "T-009",
   "unitName": "真题·写作实训",
   "objective": "真题应用文与续写各达成个人目标线。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d194-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d194-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d194-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d194-b1-t0",
       "text": "真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d194-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d194-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d194-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d194-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d194-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题写作 5 篇",
    "criteria": "应用文 ≥12/15，续写 ≥21/25"
   },
   "completionCriteria": "真题写作 5 篇（应用文 ≥12/15，续写 ≥21/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·写作实训"
  },
  {
   "day": 195,
   "date": "2027-03-26",
   "weekday": "周五",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "F",
   "unitId": "T-009",
   "unitName": "真题·写作实训",
   "objective": "真题应用文与续写各达成个人目标线。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d195-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d195-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d195-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d195-b1-t0",
       "text": "真题应用文 1 篇 + 真题续写 1 篇（限时）+ 逐句改",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "F",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d195-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d195-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d195-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d195-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d195-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题写作 5 篇",
    "criteria": "应用文 ≥12/15，续写 ≥21/25"
   },
   "completionCriteria": "真题写作 5 篇（应用文 ≥12/15，续写 ≥21/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·听力"
  },
  {
   "day": 196,
   "date": "2027-03-27",
   "weekday": "周六",
   "week": 28,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·听力 + 错题清零",
   "weekTarget": "听力 ≥24/30；红标二轮 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "T-010",
   "unitName": "真题·听力",
   "objective": "真题听力稳定 ≥24/30。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d196-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d196-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d196-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d196-b1-t0",
       "text": "真题听力 1 组限时 + 错题句跟读 + 场景词补录",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d196-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d196-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d196-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d196-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d196-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题听力 3 组",
    "criteria": "平均 ≥24/30"
   },
   "completionCriteria": "真题听力 3 组（平均 ≥24/30）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 197,
   "date": "2027-03-28",
   "weekday": "周日",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-29",
   "unitName": "周回流夜（W29）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d197-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d197-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d197-b1-t0",
       "text": "本周达标线：客观题 ≥95/110",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d197-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d197-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d197-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "客观题 ≥95/110"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W30 新单元。"
  },
  {
   "day": 198,
   "date": "2027-03-29",
   "weekday": "周一",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "T-010",
   "unitName": "真题·听力",
   "objective": "真题听力稳定 ≥24/30。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d198-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d198-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d198-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d198-b1-t0",
       "text": "真题听力 1 组限时 + 错题句跟读 + 场景词补录",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d198-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d198-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d198-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d198-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d198-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题听力 3 组",
    "criteria": "平均 ≥24/30"
   },
   "completionCriteria": "真题听力 3 组（平均 ≥24/30）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·听力"
  },
  {
   "day": 199,
   "date": "2027-03-30",
   "weekday": "周二",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "G",
   "unitId": "T-010",
   "unitName": "真题·听力",
   "objective": "真题听力稳定 ≥24/30。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d199-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d199-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d199-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d199-b1-t0",
       "text": "真题听力 1 组限时 + 错题句跟读 + 场景词补录",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "G",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d199-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d199-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d199-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d199-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d199-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题听力 3 组",
    "criteria": "平均 ≥24/30"
   },
   "completionCriteria": "真题听力 3 组（平均 ≥24/30）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·错题归因与清零"
  },
  {
   "day": 200,
   "date": "2027-03-31",
   "weekday": "周三",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-011",
   "unitName": "真题·错题归因与清零",
   "objective": "真题错题全部归因并完成第一轮清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d200-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d200-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d200-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d200-b1-t0",
       "text": "真题错题全量分类统计（按模块 × 错误类型）",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d200-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d200-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d200-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d200-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d200-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题清零清单",
    "criteria": "红标错题二轮正确率 ≥90%"
   },
   "completionCriteria": "错题清零清单（红标错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·错题归因与清零"
  },
  {
   "day": 201,
   "date": "2027-04-01",
   "weekday": "周四",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-011",
   "unitName": "真题·错题归因与清零",
   "objective": "真题错题全部归因并完成第一轮清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d201-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d201-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d201-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d201-b1-t0",
       "text": "红标错题重做第 1 组",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d201-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d201-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d201-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d201-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d201-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题清零清单",
    "criteria": "红标错题二轮正确率 ≥90%"
   },
   "completionCriteria": "错题清零清单（红标错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·错题归因与清零"
  },
  {
   "day": 202,
   "date": "2027-04-02",
   "weekday": "周五",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-011",
   "unitName": "真题·错题归因与清零",
   "objective": "真题错题全部归因并完成第一轮清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d202-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d202-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d202-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d202-b1-t0",
       "text": "红标错题重做第 2 组",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d202-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d202-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d202-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d202-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d202-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题清零清单",
    "criteria": "红标错题二轮正确率 ≥90%"
   },
   "completionCriteria": "错题清零清单（红标错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·错题归因与清零"
  },
  {
   "day": 203,
   "date": "2027-04-03",
   "weekday": "周六",
   "week": 29,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·错题清零 + 整卷限时",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-011",
   "unitName": "真题·错题归因与清零",
   "objective": "真题错题全部归因并完成第一轮清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d203-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d203-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d203-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d203-b1-t0",
       "text": "黄标错题重做 + 错因标签复核",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d203-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d203-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d203-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d203-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d203-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题清零清单",
    "criteria": "红标错题二轮正确率 ≥90%"
   },
   "completionCriteria": "错题清零清单（红标错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 204,
   "date": "2027-04-04",
   "weekday": "周日",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-30",
   "unitName": "周回流夜（W30）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d204-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d204-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d204-b1-t0",
       "text": "本周达标线：客观题 ≥95/110",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d204-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d204-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d204-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "客观题 ≥95/110"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W31 新单元。"
  },
  {
   "day": 205,
   "date": "2027-04-05",
   "weekday": "周一",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-011",
   "unitName": "真题·错题归因与清零",
   "objective": "真题错题全部归因并完成第一轮清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d205-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d205-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d205-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d205-b1-t0",
       "text": "清零验收 + 遗留问题写入 Change Log",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d205-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d205-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d205-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d205-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d205-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错题清零清单",
    "criteria": "红标错题二轮正确率 ≥90%"
   },
   "completionCriteria": "错题清零清单（红标错题二轮正确率 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·整卷限时"
  },
  {
   "day": 206,
   "date": "2027-04-06",
   "weekday": "周二",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-012",
   "unitName": "真题·整卷限时",
   "objective": "真题整卷在 120 分钟内完成，客观题 ≥95/110。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d206-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d206-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d206-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d206-b1-t0",
       "text": "真题整卷限时 120 分钟",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d206-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d206-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d206-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d206-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d206-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题整卷 2 套",
    "criteria": "客观题 ≥95/110"
   },
   "completionCriteria": "真题整卷 2 套（客观题 ≥95/110）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·整卷限时"
  },
  {
   "day": 207,
   "date": "2027-04-07",
   "weekday": "周三",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-012",
   "unitName": "真题·整卷限时",
   "objective": "真题整卷在 120 分钟内完成，客观题 ≥95/110。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d207-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d207-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d207-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d207-b1-t0",
       "text": "整卷逐题归因 + 时间分配复盘",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d207-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d207-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d207-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d207-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d207-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题整卷 2 套",
    "criteria": "客观题 ≥95/110"
   },
   "completionCriteria": "真题整卷 2 套（客观题 ≥95/110）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·整卷限时"
  },
  {
   "day": 208,
   "date": "2027-04-08",
   "weekday": "周四",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-012",
   "unitName": "真题·整卷限时",
   "objective": "真题整卷在 120 分钟内完成，客观题 ≥95/110。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d208-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d208-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d208-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d208-b1-t0",
       "text": "真题整卷限时 120 分钟",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d208-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d208-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d208-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d208-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d208-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题整卷 2 套",
    "criteria": "客观题 ≥95/110"
   },
   "completionCriteria": "真题整卷 2 套（客观题 ≥95/110）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·整卷限时"
  },
  {
   "day": 209,
   "date": "2027-04-09",
   "weekday": "周五",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-012",
   "unitName": "真题·整卷限时",
   "objective": "真题整卷在 120 分钟内完成，客观题 ≥95/110。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d209-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d209-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d209-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d209-b1-t0",
       "text": "整卷归因 + 与上套对比",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d209-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d209-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d209-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d209-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d209-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题整卷 2 套",
    "criteria": "客观题 ≥95/110"
   },
   "completionCriteria": "真题整卷 2 套（客观题 ≥95/110）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：真题·整卷限时"
  },
  {
   "day": 210,
   "date": "2027-04-10",
   "weekday": "周六",
   "week": 30,
   "phase": 5,
   "phaseName": "真题实战",
   "weekTheme": "真题·整卷限时 + 阶段测试",
   "weekTarget": "客观题 ≥95/110",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-012",
   "unitName": "真题·整卷限时",
   "objective": "真题整卷在 120 分钟内完成，客观题 ≥95/110。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 40,
     "tasks": [
      {
       "id": "d210-b0-t0",
       "text": "真题高频词 + 错题生词本 60 个",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d210-b0-t1",
       "text": "辨析组滚动",
       "minutes": 18,
       "done": false
      },
      {
       "id": "d210-b0-t2",
       "text": "三轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 120,
     "tasks": [
      {
       "id": "d210-b1-t0",
       "text": "时间分配与答题顺序结论定稿",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d210-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d210-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d210-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d210-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d210-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "真题整卷 2 套",
    "criteria": "客观题 ≥95/110"
   },
   "completionCriteria": "真题整卷 2 套（客观题 ≥95/110）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 211,
   "date": "2027-04-11",
   "weekday": "周日",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-5",
   "unitName": "Phase 5 阶段测试：真题实战",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d211-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d211-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d211-b1-t0",
       "text": "对照通过标准：真题客观题 ≥95/110，错题 100% 归因",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d211-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d211-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d211-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d211-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "真题客观题部分",
    "真题客观题 ≥95/110，错题 100% 归因"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M5 里程碑对照：2027-04-11 客观题 ≥95 / 写作 ≥29 / 总分 ≈124"
  },
  {
   "day": 212,
   "date": "2027-04-12",
   "weekday": "周一",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d212-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d212-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d212-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d212-b1-t0",
       "text": "全真模考第 1 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d212-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d212-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d212-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d212-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d212-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 213,
   "date": "2027-04-13",
   "weekday": "周二",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d213-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d213-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d213-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d213-b1-t0",
       "text": "全真模考第 1 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d213-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d213-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d213-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d213-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d213-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 214,
   "date": "2027-04-14",
   "weekday": "周三",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d214-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d214-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d214-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d214-b1-t0",
       "text": "全真模考第 2 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d214-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d214-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d214-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d214-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d214-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 215,
   "date": "2027-04-15",
   "weekday": "周四",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d215-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d215-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d215-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d215-b1-t0",
       "text": "全真模考第 2 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d215-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d215-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d215-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d215-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d215-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 216,
   "date": "2027-04-16",
   "weekday": "周五",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d216-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d216-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d216-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d216-b1-t0",
       "text": "全真模考第 3 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d216-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d216-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d216-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d216-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d216-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 217,
   "date": "2027-04-17",
   "weekday": "周六",
   "week": 31,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（1–2 次）+ 错题回炉",
   "weekTarget": "总分 ≥118",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d217-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d217-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d217-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d217-b1-t0",
       "text": "全真模考第 3 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d217-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d217-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d217-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d217-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d217-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 218,
   "date": "2027-04-18",
   "weekday": "周日",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-32",
   "unitName": "周回流夜（W32）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d218-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d218-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d218-b1-t0",
       "text": "本周达标线：总分 ≥120",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d218-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d218-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d218-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "总分 ≥120"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W33 新单元。"
  },
  {
   "day": 219,
   "date": "2027-04-19",
   "weekday": "周一",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d219-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d219-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d219-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d219-b1-t0",
       "text": "全真模考第 4 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d219-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d219-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d219-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d219-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d219-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 220,
   "date": "2027-04-20",
   "weekday": "周二",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d220-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d220-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d220-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d220-b1-t0",
       "text": "全真模考第 4 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d220-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d220-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d220-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d220-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d220-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 221,
   "date": "2027-04-21",
   "weekday": "周三",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d221-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d221-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d221-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d221-b1-t0",
       "text": "全真模考第 5 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d221-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d221-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d221-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d221-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d221-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 222,
   "date": "2027-04-22",
   "weekday": "周四",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d222-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d222-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d222-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d222-b1-t0",
       "text": "全真模考第 5 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d222-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d222-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d222-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d222-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d222-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 223,
   "date": "2027-04-23",
   "weekday": "周五",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d223-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d223-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d223-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d223-b1-t0",
       "text": "全真模考第 6 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d223-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d223-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d223-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d223-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d223-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：全真模考（6 次）"
  },
  {
   "day": 224,
   "date": "2027-04-24",
   "weekday": "周六",
   "week": 32,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（3–4 次）+ 弱项清零",
   "weekTarget": "总分 ≥120",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-013",
   "unitName": "全真模考（6 次）",
   "objective": "6 次全真模考稳定到 ≥120 总分，写作 ≥28。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d224-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d224-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d224-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d224-b1-t0",
       "text": "全真模考第 6 次（120 分钟，含写作）+ 当次即时归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d224-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d224-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d224-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d224-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d224-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "全真模考 6 次",
    "criteria": "总分 ≥120，写作 ≥28，对照里程碑 ±3 分"
   },
   "completionCriteria": "全真模考 6 次（总分 ≥120，写作 ≥28，对照里程碑 ±3 分）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 225,
   "date": "2027-04-25",
   "weekday": "周日",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-33",
   "unitName": "周回流夜（W33）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d225-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d225-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d225-b1-t0",
       "text": "本周达标线：总分 ≥122",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d225-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d225-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d225-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "总分 ≥122"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W34 新单元。"
  },
  {
   "day": 226,
   "date": "2027-04-26",
   "weekday": "周一",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d226-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d226-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d226-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d226-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d226-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d226-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d226-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d226-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d226-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：模考错题回炉"
  },
  {
   "day": 227,
   "date": "2027-04-27",
   "weekday": "周二",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d227-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d227-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d227-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d227-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d227-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d227-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d227-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d227-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d227-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：模考错题回炉"
  },
  {
   "day": 228,
   "date": "2027-04-28",
   "weekday": "周三",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d228-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d228-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d228-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d228-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d228-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d228-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d228-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d228-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d228-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：模考错题回炉"
  },
  {
   "day": 229,
   "date": "2027-04-29",
   "weekday": "周四",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d229-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d229-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d229-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d229-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d229-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d229-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d229-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d229-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d229-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：模考错题回炉"
  },
  {
   "day": 230,
   "date": "2027-04-30",
   "weekday": "周五",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d230-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d230-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d230-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d230-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d230-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d230-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d230-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d230-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d230-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：模考错题回炉"
  },
  {
   "day": 231,
   "date": "2027-05-01",
   "weekday": "周六",
   "week": 33,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（5 次）+ 高频错点回看",
   "weekTarget": "总分 ≥122",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-014",
   "unitName": "模考错题回炉",
   "objective": "每次模考后 24 小时内完成错题回炉，防止同类错误重复。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d231-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d231-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d231-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d231-b1-t0",
       "text": "当次模考错题重做 + 错误模式统计 + 定向加练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d231-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d231-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d231-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d231-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d231-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "回炉验收",
    "criteria": "同类错误连续两次模考下降"
   },
   "completionCriteria": "回炉验收（同类错误连续两次模考下降）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 232,
   "date": "2027-05-02",
   "weekday": "周日",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-34",
   "unitName": "周回流夜（W34）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d232-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d232-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d232-b1-t0",
       "text": "本周达标线：总分 ≥122，写作 ≥28",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d232-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d232-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d232-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "总分 ≥122，写作 ≥28"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W35 新单元。"
  },
  {
   "day": 233,
   "date": "2027-05-03",
   "weekday": "周一",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d233-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d233-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d233-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d233-b1-t0",
       "text": "完形最弱线索专项 + 1 篇限时",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d233-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d233-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d233-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d233-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d233-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：弱项清零专项"
  },
  {
   "day": 234,
   "date": "2027-05-04",
   "weekday": "周二",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d234-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d234-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d234-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d234-b1-t0",
       "text": "续写情节方向专项 + 1 篇限时",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d234-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d234-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d234-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d234-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d234-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：弱项清零专项"
  },
  {
   "day": 235,
   "date": "2027-05-05",
   "weekday": "周三",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d235-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d235-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d235-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d235-b1-t0",
       "text": "完形限时 2 篇 + 归因",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d235-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d235-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d235-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d235-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d235-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：弱项清零专项"
  },
  {
   "day": 236,
   "date": "2027-05-06",
   "weekday": "周四",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d236-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d236-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d236-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d236-b1-t0",
       "text": "续写语言硬伤专项 + 1 篇",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d236-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d236-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d236-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d236-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d236-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：弱项清零专项"
  },
  {
   "day": 237,
   "date": "2027-05-07",
   "weekday": "周五",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d237-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d237-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d237-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d237-b1-t0",
       "text": "完形 + 续写联合限时",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d237-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d237-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d237-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d237-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d237-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：弱项清零专项"
  },
  {
   "day": 238,
   "date": "2027-05-08",
   "weekday": "周六",
   "week": 34,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "全真模考（6 次）+ 弱项清零",
   "weekTarget": "总分 ≥122，写作 ≥28",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-015",
   "unitName": "弱项清零专项",
   "objective": "按个人最弱 2 项（完形/续写）做定向清零。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d238-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d238-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d238-b0-t2",
       "text": "四轮：周六辨析组加练",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d238-b1-t0",
       "text": "弱项清零验收与结论",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d238-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d238-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d238-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d238-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d238-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "弱项专项 6 天",
    "criteria": "完形 ≥13/15；续写 ≥22/25"
   },
   "completionCriteria": "弱项专项 6 天（完形 ≥13/15；续写 ≥22/25）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 239,
   "date": "2027-05-09",
   "weekday": "周日",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-35",
   "unitName": "周回流夜（W35）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d239-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d239-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d239-b1-t0",
       "text": "本周达标线：整卷不超时",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d239-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d239-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d239-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "整卷不超时"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W36 新单元。"
  },
  {
   "day": 240,
   "date": "2027-05-10",
   "weekday": "周一",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-016",
   "unitName": "高频错点回看",
   "objective": "把手册考点与个人错题清单做最后一轮系统性回看。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d240-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d240-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d240-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d240-b1-t0",
       "text": "高频错点清单分组回看（每天 1 组）+ 对应小练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d240-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d240-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d240-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d240-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d240-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错点清单",
    "criteria": "清单全部过一遍，无未处理项"
   },
   "completionCriteria": "错点清单（清单全部过一遍，无未处理项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：高频错点回看"
  },
  {
   "day": 241,
   "date": "2027-05-11",
   "weekday": "周二",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-016",
   "unitName": "高频错点回看",
   "objective": "把手册考点与个人错题清单做最后一轮系统性回看。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d241-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d241-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d241-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d241-b1-t0",
       "text": "高频错点清单分组回看（每天 1 组）+ 对应小练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d241-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d241-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d241-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d241-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d241-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错点清单",
    "criteria": "清单全部过一遍，无未处理项"
   },
   "completionCriteria": "错点清单（清单全部过一遍，无未处理项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：高频错点回看"
  },
  {
   "day": 242,
   "date": "2027-05-12",
   "weekday": "周三",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-016",
   "unitName": "高频错点回看",
   "objective": "把手册考点与个人错题清单做最后一轮系统性回看。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d242-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d242-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d242-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d242-b1-t0",
       "text": "高频错点清单分组回看（每天 1 组）+ 对应小练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d242-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d242-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d242-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d242-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d242-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错点清单",
    "criteria": "清单全部过一遍，无未处理项"
   },
   "completionCriteria": "错点清单（清单全部过一遍，无未处理项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：高频错点回看"
  },
  {
   "day": 243,
   "date": "2027-05-13",
   "weekday": "周四",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-016",
   "unitName": "高频错点回看",
   "objective": "把手册考点与个人错题清单做最后一轮系统性回看。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d243-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d243-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d243-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d243-b1-t0",
       "text": "高频错点清单分组回看（每天 1 组）+ 对应小练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d243-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d243-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d243-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d243-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d243-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错点清单",
    "criteria": "清单全部过一遍，无未处理项"
   },
   "completionCriteria": "错点清单（清单全部过一遍，无未处理项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：高频错点回看"
  },
  {
   "day": 244,
   "date": "2027-05-14",
   "weekday": "周五",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "T-016",
   "unitName": "高频错点回看",
   "objective": "把手册考点与个人错题清单做最后一轮系统性回看。",
   "estMinutes": 300,
   "difficulty": "Advanced",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d244-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d244-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d244-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d244-b1-t0",
       "text": "高频错点清单分组回看（每天 1 组）+ 对应小练",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d244-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d244-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d244-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d244-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d244-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "错点清单",
    "criteria": "清单全部过一遍，无未处理项"
   },
   "completionCriteria": "错点清单（清单全部过一遍，无未处理项）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：时间分配与答题策略"
  },
  {
   "day": 245,
   "date": "2027-05-15",
   "weekday": "周六",
   "week": 35,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "时间分配定型 + 错点回看",
   "weekTarget": "整卷不超时",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "H",
   "unitId": "T-017",
   "unitName": "时间分配与答题策略",
   "objective": "固化 120 分钟时间分配与答题顺序，预留涂卡与检查时间。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d245-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d245-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d245-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d245-b1-t0",
       "text": "时间分配方案：听力20 + 阅读35 + 七选五8 + 完形15 + 语法10 + 写作32",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d245-b1-t1",
       "text": "按方案限时演练",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "H",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d245-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d245-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d245-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d245-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d245-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "策略演练",
    "criteria": "整卷按分配完成且不超时"
   },
   "completionCriteria": "策略演练（整卷按分配完成且不超时）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 246,
   "date": "2027-05-16",
   "weekday": "周日",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": true,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "REVIEW-36",
   "unitName": "周回流夜（W36）",
   "objective": "重做本周错题、完成本周自测达标线、预习下周考点，并录入数据生成周报。",
   "estMinutes": 260,
   "blocks": [
    {
     "name": "错题回流",
     "minutes": 80,
     "tasks": [
      {
       "id": "d246-b0-t0",
       "text": "重做本周错题（错题本红标优先）",
       "minutes": 50,
       "done": false
      },
      {
       "id": "d246-b0-t1",
       "text": "更新三色标记：连续两轮做对才划掉",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "周自测达标线",
     "minutes": 80,
     "tasks": [
      {
       "id": "d246-b1-t0",
       "text": "本周达标线：素材本 ≥90%，辨析组 ≥90%",
       "minutes": 80,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "预习与数据录入",
     "minutes": 100,
     "tasks": [
      {
       "id": "d246-b2-t0",
       "text": "下周考点预习",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d246-b2-t1",
       "text": "在网页录入本周数据 → 生成周报 → 复制给 AI",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d246-b2-t2",
       "text": "检查 Change Log 与 Master Plan 版本",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题",
    "本周进入复习队列的知识点"
   ],
   "assessment": [
    "周自测",
    "素材本 ≥90%，辨析组 ≥90%"
   ],
   "completionCriteria": "本周错题全部重做并更新标记；达标线测试完成。",
   "nextDayDependency": "周一进入 W37 新单元。"
  },
  {
   "day": 247,
   "date": "2027-05-17",
   "weekday": "周一",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "H",
   "unitId": "T-017",
   "unitName": "时间分配与答题策略",
   "objective": "固化 120 分钟时间分配与答题顺序，预留涂卡与检查时间。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d247-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d247-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d247-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d247-b1-t0",
       "text": "答题顺序与止损线演练",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d247-b1-t1",
       "text": "超时点复盘",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "H",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d247-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d247-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d247-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d247-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d247-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "策略演练",
    "criteria": "整卷按分配完成且不超时"
   },
   "completionCriteria": "策略演练（整卷按分配完成且不超时）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：时间分配与答题策略"
  },
  {
   "day": 248,
   "date": "2027-05-18",
   "weekday": "周二",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "H",
   "unitId": "T-017",
   "unitName": "时间分配与答题策略",
   "objective": "固化 120 分钟时间分配与答题顺序，预留涂卡与检查时间。",
   "estMinutes": 300,
   "difficulty": "Intermediate",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d248-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d248-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d248-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d248-b1-t0",
       "text": "调整后方案再演练 1 次",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "H",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d248-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d248-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d248-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d248-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d248-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "策略演练",
    "criteria": "整卷按分配完成且不超时"
   },
   "completionCriteria": "策略演练（整卷按分配完成且不超时）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：素材本与辨析组最后一轮"
  },
  {
   "day": 249,
   "date": "2027-05-19",
   "weekday": "周三",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "T-018",
   "unitName": "素材本与辨析组最后一轮",
   "objective": "素材本四类归档与 20 组辨析组完成最后一轮背诵。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d249-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d249-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d249-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d249-b1-t0",
       "text": "素材本动作/情感类回背 + 抽查",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d249-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d249-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d249-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d249-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d249-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "抽查",
    "criteria": "素材本 ≥90%，辨析组 ≥90%"
   },
   "completionCriteria": "抽查（素材本 ≥90%，辨析组 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：素材本与辨析组最后一轮"
  },
  {
   "day": 250,
   "date": "2027-05-20",
   "weekday": "周四",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "T-018",
   "unitName": "素材本与辨析组最后一轮",
   "objective": "素材本四类归档与 20 组辨析组完成最后一轮背诵。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d250-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d250-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d250-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d250-b1-t0",
       "text": "素材本环境/升华类回背 + 抽查",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d250-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d250-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d250-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d250-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d250-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "抽查",
    "criteria": "素材本 ≥90%，辨析组 ≥90%"
   },
   "completionCriteria": "抽查（素材本 ≥90%，辨析组 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：素材本与辨析组最后一轮"
  },
  {
   "day": 251,
   "date": "2027-05-21",
   "weekday": "周五",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "T-018",
   "unitName": "素材本与辨析组最后一轮",
   "objective": "素材本四类归档与 20 组辨析组完成最后一轮背诵。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d251-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d251-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d251-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d251-b1-t0",
       "text": "20 组辨析组回背 + 对比句默写",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d251-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 42,
       "done": false
      },
      {
       "id": "d251-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d251-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d251-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d251-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "抽查",
    "criteria": "素材本 ≥90%，辨析组 ≥90%"
   },
   "completionCriteria": "抽查（素材本 ≥90%，辨析组 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：素材本与辨析组最后一轮"
  },
  {
   "day": 252,
   "date": "2027-05-22",
   "weekday": "周六",
   "week": 36,
   "phase": 6,
   "phaseName": "综合强化 + 全真模考",
   "weekTheme": "素材本/辨析组最后一轮 + 阶段测试 P6",
   "weekTarget": "素材本 ≥90%，辨析组 ≥90%",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "A",
   "unitId": "T-018",
   "unitName": "素材本与辨析组最后一轮",
   "objective": "素材本四类归档与 20 组辨析组完成最后一轮背诵。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 35,
     "tasks": [
      {
       "id": "d252-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d252-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d252-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 5,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 125,
     "tasks": [
      {
       "id": "d252-b1-t0",
       "text": "动词短语归组回背 + 综合抽查",
       "minutes": 120,
       "done": false
      }
     ],
     "module": "A",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 70,
     "tasks": [
      {
       "id": "d252-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 49,
       "done": false
      },
      {
       "id": "d252-b2-t1",
       "text": "归因与摘句",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 70,
     "tasks": [
      {
       "id": "d252-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 28,
       "done": false
      },
      {
       "id": "d252-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 21,
       "done": false
      },
      {
       "id": "d252-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 21,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "抽查",
    "criteria": "素材本 ≥90%，辨析组 ≥90%"
   },
   "completionCriteria": "抽查（素材本 ≥90%，辨析组 ≥90%）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 253,
   "date": "2027-05-23",
   "weekday": "周日",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": true,
   "isStageTest": true,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "STAGE-6",
   "unitName": "Phase 6 阶段测试：综合强化 + 全真模考",
   "objective": "完成阶段测试并按提前定义的通过标准判定；未达标进入 Remediation Mode，不推翻 Master Plan。",
   "estMinutes": 300,
   "blocks": [
    {
     "name": "阶段测试（限时）",
     "minutes": 150,
     "tasks": [
      {
       "id": "d253-b0-t0",
       "text": "按阶段检测要求限时完成",
       "minutes": 110,
       "done": false
      },
      {
       "id": "d253-b0-t1",
       "text": "逐题归因：错因标签 + 考点编号",
       "minutes": 40,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "达标判定与补救",
     "minutes": 90,
     "tasks": [
      {
       "id": "d253-b1-t0",
       "text": "对照通过标准：模考总分 ≥120，写作 ≥28",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d253-b1-t1",
       "text": "未达标 → 生成 Remediation 局部调整（不推翻计划）",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d253-b1-t2",
       "text": "写入 Change Log（Level 3：阶段内调整）",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "test"
    },
    {
     "name": "周回流与预习",
     "minutes": 60,
     "tasks": [
      {
       "id": "d253-b2-t0",
       "text": "本周错题重做 + 三色标记更新",
       "minutes": 40,
       "done": false
      },
      {
       "id": "d253-b2-t1",
       "text": "下周预习 20 分钟",
       "minutes": 20,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "本周全部错题（按三色标记）",
    "本周到期复习队列知识点"
   ],
   "assessment": [
    "全真模考",
    "模考总分 ≥120，写作 ≥28"
   ],
   "completionCriteria": "完成阶段测试并给出达标判定与变更记录。",
   "nextDayDependency": "M6 里程碑对照：2027-05-23 客观题 ≥98 / 写作 ≥30 / 总分 ≈128"
  },
  {
   "day": 254,
   "date": "2027-05-24",
   "weekday": "周一",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d254-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d254-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d254-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d254-b1-t0",
       "text": "旧题 1 篇保持手感（不刷新题）",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d254-b1-t1",
       "text": "素材本回背 15 句 + 辨析组轻松过",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d254-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d254-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d254-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d254-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d254-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：考前调频·保持手感"
  },
  {
   "day": 255,
   "date": "2027-05-25",
   "weekday": "周二",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d255-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d255-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d255-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d255-b1-t0",
       "text": "旧题 1 篇 + 错题本红标清零第 1 组",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d255-b1-t1",
       "text": "素材本回背 15 句",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d255-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d255-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d255-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d255-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d255-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：考前调频·保持手感"
  },
  {
   "day": 256,
   "date": "2027-05-26",
   "weekday": "周三",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d256-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d256-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d256-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d256-b1-t0",
       "text": "旧题 1 篇 + 红标清零第 2 组",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d256-b1-t1",
       "text": "主观感受与状态记录",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d256-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d256-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d256-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d256-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d256-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：考前调频·保持手感"
  },
  {
   "day": 257,
   "date": "2027-05-27",
   "weekday": "周四",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d257-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d257-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d257-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d257-b1-t0",
       "text": "旧题 1 篇 + 写作素材 30 句过关",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d257-b1-t1",
       "text": "作息与考场流程准备",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d257-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d257-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d257-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d257-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d257-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：考前调频·保持手感"
  },
  {
   "day": 258,
   "date": "2027-05-28",
   "weekday": "周五",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d258-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d258-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d258-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d258-b1-t0",
       "text": "旧题 1 篇 + 15:00–17:00 时段模拟",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d258-b1-t1",
       "text": "轻量回顾错题清单",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d258-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d258-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d258-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d258-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d258-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：考前调频·保持手感"
  },
  {
   "day": 259,
   "date": "2027-05-29",
   "weekday": "周六",
   "week": 37,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "考前调频",
   "weekTarget": "红标清零，素材本 30 句过关",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-001",
   "unitName": "考前调频·保持手感",
   "objective": "每日 1 篇旧题保持手感，不刷新题；回背素材本；生物钟调至 15:00–17:00。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d259-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d259-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d259-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d259-b1-t0",
       "text": "旧题 1 篇 + 全清单最后过一遍",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d259-b1-t1",
       "text": "早睡早起、按高考作息",
       "minutes": 30,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d259-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d259-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d259-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d259-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d259-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "调频周检查",
    "criteria": "红标错题清零；素材本 30 句过关"
   },
   "completionCriteria": "调频周检查（红标错题清零；素材本 30 句过关）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 260,
   "date": "2027-05-30",
   "weekday": "周日",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d260-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d260-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d260-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d260-b1-t0",
       "text": "错题本红标题回顾（只读不做新题）",
       "minutes": 45,
       "done": false
      },
      {
       "id": "d260-b1-t1",
       "text": "素材本轻松过",
       "minutes": 15,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d260-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d260-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d260-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d260-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d260-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 261,
   "date": "2027-05-31",
   "weekday": "周一",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d261-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d261-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d261-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d261-b1-t0",
       "text": "辨析组轻松过 + 主观感受记录",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d261-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d261-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d261-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d261-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d261-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 262,
   "date": "2027-06-01",
   "weekday": "周二",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d262-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d262-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d262-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d262-b1-t0",
       "text": "写作素材与升华句回背",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d262-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d262-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d262-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d262-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d262-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 263,
   "date": "2027-06-02",
   "weekday": "周三",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d263-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d263-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d263-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d263-b1-t0",
       "text": "考场踏点与路线确认",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d263-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d263-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d263-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d263-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d263-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 264,
   "date": "2027-06-03",
   "weekday": "周四",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d264-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d264-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d264-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d264-b1-t0",
       "text": "15:00–17:00 时段做 1 篇旧题找节奏",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d264-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d264-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d264-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d264-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d264-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 265,
   "date": "2027-06-04",
   "weekday": "周五",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d265-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d265-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d265-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d265-b1-t0",
       "text": "全清单最后过一遍 + 早睡",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d265-b2-t0",
       "text": "听力 1 组限时（含真题）",
       "minutes": 54,
       "done": false
      },
      {
       "id": "d265-b2-t1",
       "text": "跟读与场景词补录",
       "minutes": 36,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d265-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d265-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d265-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "次日：缓冲周·保持状态"
  },
  {
   "day": 266,
   "date": "2027-06-05",
   "weekday": "周六",
   "week": 38,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "缓冲周保持状态",
   "weekTarget": "状态稳定，不刷新题",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "P7-002",
   "unitName": "缓冲周·保持状态",
   "objective": "不排新任务，只回顾错题红标与素材本；踏点看考场。",
   "estMinutes": 300,
   "difficulty": "Basic",
   "blocks": [
    {
     "name": "词汇打卡",
     "minutes": 30,
     "tasks": [
      {
       "id": "d266-b0-t0",
       "text": "辨析组 + 素材本 + 错题生词 40 个",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d266-b0-t1",
       "text": "轻松过，保状态",
       "minutes": 13,
       "done": false
      },
      {
       "id": "d266-b0-t2",
       "text": "四轮：滚动复现",
       "minutes": 4,
       "done": false
      }
     ],
     "module": "A",
     "kind": "vocab"
    },
    {
     "name": "专项主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d266-b1-t0",
       "text": "轻量回顾 + 心态调整，不再做题",
       "minutes": 60,
       "done": false
      }
     ],
     "module": "I",
     "kind": "main"
    },
    {
     "name": "第二主块",
     "minutes": 90,
     "tasks": [
      {
       "id": "d266-b2-t0",
       "text": "限时阅读整组（43 分钟/50 分）",
       "minutes": 62,
       "done": false
      },
      {
       "id": "d266-b2-t1",
       "text": "归因与摘句",
       "minutes": 28,
       "done": false
      }
     ],
     "module": "C",
     "kind": "second"
    },
    {
     "name": "睡前回流",
     "minutes": 90,
     "tasks": [
      {
       "id": "d266-b3-t0",
       "text": "错题整理：写错因标签 + 考点编号",
       "minutes": 36,
       "done": false
      },
      {
       "id": "d266-b3-t1",
       "text": "回看手册对应考点判断流程",
       "minutes": 27,
       "done": false
      },
      {
       "id": "d266-b3-t2",
       "text": "背诵素材本 / 辨析组",
       "minutes": 27,
       "done": false
      }
     ],
     "module": "I",
     "kind": "evening"
    }
   ],
   "reviewTasks": [
    "复习队列今日到期项（Review Queue 自动排程）",
    "昨日错题抽 3 题"
   ],
   "assessment": {
    "type": "缓冲周检查",
    "criteria": "状态稳定，无新错题"
   },
   "completionCriteria": "缓冲周检查（状态稳定，无新错题）；并完成四块任务 + 录入数据",
   "nextDayDependency": "本阶段完成。"
  },
  {
   "day": 267,
   "date": "2027-06-06",
   "weekday": "周日",
   "week": 39,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "—",
   "weekTarget": "—",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": true,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "PRE-267",
   "unitName": "考前准备",
   "objective": "不刷新题；只看错题红标与素材本，调整作息与心态。",
   "estMinutes": 180,
   "blocks": [
    {
     "name": "轻量回顾",
     "minutes": 120,
     "tasks": [
      {
       "id": "d267-b0-t0",
       "text": "错题本红标最后过一遍",
       "minutes": 60,
       "done": false
      },
      {
       "id": "d267-b0-t1",
       "text": "素材本与升华句过一遍",
       "minutes": 60,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "状态管理",
     "minutes": 60,
     "tasks": [
      {
       "id": "d267-b1-t0",
       "text": "考场踏点与路线确认",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d267-b1-t1",
       "text": "心态调整：正常发挥即可",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "错题红标清单",
    "素材本四类归档"
   ],
   "assessment": [
    "考前检查",
    "无新错题，状态稳定"
   ],
   "completionCriteria": "不刷新题；作息与高考同步。",
   "nextDayDependency": "—"
  },
  {
   "day": 268,
   "date": "2027-06-07",
   "weekday": "周一",
   "week": 39,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "—",
   "weekTarget": "—",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": false,
   "isPreExam": true,
   "isDiagnostic": false,
   "module": "I",
   "unitId": "PRE-268",
   "unitName": "休息与考场准备",
   "objective": "不刷新题；只看错题红标与素材本，调整作息与心态。",
   "estMinutes": 90,
   "blocks": [
    {
     "name": "轻量回顾",
     "minutes": 60,
     "tasks": [
      {
       "id": "d268-b0-t0",
       "text": "考试物品清单核对",
       "minutes": 30,
       "done": false
      },
      {
       "id": "d268-b0-t1",
       "text": "按高考作息早睡",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    },
    {
     "name": "状态管理",
     "minutes": 30,
     "tasks": [
      {
       "id": "d268-b1-t0",
       "text": "轻量深呼吸 / 放松",
       "minutes": 30,
       "done": false
      }
     ],
     "module": null,
     "kind": "review"
    }
   ],
   "reviewTasks": [
    "错题红标清单",
    "素材本四类归档"
   ],
   "assessment": [
    "考前检查",
    "无新错题，状态稳定"
   ],
   "completionCriteria": "不刷新题；作息与高考同步。",
   "nextDayDependency": "—"
  },
  {
   "day": 269,
   "date": "2027-06-08",
   "weekday": "周二",
   "week": 39,
   "phase": 7,
   "phaseName": "考前调频",
   "weekTheme": "—",
   "weekTarget": "—",
   "isReviewDay": false,
   "isStageTest": false,
   "isExam": true,
   "isPreExam": false,
   "isDiagnostic": false,
   "module": "—",
   "unitId": "EXAM",
   "unitName": "高考英语",
   "objective": "高考英语 15:00–17:00。保持平常心，按已固化的时间分配执行。",
   "estMinutes": 120,
   "blocks": [
    {
     "name": "考前准备",
     "minutes": 30,
     "tasks": [
      {
       "id": "d269-b0-t0",
       "text": "14:20 前到达考点，检查准考证/文具",
       "minutes": 15,
       "done": false
      },
      {
       "id": "d269-b0-t1",
       "text": "安静深呼吸，回顾时间分配方案",
       "minutes": 15,
       "done": false
      }
     ],
     "module": null,
     "kind": "exam"
    },
    {
     "name": "考试 15:00–17:00",
     "minutes": 120,
     "tasks": [
      {
       "id": "d269-b1-t0",
       "text": "听力 20 → 阅读 35 → 七选五 8 → 完形 15 → 语法填空 10 → 写作 32",
       "minutes": 120,
       "done": false
      }
     ],
     "module": null,
     "kind": "exam"
    }
   ],
   "reviewTasks": [],
   "assessment": [
    "高考",
    "正常发挥即达标"
   ],
   "completionCriteria": "完成考试。",
   "nextDayDependency": "—"
  }
 ]
};
