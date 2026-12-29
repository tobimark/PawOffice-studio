# 潮汐工坊交接

## 2026-12-29 · 新访客入口

[首页](README.md)分开介绍离线演练、免模型教学和 Claude Code 工程。图鉴、调音、信标、评审与验收命令移到[进阶指南](docs/GUIDE.md)。随仓库提供的图片在 `docs/readme/`。下文的历史实拍和临时工程仅保留在验收机器上。

## 2026-12-29 · REQ-01 写入审批

在本机工作室完成专注钟教学，点「交付原件」后左下角会出现写入单。点「完整差异」核对原目录和全部改动，点检查结果看试机记录。Esc 收起，待决请求保留。「暂不写入」结束本次审批，「确认写入」才会写回原件。离线页没有写回入口。

## 2026-12-28 · 第一份委托

双击 [Start-Workshop.cmd](Start-Workshop.cmd)，到米卡的笔记本点「开始教学」。只用新建的专注钟和明示的预设修复，真实执行 Node 测试、Chrome 预览、备份和写回。无需配置或调用模型。可先看[一分钟短片](src/evidence/first-shift/PawOffice-First-Shift-Short.mp4)、[未剪实录](src/evidence/first-shift/PawOffice-First-Shift.mp4)、[关键一秒](src/evidence/first-shift/final-second.png)和[交付后的专注钟](src/evidence/first-shift/focus/index.html)。实拍与临时工程不进入 Git。

教学、试用工程和自选目录共用试机、预览和交付路径。预览只支持可信的免安装小网页。在笔记本点「预览网页」，中央台授权后到左墙。并排时在任一侧点「试跑 5 秒」，开始后暂停，核对「开始 / 继续」和最后一秒。单看一版时可以切换宽窄屏。按 Esc 关闭，回桌可重新申请。

回归先跑 `npm run build`、`npm run verify`。本轮另有 `npm run test:opening`、`npm run test:first`、`npm run test:preview` 和 `npm run measure:first`。有声录制用 `npm run film:first`，一分钟版取自完整录制。回归还修复了皮普多次转向后纸签背对镜头、难以点中的问题。操作与限制见 [README](README.md)，实测和已知问题见[验收](docs/ACCEPTANCE.md)。

## 皮普的签名

双击 [PawOffice-Intro.html](PawOffice-Intro.html) 看独立片头。六枚工位徽章围住爪印，皮普翻身逐列点亮暖金与深蓝的像素字标，飞过头后折回给 i 补上爪印。约 6.7 秒落定，单眼跟随鼠标。点皮普或按空格重播。系统启用减少动态效果时先显示落定画面。

片头使用工作室原有的 `src/assets/Pip.glb`，笔尖装在左滑橇。用 `npm run build` 生成离线页与清单，再跑 `node tools/check-intro.mjs`。本机[静音预览](src/evidence/intro/PawOffice-Intro.mp4)可供比较。首次进 `/#project` 或直接开 `Workshop.html` 时，工作线程实时绘制同一套片头。工坊准备期间徽章会停留，按 Esc 可跳过。独立片头依然可以单独重播。

## 本机工程试用

从工作室全景按 2 点「接入工程」。要让模型自行处理专注钟，选「试用工程」。自选工程用「选择文件夹」。接入后可以先做「单独试机」。`Workshop.html` 保持离线，不能打开本地工程。

真实项目的适配器在 `src/delivery.mjs`。初始化时只把本机选择入口注入在线工作室。改动需跑 `npm run verify`、`npm run test:cli` 与 `npm run test:delivery`。后者使用模拟编辑和本机真实测试，不产生模型费。请勿提交 `src/.local` 中的用户工程、备份、会话或模型输出。

## 从哪里开始

