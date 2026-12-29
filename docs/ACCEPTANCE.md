# 工作室验收

## 2026-12-29 · 首页和进阶指南

Chrome 159 离线运行「并行查阅」并拍摄晴昼、星夜，另从角色图鉴拍摄八位伙伴。将 Git 中的 `Workshop.html` 单独放入空目录，断网打开，确认六席接单和投影台分工。按 V 去窗边后，在窗口中央滚动不切换天气，移到铜拨轮上滚动可从港雨转到海雾。

教学实跑复现两条失败用例，装入预设后四条均通过。[双钟节选](readme/focus.webp)取自同步预览，暂停画面保留两秒，另有[最后一秒静帧](readme/last-second.webp)。[写入单](readme/req-01.webp)拍摄于确认前。收起后按 3 重开，拒绝后检查原件未变，再申请并批准写回，在独立网页验证倒数。

按 Git 跟踪文件的大小写检查首页及[进阶指南](GUIDE.md)的相对链接和页内锚点。使用 cmark-gfm 和 Chrome 检查宽窄屏、明暗模式和减少动态效果。仓库回归 `npm run verify` 通过，157 项单元测试通过。以上操作未调用付费模型。

## 2026-12-29 · REQ-01 写入审批

Chrome 159，1920 × 1080。本机专注钟教学使用预设修复和真实 Node 检查。写入前原件仍含 `<= 2`，确认后变为 `<= 0`，交付页实跑归零。核对[实机工单](../src/evidence/req01-side/live/approved.png)和[分段帧间隔](../src/evidence/req01-side/live/measure.json)，两份本机证据不进入 Git。

从点击交付到可操作共 101 帧，中位数 16.7 ms，P95 16.8 ms，最长 116.7 ms。工单展示期间采样 109 帧，中位数 16.7 ms，P95 和最长均为 16.8 ms。展示段不含打开过程和截图。单元测试覆盖路径与源码转义、仅静态检查、过期检查结果和纯插入差异。

另用本机模型桩走非教学交付。进入完整差异后返回，收起工单，按 3 重新打开，选「暂不写入」，确认原件仍含 `<= 2`。再次申请交付，查看试机记录并确认写入，原件更新为 `<= 0`。

## 2026-12-28 · 第一份委托，修好潮汐专注钟

[一分钟短片](../src/evidence/first-shift/PawOffice-First-Shift-Short.mp4) · [完整实录](../src/evidence/first-shift/PawOffice-First-Shift.mp4) · [交付后的专注钟](../src/evidence/first-shift/focus/index.html) · [启动工作室](../Start-Workshop.cmd)

**复现**　双击启动器，等米卡挥手后在笔记本点「开始教学」。按 H 可问皮普下一步。每次会创建新的教学工程，使用明示的预设修复。文件、试机、浏览器、备份和写回均在本机实际运行。未向付费模型发起请求。实录、截图、临时工程和导出的网页只保留在验收机器上。

| 看哪里 | 本机核对结果 |
| --- | --- |
| [片头](../src/evidence/first-shift/signature.png)和[进场](../src/evidence/first-shift/welcome.png) | 皮普翻身、写字、点爪印，米卡挥手后带路。复访、跳过、长按、减少动态效果、缺少画布支持和另一个标签已接单均有覆盖。手动看别处或打开手册时不抢镜头。 |
| [首次试机](../src/evidence/first-shift/red.png) | Node 实跑 4 条用例，2 条通过。失败项为「最后两秒逐秒递减」「暂停后可以继续」。启动测试失败或报告过期时不进入教学修复。 |
| [核对改动](../src/evidence/first-shift/diff.png)和[复测](../src/evidence/first-shift/tests.png) | 仅修改副本的 `clock.js` 和 `app.js`。展开差异就能看到修改前后两行。复测 4/4 通过，写回批准前原件仍有旧逻辑。 |
| [按下暂停](../src/evidence/first-shift/paused.png)和[最后一秒](../src/evidence/first-shift/final-second.png) | 临时 Chrome 并排运行两版，点击同一位置。左边显示「开始」，右边显示「继续」。继续倒数时，左边已经归零，右边仍显示 00:01。另测切换[宽屏](../src/evidence/first-shift/wide.png)。 |
| [确认交付](../src/evidence/first-shift/apply.png)和[回执](../src/evidence/first-shift/delivered.png) | 写回后核对原件及备份。另将交付版四个网页文件逐一与副本比对，断网打开 `index.html`，连续两次按空格也可在第一秒结束前暂停。继续后经过 [00:01](../src/evidence/first-shift/clock.png) 再到 00:00。 |

**独立试玩和交叉审查**　另一轮 1366 × 768 脚本试玩从进入工坊到写回约 64 秒，约 72 秒退出，未调用 CLI。试玩发现「3/4 项检查通过」容易被误解为只有一个故障。现在单列工坊检查与 Node 用例数。交叉审查后补测了预览首帧宽度、切换画面后的焦点、临时浏览器启动失败，以及试机进程异常时的修复限制。

**回归发现**　离线演练第二次点皮普的改动签曾超时。旧夹具在转向多绕两圈时将纸面转到了背后。[回归测试](../src/pip-test.mjs)加载原始模型，给飞行方向加减整圈，用全景相机向改动签和交付信各做 360 次射线点选。修复后 720 次都命中正面，Chrome 也能从[改动签](../src/evidence/p2/pip-walk/22-second.png)去投影台、从[交付信](../src/evidence/p2/pip-walk/24-result.png)回桌。点纸件未触发批准。

**实测**　Windows、Chrome 159、1920 × 1080，录屏、截图和测帧分开运行。下表为前台 `requestAnimationFrame` 间隔，单位为毫秒，保留长帧。签名用工作线程计时，其他行用主线程计时。并排试跑这一行统计工坊的帧间隔，网页预览画面以较低频率更新。

| 区间 | 样本 | 中位数 | P95 | 最长 |
| --- | ---: | ---: | ---: | ---: |
| [启动至笔记本](../src/evidence/first-shift/measure.json)，含加载、片头与进场 | 724 | 17.8 | 18.6 | 1640.6 |
| [签名落笔](../src/evidence/first-shift/opening.json)，排除徽章等待 | 321 | 17.7 | 18.2 | 18.6 |
| 到桌后至交付、退出 | 2069 | 17.8 | 18.2 | 107.1 |
| 其中并排试跑 | 433 | 17.8 | 18.2 | 18.8 |

这次未录屏测量从打开页面到笔记本约 20.2 秒，到交付回执约 56.9 秒。桌边之后有 4 次间隔超过 50 毫秒，最长一次在启动预览时。冷启动仍会等房间编译，Esc 跳过签名，加载还需要完成。同一轮 Chrome 的另一个标签跳过后约 4.6 秒到桌。带截图的[首单实测](../src/evidence/first-shift/play.json)用时约 65.4 秒，[960 × 600 小窗](../src/evidence/first-shift/compact.json)跳过片头后约 54.5 秒交付。所有用时均来自自动操作，不能推断新玩家需要多久。

**影片**　`npm run film:first` 在 Chrome 重走教学，保留等待、镜头移动和场内声音。录制时在实际鼠标位置画出指针和点击圈，抵达工坊后才解锁音频。短片从该次录制剪出，加入字幕并放大代码和双钟细节。第 41 秒看暂停，第 46 秒看 00:00 和 00:01。两份 1080p H.264 / AAC 文件均已完整解码并试听。完整实录 104.93 秒、3148 帧，短片 60 秒、1800 帧。

**复跑记录**

- `npm run build`、`npm run verify` 通过，156 项单元测试无失败、无跳过。清单核对 24 份运行模型、259 份源文件和三个独立页面。另跑 `npm run test:pip` 验证交接。
- `npm run test:opening` 覆盖 11 个进场情形。另跑 `node tools/check-intro.mjs` 核对独立片头和重播，`npm run test:atlas` 覆盖 225 种选择。`npm run test:audio`、`npm run test:weather` 通过。
- `npm run test:first`、`node tools/first-shift.mjs --compact`、`npm run measure:first` 完成首单。预选目录另用临时文件验证，进入教学后内容未变。
- `npm run test:delivery` 使用模拟编辑与真实文件。`npm run test:preview` 覆盖普通工程、嵌套网页、模块与样式、滚动、按键、切换尺寸、撤销和未发送草稿。`npm run test:tabs` 覆盖跨页决定。`npm run test:cli` 使用本机 CLI 和回环模型桩。

**适用范围**　普通工程的预览面向可信的免安装小网页，只从快照读取 HTML、脚本和样式。不同版本分用离线上下文，预览不替代试机。关闭预览、工坊状态更新或超时会使凭据失效。没有验证依赖外部 API 的应用或真实模型自行修复的成功率。详见[运行时](AGENT_RUNTIME.md)。

## 2026-12-25 · 15–24 号角色实验（已弃用）

以下为历史验收。全部角色及动作已移至[归档](../archive/studies-15-24/README.md)，当前图鉴仅保留前 14 位。

