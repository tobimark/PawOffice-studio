# 架构与复现

## 从输入到画面

1. `src/page.mjs` 用 Rolldown 打包浏览器端，读取 `src/assets` 内的 24 个运行 GLB、照明表、样式与授权文本，嵌入一个 HTML。`build.mjs` 固定入口、路径排序与压缩参数，生成 `Workshop.html` 和 `catalog.json`。清单还覆盖 Blender 源文件、调色板、项目开发工具和锁文件。`tools/catalog-check.mjs` 按字节核对并重新打包对照。演练可以从本地文件启动。
2. `src/server.mjs` 默认只监听 `127.0.0.1` 上的随机端口。检查 Host，POST 要求相同的 Origin 和 JSON。网页不开放任意文件服务。`GET /events` 首条是 `restore`，以后是带版本号的完整显示状态。`POST /command` 携带当前序号、必要的轮次 ID 和请求 ID。过期操作返回 409。浏览器中断后只恢复状态，决定不能重新发送。
3. `src/workshop.js` 持有唯一的轮次控制器。只有它可以处理批准、问答、停止和最终判定。`src/claude.mjs` 创建独立样例并承接 CLI。`src/practice.js` 在内存运行明确标注的脚本。两者向同一控制器交付观察或请求。模型桩仅由测试入口注入。原生协议、退出条件和核验见 [运行时](AGENT_RUNTIME.md)。
4. `src/client.js` 将快照投给房间，管理用户意图、表单草稿和回到原机位。`src/terminal.js` 负责投影台、主桌和读片器。`src/displays.js` 复用右墙和机体架。`src/glass.js` 将 CSS3D 设备面绑定到三维空间。镜头停稳才允许触发。读片器是独立的原生 dialog。代码文本经转义。
5. `src/room.js` 在相同的场景中驱动表演。`src/signals.js` 保留最近的调用标识和状态，计算本次新增的动作，恢复快照时不重播。`src/directions.js` 选择皮普可以解释的事实与目的地，`src/guide.js` 决定时机，`src/pip.js` 驱动真实模型。`src/cast.js`、`staff.js`、`walkway.js`、`rounds.js` 分管角色姿势、工位、主角和空闲访问。`src/programme.js`、`harbour.js`、`freight.js`、`sound.js` 分管仪器、接收机、输送与声音。
6. `src/engine` 保留底层场景、着色、机器与交互射线。`#lamp`、`#line` 是旧灯阵回归路径。`team.mjs` 的旧分工序列只适用于灯阵。真实信标工作不能依赖旧计时器推进。改动画先看 `room.js` 如何向引擎投射姿态，避免同时修改两套时钟。

## 数据流隔离

| 入口 | 权威状态 | 外部请求 | 数据生命周期 |
| --- | --- | --- | --- |
| `npm start` 根页 | 本地服务单实例，浏览器标签共享同一会话 | 确认发送后调用当前 Claude Code 线路 | 本机样例和 CLI 会话文件可保留，服务重启不恢复工作室 |
| 根页的“本地演练”线路 | 服务器中的内存工作室 | 同源通信，无模型调用 | 切线路、开新会话或关服务时结束 |
| `Workshop.html`、`npm run dev`、`/rehearsal` | 各自标签页内的内存实例 | 无模型调用，无真实命令接口依赖 | 刷新重置，安静偏好可保留 |
| `npm run lab` | 内存工作室与只读时间轴 | 仅初始本机页面，无事件流或命令端点 | 可随时重开，参数不写回游戏 |
| `npm run test:cli` | 本机 CLI 加模拟模型 | 只使用回环模拟响应 | 每次用新的测试目录，结果不冒充真实模型 |

`src/.local/`、`.cache/`、`src/evidence/`、依赖和原生会话目录不属于交付源码清单。`tools/traces/harbour.json` 仅保存本次合成信标任务的匿名显示变化，已去除连接信息、会话和副本标识。没有把原始 CLI 消息写进离线页。新增回放应按样例逐项审阅，切勿自动收集用户会话。

## 评审室

- 启动 `npm run lab`，在浏览器打开输出地址。可附 `/#shot=halo&mark=approval&fixed&pause&seed=75`。三组镜头会进入同一待确认状态。近景 32.6°、双人 36.8°、全台 42°。可以单独调机位、皮普泊位、台灯强度和飞行速度。反引号键收折面板。
- `npm run lab:recorded` 从实际 CLI 运行的确认页开始，按观测到的 84.586 秒时间轴重放至完成。设置 4 倍速或拖动时间轴。约 30 秒两席同时在岗，50 秒进入问答，63 秒可看待写差异，80 秒已收到试机。对照真实视频时注意影片含开场、阅读和验收，时间原点不同。
- `定格事件` 冻结消息，机器人和环境仍能活动。`暂停` 冻结场景时间，单步推进 1/60 秒。定步下每个绘制帧走固定时长，种子控制串门和动作次序。原点重载后用同一串输入对比。拖时间轴恢复的是事件快照，机位、余动、音频与着色噪声不保证逐像素相同。
- `tools/rehearsals.mjs` 用虚拟时钟和同一个内存控制器制作九条片段。`src/lab-bridge.js` 仅注入离线评审构建。`window.PawReview` 只在那里提供 `play`、`jump`、`camera`、`guide`、`perform`、`tune`、`step`、`inspect` 等调试操作。`tools/check-lab.mjs` 实际运行这些入口。正式模式不提供调试接口。
- `node tools/compare.mjs` 汇集已有运行截图做联系表。每一格都能打开原画。`tools/capture.mjs` 记录真实浏览器画面与 Web Audio 输出，按原时间戳补帧，保留实际等待。拍摄与帧率测量分别运行。

## 修改路线

调整设备行为时，先从真实事件或可复现的片段出发，检查 `signals.js` 里的任务归属和仪器归属，再改姿态和显示。新增工具前必须确定权限输入、用户可读的提议、允许范围、原生结果、独立核验办法和失败路径。新增工作台或停靠点时，更新 `src/views.js`、`src/pip.js`、导航与固定机位对照集。先补可复现测试，再改代码。最后按 [验收](ACCEPTANCE.md) 重建并核对。
