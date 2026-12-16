# Claude Code 本机协议实验

在项目根目录执行 `node tools/cli-lab/probe.mjs`。需要本机安装 Claude Code，Windows 还需 Git for Windows。已用 CLI 2.1.319 验证。只在回环地址提供模拟的 Messages 响应，实际启动 CLI、走原生授权、读写隔离项目并运行只读的信标检查器。模型决策和用量数字均为模拟值，不能用作真实模型的能力或费用证明。

| 单独复现 | 检查内容 |
| --- | --- |
| `node tools/cli-lab/session.mjs --implicit --foreground --test-tool --resume` | 模拟模型省略派遣选项，宿主逐次批准时指定前台。验证并行子任务、用户追问、Edit、MCP 结果与磁盘哈希、恢复后仍有上一轮工具记录。 |
| `node tools/cli-lab/session.mjs --implicit --write --test-tool` | 省略派遣选项时 CLI 默认启动后台任务，首个成功结果可能早于子任务汇报。 |
| `node tools/cli-lab/session.mjs --retry --deny` | 首个本机响应返回 429。验证原生重试与拒绝写入后文件不变。 |
| `node tools/cli-lab/session.mjs --interrupt` | 写入授权挂起时主动中断，验证请求撤回与文件不变。 |

完整矩阵另有只拒绝 Bash 的独立进程。普通信标试验的工具清单不含命令行。每次运行在 `.cache/cli-lab/trial-*/` 建立独立配置、临时目录与工程，控制台显示脱敏 `report.json` 路径。报告保留事件名、权限项、工具验证结果和文件哈希。不要提交或对外提供 CLI 的原始配置或会话。

其他开发测试可导入 `signal.mjs` 的 `signalFixture({workers:['scout','reviewer'],ask:true,testTool:true})`，使用返回的 `bin`、`env` 和 `lab.cwd`。将 `env` 原样传给子进程，禁止混入宿主环境、登录凭据或真实服务地址。测试结束在 `finally` 调用 `close()`。正式服务和离线发行页均不应载入本目录。
