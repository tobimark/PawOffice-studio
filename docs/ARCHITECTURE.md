# 架构与复现

## 工程交付的入口

在线服务在 `workshop` 注入 `deliveryMount`。目录来自本机系统选择器或命令行预选，试用工程由 `delivery-demo.mjs` 生成。工程与信标共用 Claude Code 的受限原生协议、观察器、SSE、投影台授权队列及角色调度。信标继续按单文件检查，工程按文件树指纹检查。

`delivery-files.mjs` 管理文本筛选、暂存、原件冲突检查、备份和提交。`delivery-check.mjs` 在单独授权后复验副本，提取 Node TAP 用例数和失败名称。`delivery.mjs` 负责接续一次失败修复，将 CLI 结果和主机检查分列。教学分支只在自己新建的专注钟上工作，用两次确定的 Edit 验证并修改副本。`delivery-state.js` 汇集教学故障、预览入口和交付条件，界面和宿主使用同一份判断。

`web-preview.mjs` 仅在本机工程服务提供临时预览。投影台的 Preview 决定恢复原快照，批准时只在 POST 响应中给出凭据。工坊状态变化使凭据失效。`POST /preview` 接受查看尺寸、版本和有限输入，按需启动本机 Chrome。新浏览器的请求只匹配该版副本中的文件。工作室不托管工程网页。`preview-panel.js` 在左墙成对绘制位图，切换尺寸和版本时丢弃旧帧。只有批准页在原位置收到同版回执才转到左墙。

## 签名与进场

`intro-scene.js` 供独立片头和加载画面共用。`page.mjs` 把 `signature-worker.js` 的打包结果内嵌到工坊。`opening.js` 将画布、皮普模型、窗口大小和鼠标位置交给工作线程。主线程同时加载工坊并同步最新快照。跳过片头不会跳过真实加载。缺少 OffscreenCanvas 或工作线程启动失败时退回原有进度条。进场前结束片头线程并回收临时 URL。评审室保持独立时钟。

## 从输入到画面

1. `src/page.mjs` 用 Rolldown 打包浏览器端，异步压缩 `src/assets` 内的 24 个 GLB，按输入顺序和照明表、样式、授权文本一同嵌入 HTML。`bundlePages` 在服务启动时只打包一次，按需生成的演练始终使用同版资产和普通离线入口，不包含评审室或实测片段。`build.mjs` 固定入口、路径排序与压缩参数，生成 `Workshop.html` 和 `catalog.json`。清单还覆盖 Blender 源文件、调色板、项目开发工具和锁文件。`tools/catalog-check.mjs` 按字节核对并重新打包对照。演练可以从本地文件启动。
2. `src/server.mjs` 默认只监听 `127.0.0.1` 上的随机端口。检查 Host，POST 要求相同的 Origin 和 JSON。网页不开放任意文件服务。`GET /events` 首条是 `restore`，以后是带版本号的完整显示状态。`POST /command` 携带当前序号、必要的轮次 ID 和请求 ID。过期操作返回 409。浏览器中断后只恢复状态，决定不能重新发送。
3. `src/workshop.js` 持有唯一的轮次控制器。只有它可以处理批准、问答、停止和最终判定。`src/claude.mjs` 创建独立样例并承接 CLI。`src/practice.js` 在内存运行明确标注的脚本。两者向同一控制器交付观察或请求。模型桩仅由测试入口注入。原生协议、退出条件和核验见 [运行时](AGENT_RUNTIME.md)。
4. `src/client.js` 将快照投给房间，管理用户意图、表单草稿和回到原机位。`src/terminal.js` 负责投影台、主桌和接收机的资料频道。`src/displays.js` 复用右墙和机体架。`src/glass.js` 将 CSS3D 设备面绑定到三维空间。镜头停稳才允许触发。`src/receiver-view.js` 临时借用渲染相机对准左墙 CRT，资料频道挂到现有 CSS3D 管面内。轨道和表单各保留原状态。代码文本经转义。
5. `src/room.js` 在相同的场景中驱动表演。`src/signals.js` 保留最近的调用标识和状态，计算本次新增的动作，恢复快照时不重播。`src/directions.js` 选择皮普可以解释的事实与目的地，`src/guide.js` 决定时机，`src/pip.js` 驱动飞行。`src/post.js` 在皮普滑橇下安装带摆动的三维夹具，四张像素纸件只读取状态，点击解析为前往书桌或投影台。`src/speech.js` 负责所有场内对白。`src/cast.js`、`staff.js`、`walkway.js`、`rounds.js` 分管角色姿势、工位、主角和空闲访问。`src/programme.js`、`harbour.js`、`freight.js`、`sound.js` 分管仪器、接收机、输送与声音。
6. `src/switchboard.js` 用任务标识、轮次、岗位和子任务状态管理六条光路。恢复快照会保留运行中的低亮线路，已送回的消息不重播。主会话的读写活动仍然只触发仪器。
7. `src/climate.js` 保存八档参数和过渡权重。`src/barometer.js` 绑定窗框上的旋钮、拉手和自动开关。`src/engine/daylight.js` 同步远景、降水、雾、环境光、镜头和声场。
8. `src/atlas.mjs` 为独立图鉴内嵌同一批模型。检修台复用工作室的动作驱动，原片和表情使用克隆骨架隔离采样。图鉴只播放本地动作，既没有会话通道也没有任务接口。
9. `src/engine` 保留底层场景、着色、机器与交互射线。`#lamp`、`#line` 是旧灯阵回归路径。`team.mjs` 的旧分工序列只适用于灯阵。真实信标工作不能依赖旧计时器推进。改动画先看 `room.js` 如何向引擎投射姿态，避免同时修改两套时钟。