[进入实验](../src/evidence/studies/Archived-Atlas.html#Brine) · [十人合照](../src/evidence/studies/Studies.png) · [九秒同步实拍](../src/evidence/studies/Studies.mp4) · [1080p](../src/evidence/studies/bench.png) · [1366 × 768](../src/evidence/studies/laptop.png) · [960 × 600](../src/evidence/studies/compact.png)。同屏视频逐帧采自断网 Chrome 的检修台，每人 000 至 269 帧，30 fps，2640 × 908，无声，已完整解码。本机实拍不随源码分发。

| 编号与角色 | 独立动作 | 连播复看 |
| --- | --- | --- |
| [15 盐叔](../src/evidence/studies/Archived-Atlas.html#Brine) | 换气、扫灯、提锚、排气 | [145 帧](../src/evidence/studies/Brine.png)看沉肩后铁锚摆动 |
| [16 柚子](../src/evidence/studies/Archived-Atlas.html#Poppy) | 上弦、起跳、递信、挥爪 | [039 帧](../src/evidence/studies/Poppy.png)看起跳和发条 |
| [17 小芯](../src/evidence/studies/Archived-Atlas.html#Wick) | 守夜、提灯、引蛾、甩尾 | [115 帧](../src/evidence/studies/Wick.png)看灯蛾飞到眼前 |
| [18 锦灯](../src/evidence/studies/Archived-Atlas.html#Koi) | 悬游、探食、摆尾、翻身 | [071 帧侧面](../src/evidence/studies/Koi-side.png)看分节扇尾 |
| [19 云帆](../src/evidence/studies/Archived-Atlas.html#Manta) | 滑翔、压弯、合翼、俯冲 | [000 帧](../src/evidence/studies/Manta.png)看星图与翼尖 |
| [20 岩卷](../src/evidence/studies/Archived-Atlas.html#Nautilus) | 守望、探头、夹两下、缩壳 | [125 帧](../src/evidence/studies/Nautilus.png)看大小钳与眼梗 |
| [21 链斗](../src/evidence/studies/Archived-Atlas.html#Sprocket) | 待机、倒车进位、举高放稳、等花开 | [150 帧侧面](../src/evidence/studies/Sprocket-side.png)看叉臂和花箱 |
| [22 霓光](../src/evidence/studies/Archived-Atlas.html#Iris) | 待机、找角度、对焦快门、冲印 | [196 帧](../src/evidence/studies/Iris.png)看吐出的灯塔相片 |
| [23 苔豆](../src/evidence/studies/Archived-Atlas.html#Bud) | 待机、挥手、浇水、结果 | [139 帧](../src/evidence/studies/Bud.png)看水滴从壶嘴落进花盆 |
| [24 星晷](../src/evidence/studies/Archived-Atlas.html#Orrery) | 守时、听风、展翅、观星 | [139 帧](../src/evidence/studies/Orrery.png)看六对飞羽和星盘 |

- [动作测试](../src/studies.test.mjs)逐帧加载真实 GLB 的姿态，共 50 段、7,070 帧，含首尾。检查地板间距、有限数值、首尾相接、倒拖一致和脚架套杆。修复霓光升高时杆件脱离、岩卷钳口擦眼、苔豆壶嘴碰叶尖。未对全部网格逐三角形做碰撞检测。
- `node tools/check-studies.mjs` 验证分册切换、标记互斥、重载、取消、鼠标选后空格暂停、键盘标记、轮播回绕与切换动作停播。逐人拖回同一帧，画面逐字节相同。断网无外部请求和控制台错误。另录制并听过 [15 至 24 号试听](../src/evidence/studies/auditions.webm)，取自工坊已有的设备和天气音。
- [1080p 帧间隔](../src/evidence/studies/checks.json)在 1920 × 1080 视口、原画模式下，逐人预热后各测 4.6 秒，截图和试听另测。2,604 个前台间隔，各角色中位数 17.6–17.8 ms，P95 为 18.1–18.3 ms，最长 18.9 ms。小芯的灯蛾改为从灯沿起飞后，该段最长间隔从 70.8 ms 降到 18.5 ms。
- 在 1366 × 768 下从名册进入实验，按原速[连续轮播一圈](../src/evidence/studies/tour.json)，15 至 24 号逐一播放后回到 15 号。`npm run test:atlas` 验证 24 个对象的 275 种选择组合，`npm run test:audio` 和 `npm run verify` 通过，161 项单元测试无跳过。工作室仍打包原来的 24 个运行模型，`Workshop.html` 与加角色前的 SHA-256 一致。

## 独立片头 · 皮普的签名

运行 `npm run build` 后执行 `node tools/check-intro.mjs`。测试解压离线页内嵌的模型，与工作室 Pip.glb 对照 SHA-256。断网 Chrome 159 检查自动播放、两侧视线、点击与空格重播、减少动态效果和 390 × 844 竖屏。首次检查发现悬停时按钮跟着皮普上下漂移，自动点击一直等不到稳定位置。将点击范围固定在悬停中心后复测通过。

交叉检查发现圆形点击区漏掉部分翼尖和笔尖。改为覆盖悬停范围的椭圆，复测点击笔尖重播通过。允许 Chrome 访问本机测试服务后，`npm run verify` 通过 161 项单测、浏览器、会话、工位与清单检查。

像素版在 974 × 734 复查字标和模型。首轮出现纸面边缘横线和提前露出的首列字，扩大接影平面，延后首列显示并补开场空白区域比较。390 × 844 下 STUDIO 的细笔画会丢失，按窗口调整最小字格后复看完整。

1920 × 1080 的一次重播采集 387 个帧间隔，中位 16.7 ms，P95 16.8 ms，最长 16.8 ms。测量期间关闭录制与截图。另按 60 帧每秒逐帧采样导出 8 秒静音预览，完整解码 480 帧。查看[徽章](../src/evidence/intro/badges.png)、[落定](../src/evidence/intro/final.png)、[974 × 734](../src/evidence/intro/window.png)、[竖屏](../src/evidence/intro/portrait.png)、[视频](../src/evidence/intro/PawOffice-Intro.mp4)和[逐帧记录](../src/evidence/intro/report.json)。

## 工程交付 · 两份真实成果

最终构建 `npm run verify` 通过 149 项单测和原有浏览器、评审室、离线包与清单检查，离线页 SHA-256 为 `e842555f2e25ecb6e8a1688fbc7b8d27baae0e007818b8a9361844e5f8504e16`。调整长文件差异展示后复跑 `npm run test:delivery`，独立试机、拒绝错误成果、二次授权、交付和运行通过。[1080p 复测](../src/evidence/delivery/frames.json)记录 1974 个帧间隔，中位 17.7 ms，P95 18.2 ms，最长 69.8 ms。

- [潮汐专注钟](../src/evidence/delivery/focus/index.html) 由本机 Claude Code 和已配置的 OpenCode Go 模型处理。只使用自建试验工程。原测试先出现两个失败。主会话派出 scout，修正 `clock.js` 与 `app.js`。人工检查两份差异后允许执行。四个 Node 用例全部通过，批准写回完成并留下备份。CLI 报告估算 0.185242 美元。离线 Chrome 再检查五秒试跑、暂停显示继续、最后一秒和本轮完成。[运行画面](../src/evidence/delivery/focus.png)。
- [工时报价计算器](../src/evidence/delivery/quote/index.html) 使用本机空目录。Chrome 从[桌边发单](../src/evidence/delivery/real-brief.png)，在[中央台确认](../src/evidence/delivery/real-send.png)。模型用 Write 新建 HTML、CSS、JS 三份文件。宿主只做静态检查，在[回执](../src/evidence/delivery/real-receipt.png)明确标出，再[核准写回](../src/evidence/delivery/real-apply.png)。成功轮 CLI 报告估算 0.245021 美元。第一次尝试在旧费用上限处中止，没有把该轮副本写回，没有取得其最终费用数据。另用断网 Chrome 核对默认报价 1200、2.5 × 99.6 得 249、负数和空值拒绝、390 像素横向溢出。[运行画面](../src/evidence/delivery/quote.png)。
- [工程入口](../src/evidence/delivery/load.png)、[独立试机](../src/evidence/delivery/preflight.png)、[差异](../src/evidence/delivery/diff.png)、[试机记录](../src/evidence/delivery/tests.png)与[写回结果](../src/evidence/delivery/delivered.png)来自 `npm run test:delivery`。此项故意用模拟编辑遗漏一个错误，读取真实失败日志后再补修。第二次复验单独授权。仅验证修复流程，不声称真实模型在该轮自主修复。含截图的 1920 × 1080 Chrome 走查采到 1907 帧间隔，中位 17.7 ms、P95 18.2 ms、最长 105.8 ms。
- 独立审查复现了取消后续发送时上一轮交付按钮丢失的问题，已补回归。另验收原件外部改动阻止写回、链接防护、写入失败回滚、旧授权失效及工程名转义。实际使用过命令行预选目录和自动创建的试用目录，未手动点选 Windows 原生选择器。真实账户费用以网关为准。本机试验文件不进入构建清单。

## 2026-12-22 · Genesis 研究所用的 Studio 基线

[当天审计与复现](genesis/01-audit.md)使用工作区现有离线页。1080p Chrome 159 实测两轮共 4,988 个帧间隔，加权 59.72 FPS，两次超过 50 ms。另跑皮普导览，首次模拟点击纸签等候超时，仍停在待批。两次复测走完，根因未定。单元测试本机复跑 124 项全部通过，清单核对通过。未发起真实模型任务，未改动工作室运行行为。这组结果仅用于单间基线。

## 2026-12-21 · 14 号旋翼机「小旋」

[打开图鉴](../Character-Atlas.html#Rotor) · [九秒连播](../src/evidence/rotor/Rotor.mp4) · [动作对照](../src/evidence/rotor/poses.png) · [默认机位](../src/evidence/rotor/view.png) · [小窗口](../src/evidence/rotor/compact.png)。影片从离线图鉴逐帧采集 000 至 269 帧，裁去界面，30 fps，无声，已完整解码。本机实拍不随源码分发。

- 看第 120 帧的[眯眼笑](../src/evidence/rotor/Rotor.png)，第 195 帧的[转腕](../src/evidence/rotor/bolt.png)和[侧面夹持](../src/evidence/rotor/side.png)，第 243 帧的[尾翼和桨尖](../src/evidence/rotor/turn.png)。在 960 × 600 窗口复看[面罩](../src/evidence/rotor/compact-detail.png)。用「试听」可听到[短促的桨声、夹爪和上行电子音](../src/evidence/rotor/preview.webm)，录音峰值约 0.0563。
- 在内存中逐项换回原姿态，可重现连播第 130 和 163 帧夹爪碰到靴子，第 177.5 和 218.25 帧夹爪穿入螺杆。[几何回归](../src/rotor.test.mjs)对六段动作含首尾共 786 帧检查夹爪顶点与靴子凸包，并在两段抛接中每四分之一帧检查螺杆和夹垫，核对松手后的轨迹。修正后通过，六段动作首尾的姿态和眼灯一致。
- `node tools/check-rotor.mjs` 在断网 Chrome 159 验证空格暂停、单步、倒拖、六段切换和试听。切到泡泡换款、切到米卡，再分别回到小旋，第 195 帧的截图均与原图逐字节一致。[检查结果](../src/evidence/rotor/checks.json)无页面错误和外部请求。
- [帧间隔](../src/evidence/rotor/frames.json)在 1920 × 1080 视口、1664 × 918 原画画布上取样，和截图、试听分开测。连续 601 个前台 rAF 间隔，中位数 16.7 ms，P95 和 P99 均为 16.8 ms，最长 16.9 ms。
- `npm run test:atlas` 覆盖 14 个对象的 [225 种选择组合](../src/evidence/sky/atlas/checks.json)，`npm run test:audio` 通过。在泡泡第 75 帧点三次机身键切换三款表情，再回到小旋第 120 帧切换[像素](../src/evidence/rotor/pixel.png)与原画。两个操作均保持各自帧号。
- `npm run verify` 通过，124 项单元测试全部通过，无跳过。本机回环、工作室演练、评审室、皮普引导和离线清单均已复验，未调用真实模型。

## 2026-12-21 · 13 号表情屏「泡泡」

[打开图鉴](../Character-Atlas.html#Pico) · [三款实拍](../src/evidence/pico/Pico.png) · [八秒同步对照](../src/evidence/pico/Pico.mp4) · [默认机位](../src/evidence/pico/view.png) · [小窗口](../src/evidence/pico/compact.png)。对照片从离线图鉴逐帧采集三款的 000 至 239 帧并排播放，30 fps，无声，已完整解码。本机实拍不随源码分发。

- 在「连播」暂停到 075 / 240，按机身橙色键。依次检查[果冻气泡](../src/evidence/pico/jelly.png)、[点阵追光](../src/evidence/pico/matrix.png)和[贴纸卷角](../src/evidence/pico/sticker.png)。在「近看」检查[腮红和高光](../src/evidence/pico/jelly-idle.png)、[单眼眨眼](../src/evidence/pico/matrix-wink.png)与[卷角背面](../src/evidence/pico/sticker-ponder.png)。修正后复看 041 和 116 帧，气泡从鳍后出入，保留眼中高光。缩小的果冻有独立眼形，卷角外沿无旧剪影。
- `node tools/check-pico.mjs` 在断网 Chrome 159 中比较实体按键、底部按钮与键盘换款画面。逐帧往返和倒拖返回同一图像，按住拖出再移回、旋转机身、点背面都未换款。鼠标换款后空格暂停，键盘聚焦换款键后 Enter 和空格均能切换。来回切换眠珠、米卡后复查画面。试听录得[短促的上行气泡音](../src/evidence/pico/preview.webm)，峰值约 0.0563，无页面错误和外部请求。见[检查结果](../src/evidence/pico/checks.json)。
- [帧间隔](../src/evidence/pico/frames.json)在 1920 × 1080 视口、1664 × 918 图鉴原画画布上单独测量，先测播放再截图和试听。每款 601 个前台 rAF 间隔，中位数均为 16.7 ms，P95 均为 16.8 ms。果冻、点阵、贴纸最长分别为 17.5、17.0、17.1 ms。
- `npm run verify` 通过，121 项单元测试无跳过，本机回环和清单核对通过。另跑 `npm run test:atlas`，覆盖 13 个对象共 [219 个选择组合](../src/evidence/sky/atlas/checks.json)，`npm run test:audio` 通过。本轮未调用真实模型。

## 2026-12-18 · 04 号坩埚机械臂

[图鉴直达](../Character-Atlas.html#Forge) · [第 38 帧修复前](../src/evidence/kiln/before/stretch-side.png) · [修复后](../src/evidence/kiln/after/stretch-side.png) · [整页](../src/evidence/kiln/after/stretch-screen.png) · [16.93 秒有声实拍](../src/evidence/kiln/Forge.mp4)。录像开头侧面半速，再按原速看伸展、检查夹具、招手和作业。实拍文件只在本机证据目录。

- 选择「侧面 → 伸展」，拖到 038 / 067。旧版杆尾在缸口之外，修复后保持同轴，杆端的横销随伸缩移动。图鉴八段均从归位、正面、侧面、背面取样。满载连续作业 600 帧，夹垫最小间距从 −26.2 mm 变为 12.7 mm。几何回归见 [kiln.test.mjs](../src/kiln.test.mjs)。
- 交叉审查中，旧版「工位作业」从第 54 帧倒回 38，左夹爪与首播相差约 0.27 m。修复后 `npm run test:atlas` 覆盖 [214 个选择组合](../src/evidence/sky/atlas/checks.json)，对伸展和作业两段逐字节比较第 38 帧画布截图，同时核对伸展第 6 帧切待机时的首帧。
- 用 Blender 网格相交检查抽查 996 个姿态，复查了肩侧撑杆、叉底和夹爪铆钉。销轴与轴套、钢杆与缸体保留装配嵌合。另测空闲及作业、四种负载和六种姿态组合共 23,040 帧，托盘抬升到位后，腕爪和活塞未进入输送安全区。
- [帧间隔原始数据](../src/evidence/kiln/frames.json)来自断网 Chrome 159，1920 × 1080 视口，录屏和试听分开进行。图鉴原画画布 1664 × 783，伸展与作业各 601 个间隔，最大 16.9 / 17.0 ms。[离线工作室 6 号机位](../src/evidence/kiln/station.png)默认两倍像素，600 个间隔，最大 33.3 ms。三组中位数均为 16.7 ms，P95 均为 16.8 ms。试听有气动短音和金属敲击的余响，录影片段完整解码 508 帧。

- `npm run verify` 通过，121 项单元测试无跳过，本机回环演练、浏览器回归及离线清单一致。另跑 `node src/check.mjs --line`，检查[货物过闸](../src/evidence/line-busy.png)和[停机复位](../src/evidence/line-clear.png)。均未发起真实模型调用。

## 2026-12-18 · 12 号休眠舱「眠珠」

[图鉴直达](../Character-Atlas.html#Pearl) · [全舱](../src/evidence/pearl/model.png) · [近看](../src/evidence/pearl/closeup.png) · [侧面](../src/evidence/pearl/side.png) · [背面](../src/evidence/pearl/rear.png) · [16 秒无声预览](../src/evidence/pearl/Pearl.mp4)。预览按图鉴帧号实拍，转至背面后切到头部近景。完整解码 480 帧，864 × 1080，30 fps。影片与截图只存于本机证据目录。

- 简化面部后，检查[头顶脉冲和闭眼线](../src/evidence/pearl/portrait-21.png)及[水光扫过肩部](../src/evidence/pearl/portrait-104.png)。发束加入 240 帧静止回归。全舱、近看和预览片已换成同一版图鉴。
- `node tools/check-pearl.mjs` 在断网 Chrome 159、1920 × 1080 视口、图鉴默认原画下先测播放，再截图和试听。[601 个帧间隔](../src/evidence/pearl/frames.json) 共 10.017 秒，中位数 16.7 ms，P95 为 16.8 ms，P99 为 17.0 ms，最大 17.5 ms。该值为图鉴前台 rAF 间隔，包含页面调度。画布为视口中部的 1664 × 918 区域。
- [验收记录](../src/evidence/pearl/checks.json) 中，暂停后从第 72 帧单步、回退，拖到后段再倒回，切换到米卡再返回并定位，均核对帧号或截图。试听输出峰值约 0.0563，无页面报错或 HTTP 请求。另听审了同一段合成试听，短促气泡声随玻璃余音消退。
- 初版按实例原始球体框取景，整舱离台。按实例变换测量边界后复看全舱，舱底落台。首轮立柱遮脸，调整后侧视能看到面部和胸背管线。静态人体和气泡范围由 `src/pearl.test.mjs` 覆盖完整 240 帧。`npm run verify` 通过，含 119 项单元测试、浏览器和本机回环演练及清单核对。图鉴 12 个对象共 [214 个选择组合](../src/evidence/sky/atlas/checks.json)，`npm run test:atlas` 和 `npm run test:audio` 通过。

## 2026-12-17 · 《雾港的第八拍》成片核查

[1080p 提交版](../src/evidence/film/PawOffice-Studio.mp4)和[720p 预览版](../src/evidence/film/PawOffice-Preview.mp4)均为 90 秒、30 fps、H.264、48 kHz AAC 立体声，附[封面](../src/evidence/film/PawOffice-Studio.jpg)和[独立配乐](../src/evidence/film/PawOffice-Score.m4a)。拍摄版本为 `caaacfc`。本机 Chrome 在 1920 × 1080 下录制六段，依据 CDP 样本数和素材时长算出的平均采样间隔为 17.40 至 19.53 毫秒。该值包括录制开销，不能代替渲染帧耗时的百分位数。

两份 MP4 各完整解码 2700 帧。首轮导出在二次推镜时写入了未合成字幕的画面。修复后，分别取 26 帧比对片头片尾、上下字幕和角色名条，并独立抽查八个镜头。按零起始帧号检查，灯塔于第 2230、2254、2278 帧点亮，持续 12、12、24 帧。提示音从对应帧开始。成片综合响度 −16.4 LUFS，真峰值 −4.3 dBTP。解码后左右声道与混音母带的相关系数均高于 0.999，未完成主观听审。

任务段在 22 秒标明本地演练，69 至 77.5 秒使用已有的 Claude Code 脱敏实测回放。没有为本片发起新模型请求。演练和回放之间有剪辑，不能用成片推断真实委托耗时。

## 2026-12-17 · 派工全景、天气、雾港电台和独立图鉴

本机可用 [离线双页包](../src/evidence/sky/PawOffice-Sky.zip) 和 [雾港电台试听包](../src/evidence/sky/Windpost-Sessions.zip)。解压后用桌面版 Chrome 打开。录像分别为 [工作室 81 秒](../src/evidence/sky/Studio-view.mp4) 和 [图鉴 33 秒](../src/evidence/sky/Atlas-view.mp4)，录的是实际网页输出，观看版将游戏声音整体提升 13 dB。拍摄使用内存演练，保留原始时间和间隔。工作室拍摄后收紧了分路关闭时的尾音，移除了混音台重复的返回键。

- 进 [工作室](../Workshop.html)，点窗或按 V，拨动旋钮。看 [海雾](../src/evidence/sky/mist.png)、[晴昼](../src/evidence/sky/sun.png)、[室内窗光](../src/evidence/sky/room-sun.png)、[落雪](../src/evidence/sky/snow.png)。八档都是合成的本地天气，不定位。
- 选“并行查阅”，允许演练。确认后自动拉回 [全景](../src/evidence/sky/crew.png)。在圆台核对 [差异](../src/evidence/sky/diff.png)，返回后再决定，去桌边收件并对照 [试机波形](../src/evidence/sky/tests.png)。实际任务看原生事件，多席和启动时刻均不保证。双页冲突授权中，晚到的同意得到 409，观察页保留机位。
- 右墙校准 → [调音](../src/evidence/sky/mixer-snow.png)。用 Chrome 的实际声音输出节点检查五首歌、单留音乐、切换静音、只留操作提示、刷新恢复。[各档峰值](../src/evidence/sky/mix-checks.json) 中，关闭三路后，无操作窗口为零。MP3 用游戏的音频图离线渲染，采用独立欣赏增益。[五首与角色点名](../src/evidence/sky/ost/checks.json) 总计约 7 分 43 秒，去掉点名后约 7 分 22 秒。解码后 [响度](../src/evidence/sky/levels.txt) 在 −18.3 到 −17.7 LUFS 之间。未做多人盲听或长时疲劳评估。
- [独立角色图鉴](../Character-Atlas.html) 的 [墨菲展开蓝图](../src/evidence/sky/atlas/Rover-plan.png) 和 [皮普飞向投影台](../src/evidence/sky/atlas/pip-fly-halo.png)。独立页可离线单独移动。检查 11 个对象和五套米卡机体的 [213 个可选组合](../src/evidence/sky/atlas/checks.json)，包含同动作不同机体、场内走位、脸部表情及模型动画原片。时间轴从零定位到中段，暂停单步和小窗口另查。原片、动作和表情不是 213 套独立骨骼动画。修复了蒙皮机体取景、独立审计时多个眼部表情叠加、阿卷携带脱离工位的幻灯片等问题。

本轮 `npm run verify` 通过。加入音乐、音色和保存偏好的单元用例后重跑，共 118 项通过。另跑 `test:tabs`、`test:atlas`、`test:audio` 和 `test:weather`。演练和图鉴没有 HTTP 请求。正式页及演练页都做了[入口验证](../src/evidence/sky/handoff/handoff.json)，拦截除站内 GET 之外的操作。真实模型只使用既有脱敏回放，本轮没有发起付费委托。

[1080p 测量](../src/evidence/sky/performance.json) 用 Chrome 158 前台单页，音频开启，无录屏或截图。4086 个帧间隔的 P50 是 16.7 ms，P95 和 P99 均为 16.8 ms。两次超过 50 ms，最长 116.7 ms。全景工作阶段 469 帧中最长 33.4 ms。[接收机复测](../src/evidence/sky/reader-profile.json) 独立两次冷启动，各打开三次。点击到可读为 643–680 ms，含 640 ms 镜头推近。两次首次最慢帧分别是 33.4 和 83.5 ms，仍有首次停顿。

## 2026-12-17 · 皮普送信与设备交接

双击 [Workshop.html](../Workshop.html) 可离线运行。真实工作室用 [Start-Workshop.cmd](../Start-Workshop.cmd) 启动。建议先在桌边选“米卡追问”，送上投影台开工。试着离开投影台，点皮普夹着的纸件回台，选修复，核对改动后再授权。完成时可点皮普送回的信封，也可直接从投影台回桌收件。点回执印章能看逐拍试机。切换模型从右墙机架进入，在原处确认换线。

本机可打开 [45 秒选段](../src/evidence/p2/PawOffice-Post.mp4)、[135 秒真实委托原片](../src/evidence/p2/claude-tour/PawOffice-claude.mp4) 和 [两段录像与可操作的历史回放](../src/evidence/p2/index.html)。选段为原速剪辑，保留游戏声音并增加 8 dB，带章节和可选字幕。实测拍摄后收短了开场对白，空闲时熄灭了投影灯池，收起历史失败回放里的调整入口。两份历史回放仍用经过筛选的原始脱敏轨迹。离线演练、控制器测试、模拟模型和真实调用分别留证。

### 本次真实委托

- 浏览器在隔离样例中使用本机配置的 `auto/deepseek-v4.1-flash[1m]`。选择桌边第三个示例。夜频查文档，阿卷查实现，两席均由原生子任务触发。共 11 次调用，含 6 次读取、2 次派遣、1 次提问、1 次修改、1 次试机。CLI 给出本轮估算 0.17538 美元，网关结算未知。[脱敏记录](../src/evidence/p2/claude-tour/run.json)
- 测试脚本在 [追问](../src/evidence/p2/claude-tour/08-answer.png) 中选择“修复并验证”，比对 [实际提议](../src/evidence/p2/claude-tour/11-edit.png) 后才允许这一次隔离写入。`signal.js` 第 3 行从 `tick % 7` 改为 `tick % cycle.length`。试机和验收文件的 SHA-256 均为 `6e99d902367249fed1c28bb3224a73af674d54d6d796ab94c8833758b7bfb8ab`。短短长、末尾两拍熄灭、第二轮对齐和连续 128 轮均通过。[收件](../src/evidence/p2/claude-tour/13-receipt.png) · [试机](../src/evidence/p2/claude-tour/15-tests.png) · [协作记录](../src/evidence/p2/claude-tour/16-record.png)
- 真实服务仍限定这两份样例文件和受限测试。没有接入任意仓库、任意终端或第二套模型服务。皮普只读状态，纸件和手册不具备授权能力。

### 复现及修订

| 操作 | 问题与回归 |
| --- | --- |
| 首次试玩 | 自动棕色大卡会盖住角色对白。拆成对白、屏幕与短指示。只在主动按 H 或点皮普时翻手册。独立盲玩发现机架入口叫法不清楚、停止键换位、手册挡机体名和圆台光斑硬边，逐项修改并复看 [机体](../src/evidence/p2/browser/fit-body-1366.png) 与 [分工](../src/evidence/p2/desk/06-roster.png) |
| 三台设备 | 800 × 600 桌边转 1024 × 768 机架时，屏幕曾因焦点滚动左移 122 像素。改为裁剪合成层并检查屏幕中心。覆盖实体键、线路、长文件、拒绝及第二轮写入、印章、新会话。[交接轨迹](../src/evidence/p2/desk/run.json) |
| 核准时按 H | 打开手册后 Enter 曾传给已聚焦的批准键。现在先聚焦合上手册，Tab 留在书内。发送和写入两处复测，过期或未稳定的请求仍不能提交。审批页点开读片器保留草稿，换请求编号则重建。[测试记录](../src/evidence/p2/browser/run.json) |
| 双页同时写字 | 同一工作室中仅主动递交页跟镜。保留另一页未寄出的文字，已答问题的旧选项失效。先拒绝再送达的旧授权返回 409，样例保留原始值。[双页记录](../src/evidence/p2/two-tabs/run.json) |
| 实际点击三维物件 | 离线页从故障走到重试，实点增删签和信封，确认落点与当前请求一致。核对安静偏好和无网络访问。[离线轨迹](../src/evidence/p2/pip-walk/run.json) |

### 验证环境

`npm run verify` 在最终构建通过，含 112 项自动测试、07 兼容性、浏览器、事件流、回放、手册与源码清单核验。无跳过。冷启动按独立上限等待，设备交互时限不变。`npm run test:cli` 用真实 CLI 配合本机模型桩检查写入、拒绝、继续、停止与超时。另跑 `npm run test:tabs`。着色对照的 27 组样本最大通道差 1，无超过 8 的像素。[着色记录](../src/evidence/p2/shading/results.json)

### 帧时间与首次打开

使用正式单文件、默认像素档 2，1920 × 1080，Chrome 158.0.8127.38，Intel Arc / ANGLE D3D11。单个前台页，无录屏、无截屏。另列冷启动，按全景和两轮委托各阶段统计帧间隔，保留极值。

| 运行 | 导航至空闲 | 交互时长 | 帧间隔数 | 加权 FPS | 超过 50 毫秒 | 最长间隔 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [正式测量](../src/evidence/p2/performance.json) | 20.65 秒 | 82.53 秒 | 4430 | 53.68 | 5 | 483.3 毫秒 |
| [独立计时复查](../src/evidence/p2/performance-clocks.json) | 20.01 秒 | 82.42 秒 | 4434 | 53.80 | 6 | 416.4 毫秒 |

正式测量各阶段 P95 最高 33.4 毫秒。两次最长间隔都在首次打开完整差异附近，第二轮同一阶段最长 33.6 毫秒。浏览器未把这两次停顿归到特定脚本。另做三次单轮短对照，去掉抵达与全景等待，其余输入保持一致。[原画面](../src/evidence/p2/control-performance.json) 首轮决定阶段最长 216.8 毫秒，[临时去掉读片器背景虚化](../src/evidence/p2/field-performance.json) 为 150.0 毫秒，[载入时提前绘制外壳](../src/evidence/p2/warm-performance.json) 为 150.1 毫秒。这三次启动时间也随环境缩短至 8 至 10 秒。两个试验都保留了明显停顿，各只有一个样本，未移入交付版。首次打开仍需优化。

### 离线影片与回放

在 Chrome 断网检查两部影片，按章节跳转并分别查看 15 张真实委托截图、13 张故障演练截图。三个可操作的入口分别停在两席工作、等待批准、交付。验证了回放时无法批准，手册可带路，可以查看完整差异与最终记录。整段 [皮普导览](../src/evidence/p2/pip/PawOffice-Pip.mp4) 为本地演练，含故障、修复和收件。

### 本机交付

Chrome 只读验收了[正式工作室](../src/evidence/p2/handoff/03-live.png)、[书桌](../src/evidence/p2/handoff/04-live-desk.png)与同一服务的演练页。拦截所有命令，未出现命令或外部请求。[演练页摘要](../src/evidence/p2/handoff/handoff.json)与正式构建的单文件一致。[离线包](../src/evidence/p2/PawOffice-Post-offline.zip)内含 Workshop.html 和 Review-Workshop.html，解压后分别进入演练与独立评审。已对比压缩包内的两份文件与原件，字节一致。

## 初版交付归档 · studio-p1

本机日期 2026-12-17。运行环境为 Windows、Node.js 22.22.2、npm 11.6.2、Chrome 158.0.8127.38、Intel Arc（ANGLE D3D11）及 Claude Code 2.1.319。验收使用浏览器中真实运行的 07 与 P1。屏幕里的角色、机器、粒子、灯光和声音都来自产品运行。照片与影片不随 Git 分发，本文的相对证据链接供本机查看。

## 先自己玩

- [皮普导览与三场真实任务](../src/evidence/p1/index.html) 可跳章节、点开原图。影片按浏览器时间戳制作，带游戏自身的 Web Audio 声轨。1920 × 1080，输出 30 fps。拍摄帧率不用于估算游戏性能。
- [从 07 到 P1](../src/evidence/p1/baseline.html)可并排查看和拖线对照。原始 07 的日常回归截图为 1440 × 810，因此另从 Git 提取原版离线页并校验散列，实拍[同为 1920 × 1080 的灯阵演练](../src/evidence/07/1080/run.json)。右侧为 P1 的真实 CLI 会话。七组画面的[来源与尺寸](../src/evidence/p1/baseline.json)已经核对。这里比较任务、交互和构图，角色动作的时刻可以不同。点[中央台对照](../src/evidence/p1/baseline-verdict.png)可直接预览。
- 打开 [Workshop.html](../Workshop.html)，先按 H → 找设备 → 找伙伴 → 坩埚，看看它和装配线。回电脑切到“试机失败”，在设备近景等下一次提醒。前往试机台找第一个错拍，改用“修复信标”继续，最后去左墙看两轮实测节拍。
- [正式工作室](../Start-Workshop.cmd) 在本机启动服务。到电脑点两次“换个示例”，试第三份委托。提交时看皮普从米卡身旁飞向中央台。只有允许发送才开始调用模型，可能计费。可以先选“只要报告”，也可以选择修复并在写入时另行决定。模型可能调整工具和派遣次序。
- [独立评审室](../Review-Workshop.cmd) 可暂停、逐帧看机翼、调灯和镜头、重看已采集的并行时序。回放不接模型。它不提供决定权。
- [本机离线试玩包](../src/evidence/p1/PawOffice-P1-offline.zip) 为 25.49 MiB。先解压，再打开 `PawOffice-P1/index.html`。包含[图文入口](../src/evidence/p1/offline-pack.png)、离线演练、独立评审室、四张实拍、许可说明和文件散列。两个 HTML 分别嵌入完整场景，只有评审室有经过审阅的回放数据。未包含服务、模型配置、真实会话目录和原始通信记录。美术仅供本机评审，未对外发布。

### 可以直接操作的实测现场

[实录页](../src/evidence/p1/index.html)顶部有三个只读入口。与影片不同，可以改变镜头或打开工作室里的设备。按浏览器返回键回到影片。另可直接打开[独立评审 HTML](../src/evidence/p1/Review-Workshop.html)。

| 入口 | 看到的工作 | 本机核验 |
| --- | --- | --- |
| 看两席接单 | 夜频和阿卷的并行复核 | [第 30 秒](../src/evidence/p1/visit-both.png)，两个工位在岗，事件保持静止 |
| 跟皮普回台 | 从第 65.05 秒开始，2.469 秒后收到真实记录中的 Edit 请求 | [皮普落稳](../src/evidence/p1/visit-flight.png)，点气泡到台前，决定已锁定，差异可读 |
| 核对交付 | 阿卷与梭蟹协作的第 86.379 秒 | [回放核对](../src/evidence/p1/visit-result.png)，原答复和皮普核对同时可见 |

三个入口都通过断网 Chrome 测试。第一次回看时，皮普仍提示“再决定”，主桌也会给出下一轮入口。修订后逐一检查两份实测和九条演练共 232 个事件快照，回放不要求答复或继续委托。左上角的 ＋ 可以展开时间轴和镜头设置。

## 逐项核对

| 行为 | 本地证据及结论 |
| --- | --- |
| 初次进入与导航 | [开场](../src/evidence/p1/pip/01-hello.png)、[找伙伴](../src/evidence/p1/pip/03-team.png)、[设备说明](../src/evidence/p1/pip/05-forge.png)。可以点皮普、按 H 或用 Tab 唤回。六席均可到达，不占用工位 |
| 正式入口 | [米卡的桌面](../src/evidence/p1/entry/01-desk.png)、[待发第一轮](../src/evidence/p1/entry/02-send.png)。刷新后皮普回台，原请求还在。取消后 CLI 轮数仍为零。另开演练不写回真实会话 |
| 从派遣到汇报 | [两席执行](../src/evidence/p1/claude-desk/06-crew.png)、[夜频近景](../src/evidence/p1/claude-desk/06-scout.png)、[协作记录](../src/evidence/p1/claude-desk/16-record.png)。只认实际 task_started 和结束事件。用过读带机不等于给夜频派了任务 |
| 不打断用户 | [装配线近景出现请求](../src/evidence/p1/pip/14-signal.png)、[真实任务飞回圆台](../src/evidence/p1/claude-team/10-wait.png)、[批准前](../src/evidence/p1/claude-desk/11-edit.png)。设备近景保留原镜头，读片器保留当前页，停止与断开不自动批准 |
| 问答和改动 | [长问题修订后](../src/evidence/p1/browser/08-long.png)、[选项说明](../src/evidence/p1/browser/08-full.png)、[完整差异](../src/evidence/p1/claude-desk/12-diff.png)。问答与写入使用不同的请求号，同一个问题可以暂离，后一个同文问题不会继承前一个选择 |
| 失败和交付 | [故障定位](../src/evidence/p1/pip/17-fault.png)、[第 7 拍](../src/evidence/p1/pip/19-diagnosis.png)、[真实程序](../src/evidence/p1/claude-desk/16-files.png)、[真实试机](../src/evidence/p1/claude-desk/15-tests.png)、[左墙验收](../src/evidence/p1/claude-desk/17-beacon.png)。试机显示与实际文件同版本的输出。拒绝写入可以取得报告，不能显示已修复 |

## 真实会话

用户已授权验证本机默认线路。使用 `auto/deepseek-v4.1-flash[1m]`，不另换套餐。下表均通过真实 Claude Code 发起，隔离任务只包含合成需求、样例文件和有关答复。拍摄脚本在当次允许范围内点击真实控件，或驱动相同的服务端命令。录制时核对限定的单行变化，产品入口仍由人逐次确认。CLI 的 USD 值仅为估计，续接后为累计值，不能代替网关实际账单。

| 实测 | 发生的工作 | 结果 | 估计 USD |
| --- | --- | --- | ---: |
| [第一轮](../src/evidence/p1/claude-run-1.json)和[续接](../src/evidence/p1/claude-run-2.json) | 首轮检索、只读子任务、Edit、测试。第二轮沿用同一会话，仅复测 | 4/4 → 4/4，文件散列不变 | 0.116991 |
| [首次浏览器闭环](../src/evidence/p1/claude/run.json) | 一席协作、读取、Edit、测试。早期角色映射，保留作对照 | 4/4 | 0.101306 |
| [并行检索与复核](../src/evidence/p1/claude-team/run.json) | 两席重叠运行，Read、Glob、Grep、AskUserQuestion、Edit 和 MCP 验证。14 次原生调用 | 4/4，按数组长度循环 | 0.162685 |
| [桌面默认示例](../src/evidence/p1/claude-default/run.json) | 没有改提示词。夜频接单，主会话修改和验证 | 4/4 | 0.102792 |
| [拒绝 Edit](../src/evidence/p1/claude-deny-1.json) | 取得报告，写入被拒绝。模型没有运行测试，主机自行复验并标注来源 | 保持原文件，1/4 | 0.116730 |
| [第三个示例](../src/evidence/p1/claude-desk/run.json) | 实际点两次换例，两个并行只读任务，回答修复，再批准一行 Edit，10 次原生调用 | 4/4，按 8 循环 | 0.196769 |
| [全程请皮普带路](../src/evidence/p1/claude-tour/run.json) | 同一个内置示例。这次由阿卷与梭蟹接单，分别检查规则和实现。12 次原生调用。经过问答、保留选择、查看差异、批准 Edit、MCP 测试 | 4/4，按数组长度循环 | 0.236633 |

七个会话八轮，去除续接的重复估值后，估价合计 **1.033906 美元**。固定按 8 循环的版本 SHA-256 为 `c712059c0a102ac5950d9907cad2a45ba739aa1aa04f35226e8908a807d64654`。用数组长度的版本为 `6e99d902367249fed1c28bb3224a73af674d54d6d796ab94c8833758b7bfb8ab`。两份文件都满足同一组检查。

[交付前再核对](../src/evidence/p1/evidence-check.json)使用[本机核对脚本](../.cache/evidence-audit.mjs)重新计算八轮记录中两份文件的散列、检查器输出与皮普结论。确认续接使用同一份副本、拒绝那轮原文件保留且仅有主机复验。两份只读回放与现场采集的 60 和 54 个显示快照逐个对比。早期片段将运行编号、工程编号统一替换为回放专用值，其余字段和时间均一致。两席同时执行分别出现在 24 和 18 个快照中。每次待批预览的目标内容与最终通过试机的文件一致。这项检查重用同一个试机算法，验证记录一致性，未另行请求模型。

### 有声实录

- [皮普带路 · 45 秒](../src/evidence/p1/PawOffice-Pip-Guide.mp4)是**本地演练选段**，附[可选字幕](../src/evidence/p1/PawOffice-Pip-Guide.srt)和[剪辑记录](../src/evidence/p1/PawOffice-Pip-Guide.mp4.json)。从下方 126.80 秒的故障导览中选六段，保留原速和游戏声音。依次为找伙伴、去台前、近景提示、看错拍、重试后查收和左墙。中间省略等待和部分决定。首尾做了 70 至 80 毫秒的声音淡化。逐帧解码验证 1,350 帧与六段字幕，抽查图像和音轨。不用于证明完整顺序或模型工作。

- [跟皮普做真实委托](../src/evidence/p1/claude-tour/PawOffice-claude.mp4) 127.83 秒。约 15 秒解释范围，41 秒看阿卷，69 秒让皮普解释答复，81 秒台边等候，87 秒核对写入。阿卷与梭蟹的原生任务分别持续 18.639 秒和 25.547 秒，采到 18 个同时在岗的快照。视频保留当时真实输出，包括模型对行号和拍数的两处错误。新版核对补充见下文。

- [第三个示例有声实录](../src/evidence/p1/claude-desk/PawOffice-claude.mp4) 134.73 秒。约 64 秒问答、80 秒皮普提醒、85 秒改动、108 秒逐拍验证、128 秒左墙。影片保留当时模型生成的长问题。后续已改进选项排版、主桌标题、时限说明和首次使用的卡顿，见上方最新截图。
- [并行检索实录](../src/evidence/p1/claude-team/PawOffice-claude.mp4) 121.57 秒。保留真实等待和检索顺序。评审室中的实测回放采用这次的事件时间，不含影片两端游览时间。
- [皮普故障导览](../src/evidence/p1/pip/PawOffice-Pip.mp4) 126.80 秒，明确标注本地演练。约 14 秒听设备说明、54 秒近景收提醒、69 秒看到故障、77 秒读错拍、108 秒收回执。实录音轨峰值约 −23.45 dBFS。抽看影片实际帧与听取声轨，音量由游戏混音决定。

## 独立审查与复现

两轮不带开发经过的独立智能体试玩只看运行界面，另有一次协议与状态审查。它们能发现操作顺序与显示缺陷，不能替代真人长期使用或正式的无障碍审计。

1. [首轮试玩记录](../.cache/firstvisit/report.md) 在进度页等待写入时，“看现场”原来会原地换成同意。现在把决定键放在另一侧，稳定 550 毫秒后才接受。按住旧按钮跨页释放也不会产生同意。离开问答后回来，选择与备注按当前请求保留。修正轮次、Tab 入口、查收时直达成果和接收机遮挡。
2. 独立可靠性审查发现停止与退出同时出现、拒绝后换工具再申请、重连覆盖未发草稿。现在中断后检查退出与实际文件，拒绝锁住本轮写入口，重连只接回状态。增加异步审批、重复事件、队首更替、文件变化与恢复用例。
3. [复测事件](../.cache/revisit/events.log) 在几分钟后看见只有皮普的提示、机体消失。复现到空闲鞠躬动作的第一帧缺少参数，位置变为非有限数。修订动作起始值，在 4 组 90 秒动作中逐帧检查。跟踪提示在镜头切换与鼠标停留时的位置，避免遮住试机台读数。
4. 实测的长问题让“只要报告”落到折叠区。保留原问题回放到浏览器，检查两个选项和自填框可见，完整说明可单独读。另测四题共 32 个选项、备注、多选、上下翻页和阅读中请求失效。到时后收回旧决定，皮普引导用户核对当前文件。
5. 窗口适配检查发现 1024 × 576 的皮普提示挡住投影台轮次，800 × 600 主桌的“线路”被压住，超宽窗口的右墙顶边少了约 3 像素。重新安排提示宽度，保证多条待答事项时表头仍在一行，并留出超宽画面上边缘。见[问答](../src/evidence/p1/browser/fit-halo-1024.png)、[主桌](../src/evidence/p1/browser/fit-desk-800.png)和[右墙](../src/evidence/p1/browser/fit-rack-1600.png)。
6. 阿卷和梭蟹那一次，模型实际修对了文件，却在文字中把第 3 行说成第 4 行，又把 tick=7 说成第 7 拍。新增[前后行号](../src/evidence/p1/lab/audit-diff.png)、[文件编号](../src/evidence/p1/lab/audit-file.png)和[皮普独立核对](../src/evidence/p1/lab/audit-facts.png)。后者基于同一版文件与实测数据，确认第 8 拍由点亮变为熄灭。原答复保持原样，哈希不匹配时不会给出核对结论。用这次的实际时序做回归，无需反复发起付费请求。

## 边界

`Workshop.html` 的演练、控制器故障注入、CLI 接本机模拟模型和已录事件不算真实模型测试。Write、中止、25 秒短时限故障、429 恢复、后台派遣等异常路径主要在本机模拟模型和协议测试中验证。付费实测覆盖 Edit、主动拒绝、问答、检索、并行与成功续接。未向模型开放 Bash、任意仓库、任意测试脚本和跨服务重启恢复。工作室仍需有人核对模型答复与改动。详见[运行时约束](AGENT_RUNTIME.md)。

### 同一间工作室开两个标签页

使用[双页测试脚本](../tools/check-tabs.mjs)启动一间临时工作室。本机服务、两个 1366 × 768 标签、事件流、决策与角色均走产品逻辑。后端用内存控制器，页面明确标注“控制器测试”。[完整记录](../src/evidence/p1/two-tabs/run.json)保留了各次状态、时间和 HTTP 结果，未调用 CLI。

1. 一页留在全景，另一页看梭蟹。工作开始后 20.436 秒，全景出现[尚未收到回报](../src/evidence/p1/two-tabs/02-quiet-interval.png)，梭蟹页没有这条普通提醒。米卡发问后，[试机台近景](../src/evidence/p1/two-tabs/03-question.png)收到提问，机位保留。第一页答复后，第二页未发出的草稿不会进入任何一页的回执。
2. 在第二页点同意，先让浏览器暂缓发送这个请求。第一页点拒绝，收到 204，再发送第二页的旧同意，收到 409。实际只处理了一次决定。两页均显示[拒绝写入](../src/evidence/p1/two-tabs/07-b-done.png)。[结果页](../src/evidence/p1/two-tabs/08-proof.png)和初始程序一致，保留第 8 拍的错误，试机为 1/4。

## 工程与可复现性

验收源码提交 `ca4dc5b`，`Workshop.html` 的 SHA-256 为 `f45f909c28db9dfb6b82b22f6b7bd246b8c1d732d894b8a6eb97e1b5c0c29966`。07 基线为 `studio-07`（`a22718d`）。源码仓库保留 24 个运行资产、23 份 Blender 源文件、三份调色板模型及授权来源。`catalog.json` 核对运行资产、源码、开发工具、依赖锁定和内嵌授权。开发时不要手改离线产物。

本地标签 `studio-p1` 指向含交接文档的版本。在工作区干净且服务停止时，可用 `git switch --detach studio-07` 或 `git switch --detach studio-p1` 查看两个版本。用 `git switch codex/p1-harbour` 回到开发分支。回退源码不会回退已生成的样例副本或外部模型的工作。

| 验收 | 本机结果 |
| --- | --- |
| [npm run verify](../.cache/verify.log) | 完整通过。重新构建、112 项自动化测试全部通过，无跳过。07 空闲和灯阵、连续会话、同源通信、正式入口、异常浏览器操作、评审、离线全流程和内容哈希均通过。无付费请求 |
| [npm run test:cli](../.cache/test-cli.log) | 真实 CLI 和本机模拟模型。前台派遣、默认后台行为、Edit 与 Write、拒绝、限流、问答、主动中止、等待超时、成功续接、Chrome 中的 H 帮助全流程通过 |
| 状态验证 | 在 576 份带种子的委托中观察 5,522 次转移，拒绝 14,040 次错用或过期操作。另测缺失和重复的结束事件、父任务归属、错误散列、迟到的请求、换工具重复申请及多于六个实例。覆盖这些用例，不代表形式化完备性 |
| 角色与设备 | 实际 GLB 验证米卡和皮普相遇、紧急折返、11 个泊位、镜头范围和 30/60/120 Hz 运动。装配线测试覆盖载具间距、密集工作、液压举升和空闲制动。对照[全景](../src/evidence/p1/wide-sheet.html)、[近景](../src/evidence/p1/near-sheet.html)、[取景](../src/evidence/p1/angles-sheet.html)与[眼灯](../src/evidence/p1/iris-sheet.html) |
| [独立安装验收](../.cache/cleanroom.log) | 在带空格和中文的全新临时目录解开本地 Git 归档，确认无旧依赖、个人设置或实拍。`npm ci --offline --no-audit --no-fund` 使用本机包缓存安装。核对原清单、重建、再次核对、离线页及清单字节比对、112 项测试、同源接口和 Chrome 正式与离线两个入口均通过。临时解包已清理 |
| [离线包验收](../.cache/portable.log) | ZIP 文件 SHA-256 为 `cdad77d4416cfb77eeae337859d7fb7193b43e84bed32130ffc21e75d003016d`。检验九个文件的名称、压缩完整性与内附清单。解压到含中文和空格的目录，在断网 Chrome 内打开入口，验四张实拍，跟皮普到桌边、提交并取消本地演练，进入三处只读现场、查看差异和核对结果，另开完整评审室。未请求 HTTP 服务 |
| [画面对照](../src/evidence/p1/shading/results.json) | 用同一 WebGL 上下文、机位和时刻，逐字节比较 27 组 1920 × 1080 帧缓冲。新增深度绘制本身的 RGBA 变化为零。连同天空和灯光改动与原始路径比较，4 组原画近景共 6 个像素差 1 个色阶，其余像素及透明度均一致。原有着色物件、几何和绘制数量不变。只对照渲染，不包含 CSS 和有意调整的镜头、眼灯或行为 |

## 性能分析与改进

初始记录只作历史对照。07 原始版本[基线](../src/evidence/07/performance.json)全景 59.88 FPS、串门 59.78、灯阵 59.79、装配线 60.00，阶段 p95 为 16.8 至 16.9 ms。空白页 57.33 FPS。不同运行的空白刷新率会变。后续同一 Chrome 会话交替载入 07 与 P1，曾测到全景分别为 54.54 与 55.95 FPS。不能将不同时段的绝对差直接归因于某一处代码。

- [首个输入对照](../src/evidence/p1/profile-before-warmup.json)在第一次使用音频时发现原始 07 的上下文构造占用约 266 ms。将音频准备放到编译阶段，手势前不输出声音。[修改后](../src/evidence/p1/profile-after-warmup.json)冷启动的首个操作从输入到事件处理返回约 6.8 ms。[加入深度层后与 07 同进程对照](../src/evidence/p1/profile-pre-glass.json)再测，先打开 P1 再打开 07。输入到处理返回分别为 3.6 与 167.2 ms，不包括屏幕呈现时间。首次进主桌的观察窗口中最大帧间隔为 35.7 与 375.8 ms。空闲全景分别为 56.56 与 53.20 FPS。样本较短，正式帧率以最后三组为准。
- [首次货物诊断](../src/evidence/p1/freight-before.json)捕捉到第一个托盘出现时临时链接程序，读取链接状态耗时 471.2 ms，最长帧间隔 619.3 ms。[准备材质后](../src/evidence/p1/freight.json)观察窗口内新增链接为零，最长间隔 69.4 ms。所有托盘仍按实际请求出现。
- [GPU 原始抽样](../src/evidence/p1/frame-profile-original.json)与[灯光优化抽样](../src/evidence/p1/frame-profile-pre-depth.json)使用独立评审环境的计时扩展。默认全景 GPU 中位数从 14.15 降至 11.74 ms，密集工作从 14.54 降至 12.24 ms，1 倍原画全景从 35.35 降至 21.07 ms。当时默认全景 GPU p95 为 18.08 ms，CPU 提交在内的 p95 为 16.0 ms。CPU 与 GPU 并行，耗时不能直接相加。这里是优化过程中采样的诊断数据，正式发布页的刷新率另测。
- 使用 `tools/measure-p1.mjs`，每次只开一个前景标签，不录屏、不截图、不注入评审工具。1920 × 1080、DPR 1、实际绘制缓冲 1920 × 1080。默认延续 07 的 2 倍像素艺术处理，场景目标 960 × 540，再由最近邻显示。单独加测 1 倍原画，场景目标同为 1920 × 1080。所有阶段保留慢帧。综合刷新率为全景及交互段总帧间隔数除以其总耗时，空白对照与进场分别列出。分段 p95 的最大值不是拼接后的整轮 p95。

### 加入房间深度预绘制前

三次独立启动 Chrome，使用同一份页面（`e49b68e`，`c01f55302235…`）。通过[原记录](../src/evidence/p1/release-metrics-pre-depth.json)可复核 HTML 散列、图形设备、计数、堆指标和分段极值。表中列名“最长”和“超过 50 ms”只统计全景及交互段。分段 p95 指各段内 95% 的帧间隔不超过该数值。

| 运行 | 进场 FPS | 全景 FPS | 综合 FPS | 采样帧间隔数 / 秒数 | 分段 p95 最大值 | 最长 | 超过 50 ms |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| [默认两轮](../src/evidence/p1/performance-pre-depth.json) | 56.68 | 56.81 | 56.79 | 4,682 / 82.45 | 18.2 ms | 36.3 ms | 0 |
| [1 倍原画两轮](../src/evidence/p1/native-pre-depth.json) | 45.16 | 44.68 | 48.51 | 3,987 / 82.19 | 37.3 ms | 71.1 ms | 89 |
| [默认连续十轮](../src/evidence/p1/soak-pre-depth.json) | 56.95 | 56.72 | 56.67 | 21,919 / 386.79 | 18.4 ms | 600.7 ms | 1 |

- 三次空白对照依次为 44.22、55.56 和 55.51 FPS，第一组空白页本身有一次 526.5 ms 间隔。加载开始到出现空闲态耗时分别为 7.01、6.87 和 7.42 秒。原画在启动后用 P 切换，进场最高间隔 71.6 ms。表中没有用空白页估值校正分数。
- 十轮依次覆盖修复、并行查阅、追问和故障，交互期间没有页面异常、页面后台化或 WebGL 上下文丢失。每轮结束页面元素数均为 116。预热、末轮、测量结束后显式回收时 JS 堆分别为 61.32、68.31、45.35 MiB，事件监听器均为 69。仅说明本次未观察到持续累积。
- 十轮有 9 个间隔超过 33.5 ms。最长发生在第八轮转到投影台后约 1.29 秒，当时等待演练中的故障写入。Chrome Long Animation Frames 记录到 606.9 ms，其中渲染为 9 ms，未归因给脚本，阻塞时间为 0。仅凭一次记录无法确定原因。

- 同版本另做[十轮诊断](../src/evidence/p1/soak-diagnostic.json)，多记录[四个独立计时器和主线程长任务](../src/evidence/p1/wait-clocks.json)。这次第八轮同段最长 18.6 ms，第三轮主桌出现一次 743.6 ms 的画面回调间隔。当时网页主线程、网页工作线程、Node 主线程和 Node 工作线程的 20 ms 计时器均未报告达到 65 ms 的间隔，也没有对应长任务。不能归因于特定镜头、脚本或某种硬件。保留这两次异常供后续在可见桌面浏览器和其他机器上对照。

### 最后一轮改动

- [房间遮挡试验](../src/evidence/p1/depth-ab.json)在同一评审页固定机位与时间，把保留现状的 `control` 与几种深度、排序选择交替比较。最终采用 `depthreal`，即甲板与室内结构各三种不透明材料。1 倍原画全景参考为 20.77 与 19.62 ms，六层深度为 16.44 ms。密集工作从 20.19 降至 16.49 ms，中央台从 16.92 降至 15.55 ms，主桌从 18.46 降至 16.52 ms。均为 GPU 中位数。默认全景两次对照为 11.32 和 11.85 ms，六层深度为 10.41 ms。窗外机位收益很小。
- 原画全景从 790 次绘制、1,010,450 个三角形变为 796 次、1,109,768 个三角形，其中 6 次和 99,318 个三角形只写深度。保留原始场景的颜色次序、全部阴影及反射。场景目标不足 960 × 540 的像素总数时关闭这项预绘制。
- [资源压缩比较](../src/evidence/p1/page-start.json)验证 24 份 GLB 同步和异步压缩的字节结果一致。[修改前](../src/evidence/p1/routes-before.json)与[修改后](../src/evidence/p1/routes-after.json)的回环服务测试中，正式入口就绪从 1,262 降至 623 ms，首次读取演练从 1,423 降至 161 ms，本机服务定时器最大间隔从 1,041 降至 77 ms。正式页、独立演练与含评审工具的页面，改动前后各自散列一致。数据取自加入深度层前，仅测服务端和本机传输，不含浏览器加载。

### 评审室的分项计时

同一套 `node tools/profile-frames.mjs` 四个机位，依次对照[原始绘制](../src/evidence/p1/frame-profile-original.json)、[调整天空和灯光后](../src/evidence/p1/frame-profile-pre-depth.json)及[加入深度后](../src/evidence/p1/frame-profile-pre-glass.json)。下表单位为毫秒。每五帧取一个 GPU 样本，加入深度后各段 80 至 92 个有效 GPU 样本，没有报告查询失效。CPU 时间包含场景刷新、绘制命令提交和设备表面更新。

| 情形 | 原始 GPU 中位数 | 天空与灯光改动后 | 深度优化后 GPU 中位数 | 深度优化后 GPU p95 | 深度优化后 CPU 中位数 / p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 默认全景 | 14.15 | 11.74 | 10.80 | 17.72 | 9.7 / 14.0 |
| 密集调用 | 14.54 | 12.24 | 11.43 | 16.24 | 7.6 / 10.2 |
| 中央台近景 | 10.41 | 9.33 | 9.89 | 12.41 | 4.9 / 7.4 |
| 原画全景 | 35.35 | 21.07 | 17.52 | 21.91 | 11.2 / 13.7 |

中央台近景相对上次略慢，全景的 GPU 时间缩短但 CPU 中位数上升。单个机位的诊断不足以说明整个过程稳定到达目标。原画全景的 GPU 中位数仍超过 60 FPS 对应的单帧 16.67 ms。

[带独立计时器的发布页诊断](../src/evidence/p1/performance-clocks.json)另跑默认两轮，综合 56.56 FPS。空白对照出现一次 544.1 ms 间隔，全景和操作阶段内最长间隔 54.9 ms。记录到六次至少 65 ms 的独立计时器间隔，本轮未观察到同样长的画面间隔。保留诊断文件，避免与下面的常规计时混算。

### 预先准备读片器效果前

使用同一份 `83d9c25301c4…` 发布页和同一台 Intel Arc。每组单独启动 Chrome 无头模式，离线操作设备和流程，不含模型负载。统计方法与深度预绘制前的三组发布页测试一致。可从[汇总数据](../src/evidence/p1/release-metrics-pre-glass.json)核对图形环境、散列和计数。

| 运行 | 进场 FPS | 全景 FPS | 综合 FPS | 采样帧间隔数 / 秒数 | 分段 p95 最大值 | 最长 | 超过 50 ms |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| [默认两轮](../src/evidence/p1/performance-pre-glass.json) | 56.72 | 56.81 | 56.69 | 4,674 / 82.45 | 18.4 ms | 71.9 ms | 2 |
| [1 倍原画两轮](../src/evidence/p1/native-pre-glass.json) | 50.90 | 51.52 | 53.81 | 4,444 / 82.58 | 35.4 ms | 71.3 ms | 4 |
| [默认连续十轮](../src/evidence/p1/soak-pre-glass.json) | 56.80 | 56.43 | 56.71 | 21,939 / 386.83 | 18.5 ms | 89.2 ms | 2 |

- 按表格顺序，空白页分别为 55.33、55.36、55.44 FPS，开始加载到进入空闲态耗时 7.44、7.83、7.50 秒。未用空白页刷新率补偿。三组均未观察到页面异常、退到后台或 WebGL 上下文丢失。
- 十轮共 41 个全景和交互区间，观察到 10 个帧间隔超过 33.5 ms。两个超过 50 ms 的间隔都出现在第一轮核对改动和等待结果时（`decision-0`）。预热期、末轮结束、在计时结束后显式回收时，页面元素数依次为 103、116、116，JS 堆为 66.29、62.86、45.40 MiB，事件监听器为 69、86、69。仅说明本次测量的变化，不外推至整天使用。
- **未达到稳定 60 FPS。** 原画两轮从 48.51 提升到 53.81 FPS，超过 50 ms 的间隔从 89 次降到 4 次。默认画面两轮与前一版接近。其中首次打开读片器时的长帧能复现，以下单独核对。

### 第一次看文件和差异

默认两轮与十轮都在第一轮决定阶段出现两个慢帧。另一次[记录页面动作与图形接口的诊断](../src/evidence/p1/first-result-pre-glass.json)里，差异页出现 15 毫秒后，观察到 88.4 毫秒的帧间隔。回全景时曾出现 354 毫秒的间隔。观察窗内没有新的着色程序链接，也没有可对应的主线程长任务。回全景的那次延迟仍然缺少确定的原因。

[在桌边比较](../src/evidence/p1/reader-ab.json)发现第一次打开读片器的延迟可重复。使用原样式，在两个新进程里分别出现 87.2、89.5 毫秒的帧间隔，再开时都低于 19 毫秒。为诊断临时取消读片器的背景虚化，首开为 52.9 和 36.0 毫秒。随后对照[提前准备虚化、文字和阴影](../src/evidence/p1/reader-warm-full-fonts-mirror.json)与[复用不同大小的开场画面](../src/evidence/p1/reader-boot-bootall-bootplate-boot.json)。部分不含虚化的方案也有改善，不能把全部延迟都归因于虚化。

保留读片器原有的玻璃效果。开场鲸鱼现在也用同一档背景虚化，应用在 288 像素宽的渐变底上。鲸鱼、文字和进度条不受虚化。离开载入页后工作室不增加图层。用 `node tools/profile-reader.mjs` 检查只在启动页关闭准备、保留、保留、关闭四种顺序。每次启动全新的 Chrome，三次打开同一份项目样例。每次都验证读片器保留 4 像素虚化。下表来自[交替对照原记录](../src/evidence/p1/reader-profile.json)，开窗数字是点击前 22 毫秒至其后 550 毫秒内最长的帧间隔，单位为毫秒。

| 加载页 | 等到空闲态 | 第一次打开 | 第二次打开 | 第三次打开 |
| --- | ---: | ---: | ---: | ---: |
| 关闭准备 | 9,738 | 107.8 | 18.2 | 18.7 |
| 保留准备 | 10,032 | 52.7 | 18.1 | 18.4 |
| 保留准备 | 10,226 | 53.3 | 18.1 | 18.3 |
| 关闭准备 | 9,714 | 69.9 | 18.3 | 18.7 |

这组诊断里，提前准备的两次启动多耗了约 0.3 到 0.5 秒，首次查看代码的最长帧间隔较小。取舍偏向开始操作后的连贯性。样本量较小，不能推断每台机器都能得到相同收益。

使用[开场实拍](../src/evidence/p1/entry/05-boot.png)与[静止时的像素核验](../src/evidence/p1/entry/boot-comparison.json)检查准备过程。将开场动画停在相同位置，用同一页面[启用](../src/evidence/p1/entry/06-warm.png)和[关闭](../src/evidence/p1/entry/07-cold.png)小块底图的背景虚化。在 2,073,600 个像素中，31,578 个像素的通道值最多相差 1 个色阶，其余相同。涉及的载入区域为 288 × 241，角色与文字没有被模糊。

再在最终交付页上跑一遍[从主桌到左墙的完整诊断](../src/evidence/p1/first-result.json)。在差异页出现 20 毫秒后记录到 35.4 毫秒的帧间隔。全程最长为 52.7 毫秒，出现在首次按 2 进入主桌时。从主桌到灯塔后返回全景，没有观察到新的着色程序链接、超过 8 毫秒的受监测图形接口调用或可见的主线程长任务。前一次返回全景的 354 毫秒延迟没有重现，保留原始记录。诊断与常规性能实测分开。

### 交付版实测

使用同一份 `f45f909c28db…` 发布页和同一台 Intel Arc。每组单独启动 Chrome 无头模式，离线操作设备和流程，不含模型负载。统计方法与预先准备读片器效果前的三组发布页实测一致。可从[汇总数据](../src/evidence/p1/release-metrics.json)核对图形环境、散列和计数。

| 运行 | 进场 FPS | 全景 FPS | 综合 FPS | 采样帧间隔数 / 秒数 | 分段 p95 最大值 | 最长 | 超过 50 ms |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| [默认两轮](../src/evidence/p1/performance.json) | 56.93 | 56.89 | 56.70 | 4,667 / 82.31 | 18.4 ms | 35.7 ms | 0 |
| [1 倍原画两轮](../src/evidence/p1/native.json) | 51.81 | 52.75 | 54.84 | 4,513 / 82.29 | 35.2 ms | 53.4 ms | 3 |
| [默认连续十轮](../src/evidence/p1/soak.json) | 56.93 | 56.60 | 56.77 | 21,912 / 386.01 | 18.4 ms | 61.8 ms | 1 |

- 按表格顺序，空白页分别为 55.93、55.41、55.53 FPS，开始加载到进入空闲态耗时 7.95、7.61、7.44 秒。未用空白页刷新率补偿。三组均未观察到页面异常、退到后台或 WebGL 上下文丢失。
- 十轮共 41 个全景和交互区间，观察到 19 个帧间隔超过 33.5 ms。最长 61.8 ms，出现在第五轮决定阶段开始后约 9.3 秒（`decision-4`）。预热期、末轮结束、在计时结束后显式回收时，页面元素数依次为 103、116、116，JS 堆为 56.17、63.69、45.39 MiB，事件监听器为 69、124、69。仅说明本次测量的变化，不外推至整天使用。
- **未达到稳定 60 FPS。** 相较加入深度层前，原画两轮从 48.51 提升到 54.84 FPS，超过 50 ms 的间隔从 89 次降到 3 次。相较只差开场准备的一版，默认画面两轮从 56.69 到 56.70 FPS，超过 50 ms 的间隔从 2 次降为 0 次。优化主要影响首个决定阶段，无法单独解释整组刷新率的差别。下一步应在可见桌面窗口与另一台显卡上复测，分别检查原画全景的光照负担和偶发的长帧。

### 交接入口

以 `node src/server.mjs` 启动回环服务，用 1920 × 1080 的 Chrome 实际进入[工坊全景](../src/evidence/p1/entry/03-live.png)和[米卡主桌](../src/evidence/p1/entry/04-live-desk.png)。打开根路径与 `/rehearsal`，确认来源分别为 Claude Code 和本地演练，正式页不含评审面板。浏览器测试拦截本机页面读取以外的网络动作，未出现命令、外部请求或页面错误。[入口核验记录](../src/evidence/p1/entry/handoff.json)中的演练散列与本次 `Workshop.html` 相同。端口由系统分配，服务关闭后可以双击 `Start-Workshop.cmd` 启动新的一间。
