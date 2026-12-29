# 雾港工作室 · 制作来源与许可记录

本目录用于 PawOffice 的本地美术评审。保留用户提供的 Dot 附件和项目既有资产的来源。附件中未见单独的美术再分发许可，软件的 MIT 许可不覆盖这些美术文件。对外发布前需由权利方确认。当前没有上传或对外发布。

| 实际使用 | 源文件、变更与范围 |
| --- | --- |
| 资产与光照起点 | Windpost A1 的用户提供素材，经上一版发行页提取 Pip、Aerial、天空、像素处理源和基础灯光系数。没有引入原站厅 Pier。运行时重新布光，替换外景，保留低模飞艇。 |
| 四位成员 | 米卡、巡线型、夜频、梭蟹 的 GLB 和来源见角色库。保留原始文件。基于既有表演重排视线、步点、手势和解算目标。 |
| 小旋 · 仅图鉴 | 造型与动作参考用户提供的《嵌入式视频(6).mp4》。用仓库中的 Blender 工具重建机体、双叶桨、机械爪和螺栓。面罩、点阵眼、动作控制和试听音在本地制作。离线页没有嵌入参考视频。 |
| 15 至 24 号角色实验 · 已弃用 | 盐叔、柚子、小芯、锦灯、云帆、岩卷、链斗、霓光、苔豆和星晷的网格、顶点色、道具与动作均在本仓库制作。造型脚本为 `archive/studies-15-24/src/tools/` 下的 sailors、tide、dock、garden。试听复用工坊已有设备和天气音效，调整播放速度。 |
| 眠珠 · 仅图鉴 | 人体取自 Blender Studio [Human Base Meshes v1.4.1](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) 的 [Julien Kaspar 风格化男性基模](https://commons.wikimedia.org/wiki/Category:Human_Base_Meshes_(Blender))（CC0）。`src/tools/palette/PearlBase.blend` 只保留 `GEO-body_male_stylized` 的顶点和面。项目内重新塑形、闭眼、摆姿并绘制顶点色，舱体、接管、气泡、脑电显示和音色为本地制作。 |
| 复用设备 | Workshop 的咖啡桌、杯子、夹心饼干、墙屏及 Rivet 的机械鸟，GLB 沿用上一版资产。六轴运动链保留原关节定义。本地修改版的控制、材质、声音和场景代码见 src。 |
| 本轮 Blender 文件 | Deck、Bank、Lamps、Workcells、Swell 在本目录中为本项目制作。Belt 基于项目已有传送带，改为制版线、开关和晶片。对应的导出和制作脚本在 assets 和 tools。 |
| 画面与声音 | 城市、光场、材质、工作台图样、图标和片头图形均由本地模型或代码生成。音乐、环境、角色和设备音色经 Web Audio 合成。没有加入网络音频、外部贴图、字体文件或生成概念图。界面使用系统字体。 |
| 软件 | Three.js 0.187.0 和 Addons 使用 [Three.js MIT 许可](https://github.com/mrdoob/three.js/blob/r187/LICENSE)。发行页含 three.js authors 与原文件随附的 Arjun Barrett MIT 许可全文。Playwright 1.64.1 通过 npm 安装，按 Apache-2.0 许可使用。在线网页预览与验证通过它启动本机 Chrome。发行页不捆绑 Playwright、Chrome、Blender、Rolldown 或 FFmpeg 的可执行文件。 |

沿用以上制作来源。当前机体与工位详见 catalog.json，现行甲板为 Gallery。

P1 的信标灯塔、逐拍比对、改动预览、皮普导航图标和工位信号均为本仓库的代码绘制或动画，使用 07 的 GLB。坩埚当前运行机体是 Kiln，墨菲是 Morph，阿卷是 Octo，墨斗是 Nib。24 个运行网格中除 Aerial 外均保留同名 Blender 源文件。`src/tools/palette` 中的三个参考网格只供建模脚本使用。

运行页包含 Zod 4.6.7，构建时从安装包的 LICENSE 原样附上 MIT 声明。Claude Code 由使用者另行安装和配置。离线文件不包含 CLI、服务凭据、原生会话或评审回放。

技术参考采用 Three.js 的[混合显示](https://threejs.org/examples/#css3d_mixed)、[蒙皮与形态键](https://threejs.org/examples/#webgl_animation_skinning_morph)、[运动学](https://threejs.org/examples/#webgl_loader_collada_kinematics)、[环境光与 glTF](https://threejs.org/examples/#webgl_loader_gltf)及[桌面小物](https://threejs.org/examples/#webgl_loader_gltf_compressed)。没有复制其模型。空间气氛参考 William Gibson《神经漫游者》的[出版社试读](https://prhinternationalsales.com/book/?isbn=9780441007462)，未使用书中角色、文本或场景复刻。

REQ-01 审批工单使用思源黑体 CN Medium 和 IBM Plex Mono Medium 的 WOFF2 子集，分别重命名为 OrderHan 和 OrderMono。两者均按 SIL OFL 1.1 使用，版权及许可见 [思源黑体](src/assets/order/SourceHanSans-LICENSE.txt) 和 [IBM Plex Mono](src/assets/order/Plex-LICENSE.txt)。
