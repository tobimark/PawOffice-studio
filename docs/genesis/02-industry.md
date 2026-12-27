# 02　长期工作靠什么延续

[研究首页](README.md) · **PawOffice Genesis · 行业与技术研究 · 2026-12-22（UTC+8）**

本章资料均于当日查阅。产品事实取自官方说明，实验数据标明样本。未登录或安装竞品，未替用户开启任何后台服务。判断以 [Studio 现有能力](../AGENT_RUNTIME.md) 为起点，供方向评审。

**最值得验证的是离开再回来时，能不能迅速判断这份工作还靠不靠谱。** 许多产品已能记住名字、排班、调用工具、转交代码任务。给同一条定时提示词换上机器人造型，很难构成长期优势。PawOffice 有一项更好的起点。曾有模型改对了信标，却把行号和拍数讲错。工坊保留原话，让皮普用文件和试机结果独立核对，见[既有实测与复现](../ACCEPTANCE.md)。下一步可以把单次核对扩展到多期履约。

## 1　用同一句需求检查市场变化

假定委托是「每天查几个工具的正式版本，周五告诉我什么值得升级」。比较时分别追问谁记得标准、在哪里运行、哪部分需要我在场、回来后如何核查。表内右栏是对 PawOffice 的推论。

| 参照 | 公开材料能确认什么 | 对本案的影响 |
| --- | --- | --- |
| [OpenAI dots 发布与更新](https://openai.com/index/introducing-dots/) · [使用帮助](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) | 12 月 14 日更新扩大可用范围。个人助手可跨对话推进多个目标，用云电脑、连接的应用和不同模型，接受纠正和暂停。主动研究的工具为只读。部分计划有用量限制。发布文中的专职身份属于预览描述 | 一位助手管多件事已经是强对照。需要证明多一位员工让人更容易理解边界或交接。不能依靠「下班也工作」这一句，云端与用户电脑的可用性不同 |
| [Orca Bots](https://orca.dev/docs/bots) · [权限说明](https://orca.dev/docs/bots/security) | 机器人有职责、记忆、模板、群聊与自动化，代码可交给独立工作树中的执行者。官方分别列出强制约束与给模型的行为规则，默认聊天权限可能很宽 | 把「我告诉它不能改」和「它拿不到写入能力」讲清楚。未经另行许可的研究员连写工程的工具都不应获得。与主竞品的差距以同任务复查 |
| [Claude Code 桌面任务](https://code.claude.com/docs/en/desktop-scheduled-tasks) · [云端任务](https://code.claude.com/docs/en/routines) | 桌面、本地会话循环和云任务的生存期不同。电脑唤醒或应用启动时，桌面端对近七天错过的时点只补最近一次。云任务可在电脑关闭时运行，也能由 GitHub 或 API 触发 | 不能把「补了一次查询」画成「连续七天均有记录」。遇到只能读到最新版本的来源，缺失的历史仍应保留空位 |
| [ChatGPT 与 Codex 定时任务](https://learn.chatgpt.com/docs/automations?surface=app) | 本地项目任务需要开机并运行桌面应用，可在项目目录或 Git 工作树执行。网页端不在多次运行间保留那个本地工作区。部分套餐可在网页或移动端使用应用事件。CLI 不提供同一管理界面 | 同一个品牌下也要核实具体端、计划与执行地点。接入 CLI 不自动获得桌面调度能力。每个计划只指定一个调度方，避免重复跑 |
| [OpenClaw 多智能体路由](https://docs.openclaw.ai/concepts/multi-agent) | 支持按智能体设置工作空间、沙箱和工具限制。技能的运行仍依赖获准的工具和环境 | 可以复用「不同职责拿不同能力」的思路。文件夹、名字、房间以及同一组织内的同事关系，都不足以授予数据访问权 |

这些是能力对照，未衡量市场占有率、任务成功率或用户付费意愿。产品迭代很快。原型选型前须按目标平台、实际账号和指定版本复查，特别是关窗后任务的宿主、自动补跑及默认权限。

用[手工整理的 Three.js 样报](sample-release.md)看差异。任何助手都可能读到 r188 的公告。夜频如果只获准读公开资料，就不能擅自打开用户项目判断灯光影响。若用户选择补入一份有版本号的项目摘要，周报就可以标出与项目有关的改动。研发部另获授权并比较画面后，才能下结论。前后两份证据各有使用范围，下一期能再查到哪一份，取决于当时仍然有效的授权。

## 2　两个影响取舍的反例

**记得更多可能让结果变差。** [Anthropic 的记忆实验，图 10](https://www.anthropic.com/research/components-of-agent-memory)用约 35 万份内部文件构造 25 个问题，按评分条目计算，单用整理后的 Wiki 最高 48%，只给搜索工具 53%，两者合用最高 61%。整理最多用了 128 轮。这个结果只适用于该数据集和设置，不能套成 PawOffice 的准确率、净收益或付费整理理由。夜频可以先记「用户上次排除了预览版」和已核对版本，保留原始出处与日期。遇到修订，先回查原件。未经同意的自动记忆整理另有费用与隐私成本。

**协作也会放大等待和开销。** [Claude Code Agent Teams](https://code.claude.com/docs/en/agent-teams)把独立上下文、同伴通信和协调交给一组会话，官方仍标注实验性，指出令牌开销与恢复、关停限制。若三个源可独立读取，本地并行请求已能缩短等待。只有互相独立、值得单独判断的问题才考虑派遣，按遗漏率、分歧发现、延迟和总成本比较。两个助手共用同一条错误公告，意见一致也只能算一个来源。

## 3　哪些技术值得进入下一轮

“先验证”指方向确认后列入原型的最小检验。“有条件”指出现指定需要再增加复杂度。“暂缓”保留比较依据。以下是采用建议，没有指定供应商，也没有把现有 Studio 说成已接入这些服务。

### 每周都能交代进度

| 概念与依据 | 判断 | 对夜频意味着什么 |
| --- | --- | --- |
| [Harness Engineering，执行环境与反馈](https://openai.com/index/harness-engineering/) | 先验证 | 先定义输入、截止时间和检查方法。解析器能报出不认识的格式，验收器能逐条对照版本、日期、出处。模型解释错误仍可拿到核对结果 |
| [Long-running Agents，长任务](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | 先验证 | 周报生成中断时，保留已经取得的来源、待核条目和失败原因。按阶段继续，避免从第一页重新查询和付费 |
| [Persistent Agents，持续身份](https://orca.dev/docs/bots) | 先验证 | 周报完成后释放进程。下周仍由夜频按生效中的职责版本接手。允许改派，交接时核对哪些材料允许转交 |
| [Background Agents，后台执行](https://code.claude.com/docs/en/desktop-scheduled-tasks) | 有条件 | 先说明宿主在哪、多久前在线、何时会停。只有获得后台授权并验证宿主仍工作，才可显示关窗后能继续。关机时本机不运行 |
| [Event-driven Agents，事件触发](https://docs.openclaw.ai/automation/cron-jobs) | 先验证调度，稍后接外部事件 | 周五交付与每日查新分开。定时与手动查询落在同一时段时先核对已有结果。接入事件还要识别来源、重复投递与过期通知 |
| [Durable Execution，可恢复执行](https://docs.langchain.com/oss/javascript/langgraph/durable-execution) · [中断语义](https://docs.langchain.com/oss/javascript/langgraph/interrupts) | 先验证语义，有条件引进框架 | LangGraph 恢复时节点可从开头重跑。落档后崩溃要先查回执。外部副作用结果不明时停在“待核实”，切勿仅凭检查点自动再发 |

### 知道用哪些材料，能做哪些事

| 概念与依据 | 判断 | 取舍 |
| --- | --- | --- |
| [Context Engineering，上下文选择](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | 先验证 | 每次只给本期范围、已确认的偏好、上期基线和有权限的原件片段。遇到不在范围内的链接，保留出处供人查看，禁止自行扩读 |
| [Agent Memory，长期记忆](https://www.anthropic.com/research/components-of-agent-memory) | 先验证 | 分开保存用户纠正、可复验事实和未证实推断。记忆可删、可改、可看来源。删除后检查检索索引、摘要和下一轮输入。所有记忆均无权扩展授权 |
| [Agent Skills，可复用方法](https://agentskills.io/specification) | 先验证受审的一项 | 把「识别稳定版、忽略预览、引用原公告」作为可版本化的工作方法。技能可以带脚本，首批限定仓内受审内容，更新前重跑相同样本 |
| [MCP，工具接入](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) | 复用固定工具经验 | 工具可被发现和请求，执行仍须通过宿主的参数、来源、用途与权限校验。协议规范建议保留人的拒绝能力。公开源读取可先走窄接口 |
| [Computer Use，操作桌面](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool) | 暂缓 | 网页或图像中的指令可能误导模型。优先用可回验的结构化来源。若关键工作只能通过界面完成，再在隔离环境验证登录隔离、越界阻断与对外提交前确认 |
| [AI Native Operating System，操作系统层](https://blogs.windows.com/windowsexperience/2026/10/07/building-windows-for-hybrid-intelligence/) | 暂缓做通用入口 | 微软已把运行期文件和网络约束放到 Windows 11 的 MXC。PawOffice 可比较平台隔离方案，先查具体系统版本、权限与离线行为。数字员工跨期交接能独立于系统级代理成立 |

### 哪些决定值得交给模型和人

| 概念与依据 | 判断 | 取舍 |
| --- | --- | --- |
| [Autonomous Planning，自主规划](https://www.anthropic.com/research/building-effective-agents) | 有条件 | 抓取、去重、归档可用确定步骤。需要判断版本对项目的影响时，模型可建议补看迁移说明，新增来源、提高频率或扩大预算要另行确定 |
| [Multi-Agent Orchestration，多智能体编排](https://www.anthropic.com/research/building-effective-agents) | 有条件 | 先由一位负责人交付。只有出现可独立并行的分析且价值能衡量时，才拆成有时限的子任务。汇总须保留冲突，禁止投票抹掉异议 |
| [Agent Teams，同伴协作](https://code.claude.com/docs/en/agent-teams) | 暂缓 | 不为填满工位启动团队。独立核查员优先读原件。读同一模型的结论再复述，无法验证结论 |
| [Agent-to-Agent Communication，跨智能体通信](https://a2a-protocol.org/latest/topics/key-concepts/) | 有条件 | 借鉴任务、消息、成果分离。夜频把已选版本与证据交给研发部，不转交整段聊天或密钥。待有独立服务互通需求再评估 A2A 协议 |
| [Human-in-the-loop，人在回路](https://docs.langchain.com/oss/javascript/langgraph/interrupts) | 先验证 | 初次启用确认范围，变更与超范围请求重新确认。用户仅翻看材料或手册时不能误批。旧请求在撤回或改派后失效 |
| [Agent Observability，运行观测](https://openai.github.io/openai-agents-python/tracing/) | 先验证 | 部分 SDK 默认跟踪运行。需核查记录与导出设置。工坊只显示必要的执行者、可见事件、起止时间、调用结果、成本口径与证据去向，留在本机，不存思维链 |
| [Agent Evaluation，效果评估](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) | 先验证 | 版本有无、测试状态、重复交付用独立断言。值得升级与否由具体使用者评判。分别记录事实错误、漏项、用户纠正与任务成本，避免只看文字满意度 |

## 4　从人机交互研究反推验收

以下论文来自与本案相邻的网页和电脑操作场景，按公开摘要解读。它们帮助决定测量哪些指标，未证明三维办公空间更有效。

- [Overseeing Agents Without Constant Oversight](https://arxiv.org/abs/2602.16844) 的三个用户研究中，新界面缩短找错时间，参与者信心更高，最终准确度未见有意义提升。**同时问“你有多确定”，再单独核对是否答对。** 如果灯光令人在材料缺失时更笃定，应修改信号。
- [Comparing Human Oversight Strategies](https://arxiv.org/abs/2604.04918) 比较 48 人共 192 次网页操作。监督方式影响问题操作的暴露情况，对纠错能力的影响有限。**审批之前就限制可做的动作。** 用户及时盯着投影台无法替代权限控制。
- [Delegating or Doing?](https://arxiv.org/abs/2608.19551) 的 73 人内容管理实验显示，减少点击与滚动没有带来显著耗时差异。**分开记时间、导航次数和主观负担。** 让用户保留设备直达和委托两条路径。

## 5　值得被推翻的三个假设

以下为下一阶段的研究设计，尚无实测结论。

| 假设 | 最小对照 | 什么结果会改变方向 |
| --- | --- | --- |
| 一位专责员工能减少重复说明 | 给米卡和夜频相同档案、相同纠正记录，隔期问「还需要我说明什么」。记录重复输入、找错负责人、跨职责误读 | 若米卡独办同样准确、负担更小，保留职责档案，把新增岗位留给需要独立权限或协作的情况 |
| 把缺口留在工作空间能改善判断 | 同一批次里安排源不可用、尚未查和确实无更新，比较直接读文档与去工位核对。记录分类准确度、耗时和误判信心 | 若空间只提升信心或延长查证路径，入口保留在首页回执，房间只用于深入回顾 |
| 结构化检查加少量记忆优于每次重跑全文归纳 | 固定两期公告、一次更正、一个同名预览版和一处缺失。比较规则基线、加记忆、再加模型解释，计算漏报、误报、无依据建议、额外成本 | 若启用模型没有改善使用者判断，默认保留确定性比对。无模型时须明示结果由规则生成。模型组待单独获准后再测 |

进入原型前，优先查明目标使用者上一次因漏看更新而付出的实际代价。若核心痛点是版本升级后缺乏回归检查，第一份长期职责应靠近研发验证。若只是希望少读新闻，一份能快速核对来源的摘要也可能足够。
