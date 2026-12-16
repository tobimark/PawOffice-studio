# PawOffice Studio · 潮汐工坊

独立项目，从 Artlab 第 07 版提取。后续开发只打开本目录。历史版本、原始评审录像、过去的 Claude 会话和用户数据留在 Artlab。无需启动或挂载 Artlab。

## 启动

- 双击 Workshop.html 离线演练，适合直接评审。按 1 回全景，空闲 5 秒后开始串门。按 J 跟拍，0 看阿卷，9 看墨菲，W 演示，3 进入中央投影台。
- npm run dev 启动本地演练服务，打开终端打印的地址。Ctrl+C 停止。
- 双击 Start-Workshop.cmd 或执行 npm start 接入本机 Claude Code。需要单独安装并配置 Claude Code，发起模型请求可能计费。每次会话由一个主代理派发原生子任务。样板处理灯阵设计，第一次批准发送委托，第二次批准保存结果。新工作室的状态独立存放在 src/.local。
- 换电脑时使用 Node.js 22.18 以上的 22 系列或 24 及以上版本，先执行 npm ci。浏览器测试需要 Chrome。

## 修改和检查

- src/client.js 和 src/room.js 负责交互和场景。src/engine 放渲染、场景设备和动画模块。src/lighting.json 包含灯光参数与着色器。
- src/assets 存放当前运行模型和 Blender 源文件。Aerial 飞艇只有 GLB。src/tools 下有阿卷、墨菲、工位等建模脚本。palette 中的三个参考网格供建模脚本取色和读取零件，不加载到场景。模型表在 src/page.mjs。
- src/server.mjs、host.mjs 和 team.mjs 负责本机服务、代理接入和会话。切勿提交凭据、会话和临时文件。
- npm run build 重新生成 Workshop.html 和 catalog.json。修改源码后重新构建，不直接编辑生成物。
- npm run verify 执行构建、单元测试、模型检查和浏览器回归。npm run test:session 验证本地演练的授权和复核流程，不请求真实模型。证据保存在 src/evidence，默认不纳入 Git。
- 许可和美术来源见 LICENSES.md。仅供本地使用，未附美术再分发许可。