## 数据流隔离

| 入口 | 权威状态 | 外部请求 | 数据生命周期 |
| --- | --- | --- | --- |
| `npm start` 根页 | 本地服务单实例，浏览器标签共享同一会话 | 确认发送后调用当前 Claude Code 线路 | 本机样例和 CLI 会话文件可保留，服务重启不恢复工作室 |
| `/#project` 的「开始教学」 | 本机专注钟副本、固定修复和真实检查 | 不调用模型，预览另行授权 | 专注钟与备份保留，退出后关闭教学 |
| 根页的“本地演练”线路 | 服务器中的内存工作室 | 同源通信，无模型调用 | 切线路、开新会话或关服务时结束 |
| `Workshop.html`、`npm run dev`、`/rehearsal` | 各自标签页内的内存实例 | 无模型调用，无真实命令接口依赖 | 刷新重置，安静偏好可保留 |
| `npm run lab` | 内存工作室与只读时间轴 | 仅初始本机页面，无事件流或命令端点 | 可随时重开，参数不写回游戏 |
| `npm run test:cli` | 本机 CLI 加模拟模型 | 只使用回环模拟响应 | 每次用新的测试目录，结果不冒充真实模型 |

`src/.local/`、`.cache/`、`src/evidence/`、依赖和原生会话目录不属于交付源码清单。`tools/traces/harbour.json` 和 `tools/traces/audit.json` 仅保存两次合成信标任务的匿名显示变化，已去除连接信息、会话和副本标识。没有把原始 CLI 消息写进离线页。新增回放应按样例逐项审阅，切勿自动收集用户会话。

## 评审室