- 07 的可信起点是本地标签 `studio-07`，提交 `a22718d`。P1 在 `codex/p1-harbour`，交付标签为 `studio-p1`，验收源码为 `ca4dc5b`。历史美术项目仅供查阅。本仓库的构建和运行只使用仓库内的资产与 npm 依赖。
- 07 的灯阵版可以接通主会话并分派固定岗位，不能据此证明访问了开发项目文件。离线灯阵保留在 `Workshop.html#lamp`，用于回归。P1 以“雾港信标”这份两文件工程为主入口。
- 先读 `AGENTS.md`、`docs/PRODUCT.md` 和 `docs/AGENT_RUNTIME.md`。实际验收结论和复现方式在 `docs/ACCEPTANCE.md`。每次有新证据就修正相关结论。

## 2026-12-22 · Genesis 第一阶段研究

[评审入口](docs/genesis/README.md)汇集现状审计、Orca Bots 与行业调研、三条路线和研发计划。先看[手工整理的 Three.js 样报](docs/genesis/sample-release.md)。正式员工、排程和新房间均为提案。方向确认后才进入原型阶段，当前工作室仍按 P1 边界运行。

## 角色实验 15–24 已全部弃用

[归档](archive/studies-15-24/README.md)保留十份源模型、GLB 和动作。当前图鉴恢复到 14 位，末位为小旋。

## 2026-12-21 · 小旋，十四号旋翼机