- 启动 `npm run lab`，在浏览器打开输出地址。可附 `/#shot=halo&mark=approval&fixed&pause&seed=75`。三组镜头会进入同一待确认状态。近景 32.6°、双人 36.8°、全台 42°。可以单独调机位、皮普泊位、台灯强度和飞行速度。反引号键收折面板。
- `npm run lab:recorded` 从实际 CLI 运行的确认页开始，按观测到的 84.586 秒时间轴重放至完成。设置 4 倍速或拖动时间轴。约 30 秒两席同时在岗，50 秒进入问答，63 秒可看待写差异，80 秒已收到试机。对照真实视频时注意影片含开场、阅读和验收，时间原点不同。
- 同一菜单的“实测回放 · 核对行号与节拍”是另一份 86.379 秒的实测。约 30 秒阿卷与梭蟹并行，54 秒问答，68 秒待写，拖到末尾点击“查看成果”。这里能直接复现答复中的错误行号、真实测试与皮普的独立核对。
- `定格事件` 冻结消息，机器人和环境仍能活动。`暂停` 冻结场景时间，单步推进 1/60 秒。定步下每个绘制帧走固定时长，种子控制串门和动作次序。原点重载后用同一串输入对比。拖时间轴恢复的是事件快照，机位、余动、音频与着色噪声不保证逐像素相同。
- `tools/rehearsals.mjs` 用虚拟时钟和同一个内存控制器制作九条片段。`src/lab-bridge.js` 仅注入离线评审构建。`window.PawReview` 只在那里提供 `play`、`jump`、`camera`、`guide`、`perform`、`tune`、`step`、`inspect` 等调试操作。`tools/check-lab.mjs` 实际运行这些入口。正式模式不提供调试接口。
- `node tools/compare.mjs` 汇集已有运行截图做联系表。每一格都能打开原画。`node tools/compare.mjs iris angles` 只比较等候眼灯和机位。`tools/capture.mjs` 记录真实浏览器画面与 Web Audio 输出，按原时间戳补帧，保留实际等待。拍摄与帧率测量分别运行。
- `npm run gallery` 用本地现存影片、截图和拍摄索引生成 `src/evidence/p2/index.html`。同时生成独立的 `Review-Workshop.html`，仅嵌入仓库中已核对的回放，不能从实拍目录导入未审阅的请求。Chrome 在断网环境核验章节跳转、图片解码、两个在岗工位、飞行、差异和查收。此命令不会执行实测任务或生成电影。
- 评审室可用 `#track=audit&at=65050&shot=room&fold` 从第 65.05 秒跟皮普回台，用 `#track=take&at=30000&hold&shot=halo&fold` 保留两个在岗工位。`at` 接受该片段存在的状态名或毫秒偏移。`hold` 只定格事件，保留动作与镜头控制。回放不向人要求答复、重试或继续。用浏览器返回键可以回到实录。

## 帧时间诊断

- 正式离线页用 `npm run measure`、`npm run measure:soak` 或 `npm run measure:native` 测实际前景 rAF 间隔，包括空白对照、进场、全景和逐轮操作。单独运行，关闭录制与其他测试。长帧辅助信息来自 [Long Animation Frames API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming)。最长的 rAF 间隔与浏览器报告的主线程长帧可能不同。
- 如果遇到没有脚本归因的长帧，单独运行 `node tools/measure-p1.mjs --soak --clocks`。`tools/frame-watch.mjs` 同时记录 rAF 时间戳和实际进入回调的间隔、主线程长任务、四个 20 毫秒定时器中达到 65 毫秒的间隔。用事件所属阶段和起止时间比较重叠。诊断本身会增加负担，不作为正式性能成绩。
- `node tools/profile-frames.mjs` 使用仅在评审室 `#profile` 开放的计时。每五帧以 [EXT_disjoint_timer_query_webgl2](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/) 异步采样 GPU，保留支持情况及失效计数。CPU 包含模拟、上传与绘制提交，两个时长可重叠。`#profile` 不是性能验收入口。
- `node tools/profile-start.mjs --p1-first` 提取本地 `studio-07` 标签下的发布页并对照首次操作。`node tools/profile-freight.mjs` 跟踪首批货物经过前后的 WebGL 编译。浏览器初始化时预备音频与首件货物的着色程序，声音在有效手势前不会接到输出。
- `npm run test:light` 用同一时刻和同一个 GL 上下文，依次绘制原始路径、仅开启天空和灯光优化、加上房间深度层。比较整个帧缓冲的 RGBA 和几何计数。深度层必须逐字节保持颜色与透明度，并单独核算绘制与三角形。检查全景、各工位、密集工作和原画像素，不含 CSS 设备与字幕。
- `node tools/profile-reader.mjs` 单独测接收机。两次冷启动各看三次项目文件。`arrivalMs` 包含 640 毫秒的镜头运动，`windows` 给出每次点击前 22 毫秒至其后 1050 毫秒内最长的帧间隔及位置。

## 修改路线

调整设备行为时，先从真实事件或可复现的片段出发，检查 `signals.js` 里的任务归属和仪器归属，再改姿态和显示。新增工具前必须确定权限输入、用户可读的提议、允许范围、原生结果、独立核验办法和失败路径。新增工作台或停靠点时，更新 `src/views.js`、`src/pip.js`、导航与固定机位对照集。先补可复现测试，再改代码。最后按 [验收](ACCEPTANCE.md) 重建并核对。