[小旋](Character-Atlas.html#Rotor)只在图鉴里出现。默认连播九秒，另可分段看悬停、张望、眯眼笑、接螺栓和转身。暂停到 195 / 270，切到侧面看螺栓竖在夹爪里。[本机预览](src/evidence/rotor/Rotor.mp4) · [验收](docs/ACCEPTANCE.md)。

用 Blender 5.2 在仓库根运行 `blender -b --factory-startup -P src/tools/rotor.py` 可重新生成 [Rotor.blend](src/assets/Rotor.blend) 和 [Rotor.glb](src/assets/Rotor.glb)。模型保留关节和静态眼灯，图鉴由 [rotor.js](src/rotor.js) 驱动面罩、机身、双臂和螺栓。运行 `node --test src/rotor.test.mjs` 验证接触和循环，构建后用 `node tools/check-rotor.mjs` 复看离线页。

## 2026-12-21 · 泡泡，十三号表情屏

在[角色图鉴](Character-Atlas.html#Pico)选 13，点机身右侧橙色双箭头或底部「切换样式」循环看果冻、点阵、贴纸。默认连播八秒，也可以单选待机、思考、眨眼、通知。暂停到 075 / 240 换款，看两颗气泡、三盏追逐的点灯和贴纸背面的省略号。

机壳由 [pico.js](src/pico.js) 在首次选中时组装，弧面屏和像素表情见 [pico-face.js](src/pico-face.js)。只使用图鉴时钟和本地合成音。重建后单独跑 `node tools/check-pico.mjs` 测三款的帧时间并检查操作和试听。见[验收](docs/ACCEPTANCE.md)。

## 2026-12-18 · 坩埚机械臂

在[图鉴](Character-Atlas.html#Forge)选「侧面 → 伸展」，暂停拖到 038 / 067 检查缸口和腕销。坩埚使用 `Kiln.glb`，`Forge.glb` 是米卡的机体。工作室与图鉴共用 [kiln.js](src/kiln.js)。用 Blender 5.2 从仓库根执行 `blender -b --factory-startup -P src/tools/kiln.py` 可重建 `Kiln.blend` 和 GLB。改动后重跑 `node --test src/kiln.test.mjs`、构建与图鉴回归。[实拍和验收](docs/ACCEPTANCE.md)。

## 2026-12-18 · 眠珠，十二号休眠舱

人物已换为[简化五官的版本](src/evidence/pearl/portrait-21.png)。`src/tools/pearl_body.py` 从颈部接出新头型、闭眼线与深色发束。脸部单独柔化明暗，发束保持静止。

在[角色图鉴](Character-Atlas.html#Pearl)中选 12，点「近看」观察闭眼、头顶管线和脑电屏，点「背面」看脊背接头。人物静止，光脉冲、波形、水光和气泡随图鉴时间轴播放。工作室未加载该模型。

[Blender 源文件](src/assets/Pearl.blend)和[静态 GLB](src/assets/Pearl.glb)保留舱体、人形、管线、水、气泡与波形。需要从基模重新生成时，在仓库根用 Blender 5.2 执行 `blender -b --factory-startup -P src/tools/pearl.py`，会覆盖这两份文件。基模几何在仓库内，无需另下资源。图鉴动态材质见 `src/pearl.js`。构建后单独运行 `node tools/check-pearl.mjs` 复测。[图鉴实拍与验收](docs/ACCEPTANCE.md)。

## 2026-12-17 · 90 秒展示片《雾港的第八拍》

基于 `studio-p1-sky` 的[本机提交版](src/evidence/film/PawOffice-Studio.mp4)和[转发预览](src/evidence/film/PawOffice-Preview.mp4)已导出。22 秒起为六席内存演练，69 秒起为既有两席 Claude Code 实测的脱敏回放。片中调度、剪辑和重编配乐仅用于展示。成片在本机证据目录，不随源码分发。

## 2026-12-17 · 窗边天气台、派工全景、图鉴与雾港电台

交付标签 `studio-p1-sky`。设备分工继续保留，开工成功后发起页回到全景。接收机用左墙的实际三维机壳，手持读片器和旧版的模糊背景对照仅属历史。V 进出天气窗。四号机架的校准里有混音台。独立图鉴 [Character-Atlas.html](Character-Atlas.html) 不与游戏互链。旧版在 `studio-p1-post`。

新一轮改动需在 `npm run verify` 之外按需运行 `npm run test:atlas`、`npm run test:weather`、`npm run test:audio` 与 `npm run test:tabs`。图鉴覆盖 11 个对象和米卡的五套机体。演练用“并行查阅”观察六席，实际工作只展示收到的分工。声音只读取场景和任务状态。曲谱、合成器和音色都在仓库，`npm run album` 和 `npm run film:atlas` 分别生成试听版与有声图鉴实拍。证据见 [验收](docs/ACCEPTANCE.md)。

## 2026-12-17 · 设备分工与皮普送信

这一版的本地还原标签为 `studio-p1-post`。本机离线包位于 [PawOffice-Post-offline.zip](src/evidence/p2/PawOffice-Post-offline.zip)。首次查看完整差异时仍会遇到短暂停顿，见[验收](docs/ACCEPTANCE.md)中的分段帧时间与对照试验。

用户明确要求保留设备分工。书桌负责寄件和收件，投影台负责授权、问答和分工，机架负责线路、型号和校准。按 H 或点皮普翻开随身手册。自动提示只能是一句有真实说话人的对白和对应设备的短指示。不要把模型来源、三个按钮和统一的头像重新放进气泡。`studio-p1` 保留改动前的交付。

- 阅读路径和验证入口见 [交互](docs/INTERACTION.md) 与 [验收](docs/ACCEPTANCE.md)。本轮本机影片和证据在 `src/evidence/p2/`。目录区分两次验收，仍是 P1 的隔离信标工程。
- `post.js` 生成可点击的三维纸件，`guide.js` 负责投影和提醒，`directions.js` 负责用词及目的地。用真实滑橇下方的纸件射线命中做回归。跨标签保留未送出的文字，过期请求不得重发。右墙最外层要禁止焦点滚动，否则换分辨率会让屏幕脱离外壳。
- `npm run verify` 包括设备交接、原生按键、长文件、误批与手册回归。另跑 `npm run test:tabs`、`npm run test:cli` 与 `npm run measure`。性能测量和有声录屏分开跑。

## 研发记录 · P1 初版

1. 在本机 Chrome 实测 07，再压入真实文件读写、测试以及角色提示。保留原本 1920×1080 视口和 2 倍像素风格。查看性能时区分显示分辨率、离屏渲染尺寸和录屏帧率。
2. Claude Code 2.1.319 已在本机运行。通过伪造回复的本机 Messages 服务复现原生工具事件，再用已获许可的默认线路跑真实隔离任务。真实测试曾成功写入 `signal.js`，执行 4 项验证，使用同一会话继续复测。费用为 CLI 估计，续接后可能显示累计金额。日常测试不联网调用模型。
3. 控制请求可能先于子任务的工具声明抵达。关联时用父任务加工具标识，额外核对任务类型和归属。不能仅凭助手声称已修改判断成功。比较批准内容、文件散列和试机版本，进程退出后再核对一次。
4. 单眼助手皮普是导航角色。它用既有机体引导初次委托，随米卡派遣，解释工位和设备，提示需要人决定的事项，带用户读错拍和验收结果。按 H 或点它可重听。它没有发送、批准、跳过、取消和切换线路的权限。
5. 首轮独立试玩发现看现场的位置会变成授权键，跨轮确认号错误，错过提示后没有键盘入口，接收机边框挡住读数。修订时分离危险操作位置，按请求重建问答，仅同一问题保留草稿，增加 Tab 入口和近景退路。独立工程审查还发现拒绝后换工具再请求、退出与取消竞态、重连覆盖草稿。回归应同时覆盖用户动作和协议时序。
6. 坩埚上方的工位灯表示被分派，基座负荷来自货物。调整基座和近景取景，托盘占位触发液压抬升。货物合批数不能反推子任务数。
7. 再次独立试玩暴露了皮普长时间空闲后消失的缺陷。复现到鞠躬首帧未初始化的参数。机位、动作和位置必须逐帧保持有限值。气泡停在鼠标下时，镜头切换重新判断位置，读数优先。
8. 桌边第三个示例实际触发了两席并行和一次长问题，第二个选项原来不明显。新增问题阅读、翻页与多选回归。正式入口显示本轮预算和时限，待答过程中以主机截止时间为准。拒绝、额度、超时与试机错误分别引导。
9. 先用帧时间与真实画面对照再修改渲染。首次操作中的音频准备与第一件货物的程序链接改在启动期完成。天空保留原着色、最后测试深度。局部跳过光强为零的光源计算，修改后重跑 `npm run test:light`。数据、限制和实际费用见[验收](docs/ACCEPTANCE.md)。
10. 应答和待批时皮普眼灯与投影台同为琥珀色，保留原模型的青色推进器。手机和竖屏未作为目标。窄桌面和超宽窗口需检查主桌、投影台和右墙是否遮挡。窗口标题和小图标仅反映线路类别及状态，禁止放入委托和答复。
11. 两次原样使用第三个桌面示例，派遣了不同组合。阿卷和梭蟹的那一次修复正确，模型却把行号和拍数说错。从此皮普根据对应的文件差异和试机版本独立核对。`npm run lab:recorded` 里第二个实测回放可在时间轴末尾重现。新增结果摘要时始终保留原话和独立证据。
12. 只读回放要明确用过去的口吻。导航、工位、主桌和接收机都要复查。实录页可以直接进入两席接单、皮普回台和结果核对。更换实拍后运行 `npm run gallery` 检查影片、章节和现场。回放工具只进独立评审页。
13. 对照实测后选用六个室内静态表面预写深度。三条绘制路径做相同机位的像素校验。`npm run measure`、`npm run measure:native` 和 `npm run measure:soak` 必须在同一份发布页上分开跑。偶发的长帧另用 `node tools/measure-p1.mjs --soak --clocks` 诊断，不能删掉坏帧重算。
14. 读片器和首件货物的长帧来自不同阶段。需要检查第一次使用时，用 `node tools/profile-reader.mjs` 比较各次到达接收机的耗时和帧间隔。不能从重复打开推断初次体验。
15. `npm run test:tabs` 让同一工作室的一页留在全景，另一页看设备，检查皮普选择性提醒、答题草稿和两页冲突授权。测试采用本机控制器。旧同意晚于拒绝到达时必须收到 409。

## 注意事项

- `src/.local` 保存本地演示副本与部分会话文件，`.cache` 和 `src/evidence` 是临时验证及实拍目录。它们不进入版本控制。不得提交密钥、用户设置、原始协议流和个人项目内容。
- 不对其他工程开放任意命令执行。新文件、通用 Bash、后台代理、重启恢复或其他后端都要单独设计权限边界和验收证据。
- 演练、模拟模型搭配真实 CLI、真实模型、回放四种来源分开写。测试和拍摄脚本中的有限样例决定不进入产品服务。
