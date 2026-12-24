<div align="center">

<img src="./docs/assets/hero-banner.jpg" alt="HeliosHex 主视觉图" width="100%" />

<br />
<br />

<img src="./docs/assets/logo.svg" alt="HeliosHex Logo" width="84" height="84" />

# HeliosHex · 星环工业

**基于戴森球工业链与有限六边形星球拓扑的极简策略工厂网页游戏**

*一分钟即可上手，每一步布局都值得深思熟虑。*

<p>
  <strong>简体中文</strong> &nbsp;|&nbsp; <a href="./README.en.md">English</a> &nbsp;|&nbsp; <a href="https://luyixs.github.io/helios-hex/"><strong>🚀 在线试玩 Demo</strong></a>
</p>

<p>
  <a href="https://luyixs.github.io/helios-hex/"><img src="https://img.shields.io/badge/在线试玩-GitHub_Pages-F59E0B?style=flat-square&logo=githubpages&logoColor=white" alt="在线试玩" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-38BDF8?style=flat-square&logo=open-source-initiative&logoColor=080D16" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/React-19-38BDF8?style=flat-square&logo=react&logoColor=080D16" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Canvas_2D-60_FPS-2DD4BF?style=flat-square" alt="Canvas 2D 60FPS" />
  <img src="https://img.shields.io/badge/Tests-Vitest_Passing-34D399?style=flat-square&logo=vitest&logoColor=080D16" alt="Vitest" />
</p>

<img src="./docs/assets/cute-dyson-drone-zh.gif" alt="小六角无人机运送太阳帆" width="600" />

</div>

---

## ✨ 项目简介

**HeliosHex（星环工业）** 融合了《戴森球计划》的工业成长闭环、极简网页工厂的低摩擦操作、Civ VI / Islanders 的六边形空间协同博弈、Slipways 的无交叉路径规划与 Mini Metro 的五声音阶触觉反馈。

我们刻意**砍掉了繁琐的手铺传送带和分拣器微操**，把全部可玩性聚焦在**有限六边形星球上的排兵布阵与拓扑取舍**：

> 把采矿机放到矿脉上、紧贴着放一座电弧熔炉，原料即刻自动流转；
> 用不可随意交叉的定向磁轨跨越裂谷，在增幅共振与热负荷散热间寻找平衡，开拓特化行星，亲手把恒星包裹在旋转的 3D 戴森壳层之中。

<div align="center">
  <img src="./docs/assets/gameplay-preview-v2.png" alt="HeliosHex 实机运行截图" width="92%" />
  <br />
  <sub>60 FPS 高清 Canvas 2D 实机画面 — 母星苍蓝摇篮示范产线、矿脉与配方微标、邻接光桥及实时遥测。</sub>
</div>

---

## 🧩 核心机制一览

<div align="center">
  <img src="./docs/assets/demo-hex-flow-zh.gif" alt="零传送带邻接流转与定向磁轨动画演示" width="720" />
</div>

<br />

<table>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/hex-grid.svg" width="44" alt="六边形邻接" /></td>
    <td>
      <strong>零传送带邻接直连 &amp; 智能配方推断</strong><br />
      相邻六边形建筑按需自动传输物料，彻底告别机械拉带；放置熔炉、制造台、化工与研究站时，会根据周边矿脉与产物<strong>自动推断默认配方</strong>。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/mag-rail.svg" width="44" alt="定向磁轨" /></td>
    <td>
      <strong>防交叉定向磁轨 &amp; 立体交枢纽</strong><br />
      跨格远程传输使用 BFS 自动寻找最短路线，默认<strong>不可交叉</strong>；如需跨线，必须建造占格且耗电的「<strong>磁轨立交枢纽</strong>」（单格最多 3 轨立体交叉）。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/thermal-beacon.svg" width="44" alt="热力与共振" /></td>
    <td>
      <strong>互相拉扯的四大空间博弈</strong><br />
      风力涡轮机紧贴摆放触发 <code>-25%</code> 尾流干扰；增幅共振塔为周围 6 格提供 <code>+50%</code> 加速，同时附加 <code>+1</code> 热负荷；热负荷 ≥ 3 将触发过热降速（<code>-30%</code>），需借水域（<code>-2</code>）或低温散热塔（<code>-2</code>，邻水增强至 <code>-3</code>）破局。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/dyson-sphere.svg" width="44" alt="戴森球" /></td>
    <td>
      <strong>三颗特化星球 &amp; 3D 戴森球建设</strong><br />
      从均衡母星「<strong>苍蓝摇篮</strong>」起步，解锁富钛高硅且无水域的「<strong>炽岩熔域</strong>」与半星永昼 2.0× 光照的「<strong>永昼观星台</strong>」，跨星调度物流、弹射太阳帆、发射运载火箭闭合永久戴森壳层。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/blueprint-puzzle.svg" width="44" alt="极限挑战" /></td>
    <td>
      <strong>4 关独立极限蓝图挑战</strong><br />
      在 19 格与 37 格微型星球上挑战紧凑布局极限（<em>微型蓝糖工坊</em>、<em>散热迷宫</em>、<em>磁轨立交术</em>、<em>迷你戴森阵</em>），争夺 S / A / B 评级，完全独立不覆盖主线存档。
    </td>
  </tr>
</table>

<div align="center">
  <img src="./docs/assets/synergy-mechanics-zh.gif" alt="三大空间协同机制动态图解" width="760" />
</div>

---

## 📦 内容规模与体验特性

| 模块 | v1.0 已实现内容 |
| :--- | :--- |
| **戴森球工业链** | **28 种物品**、**21 条整洁配比配方**、**五色科研矩阵**（蓝 / 红 / 黄 / 绿 / 白）+ 太阳帆与小型运载火箭 |
| **建筑与工具** | **18 种独立建筑** + 定向磁轨工具 + 裂谷地基重塑 + **拆除 100% 全额返还建材** |
| **科技与终局** | **8 项主线科技**（解锁星球、星际物流塔、戴森云/壳层与主脑奇点终局）+ **3 项无限重复强化科技** |
| **战术叠加层** | **4 种实时地图视图**：标准视图、电网覆盖视图、热负荷视图、瓶颈高亮视图 |
| **减负与长线** | 地图矿脉/配方微标、右下角实时地形遥测条、悬停预览 `+50%` / `-25%` / `过热警告`、一键部署示范产线、内置指南 (`?`)、本地自动存档 + JSON 备份、最长 **4 小时离线演进报告** |
| **视听手感** | 纯代码 **WebAudio 五声音阶合成器**（建造、弹射、科研和弦），支持一键静音 |

---

## 🎮 操作与快捷键

| 按键 / 手势 | 功能说明 |
| :--- | :--- |
| **左键点击** | 放置当前建筑 / 选中已有建筑打开右侧检查器 |
| **右键点击** | 取消当前工具，或在选择模式下**直接拆除**（100% 返还） |
| **拖拽 / `WASD` / 方向键** | 平移星球画布视野 |
| **鼠标滚轮** | 缩放视野 |
| **`Alt` + 左键** | 吸管取色（复制鼠标下方建筑类型） |
| **`1` – `5`** | 快速切换底部建造分类（采集 / 电力 / 生产 / 物流 / 戴森） |
| **`L`** | 切换定向磁轨连接工具 |
| **`X`** | 切换拆除模式 |
| **`T`** | 打开 / 关闭科技树 |
| **`Space`** | 暂停 / 恢复仿真 |
| **`Esc`** | 取消工具 / 关闭弹窗 / 取消选中 |

---

## 🚀 本地运行

需要 **Node.js 20+** 环境。

```bash
# 1. 克隆仓库
git clone https://github.com/luyixs/helios-hex.git
cd helios-hex

# 2. 安装依赖
npm install

# 3. 启动本地开发服务器
npm run dev
```

启动后在浏览器打开终端输出的本地地址（默认 `http://localhost:5173`）即可开始游玩。

### 常用脚本

```bash
npm run dev        # 启动 Vite 开发服务器
npm run typecheck  # 严格 TypeScript 类型检查
npm test           # 运行 Vitest 仿真内核单元测试
npm run build      # 类型检查并构建生产包
```

---

## 🏗️ 项目架构

```text
helios-hex/
├── docs/assets/          # 主视觉图、SVG Logo 与图标集、实机截图、动态 GIF 示例
├── public/               # 网站图标
└── src/
    ├── sim/              # 纯 TypeScript 确定性仿真内核（与 React/DOM 完全解耦）
    │   ├── types.ts      # 严格类型定义
    │   ├── hex.ts        # 尖顶六边形几何数学与防交叉 BFS 磁轨寻路
    │   ├── catalog.ts    # 28 物品、21 配方、18 建筑、科技树与智能配方推断
    │   ├── fields.ts     # 电网连通 BFS、热负荷图、协同倍率与悬停预览计算
    │   ├── planets.ts    # 三大主线星球与 4 张微型挑战地图生成器
    │   ├── engine.ts     # 10 Hz 固定步长引擎与离线收益演进器
    │   ├── actions.ts    # 纯状态操作与 100% 拆除返还不变量
    │   ├── storage.ts    # localStorage 本地持久化与 JSON 导入导出
    │   └── __tests__/    # Vitest 核心机制与完整闭环单元测试
    ├── canvas/           # 60 FPS 高清 HTML5 Canvas 渲染层
    │   ├── HexCanvas.tsx         # 六边形主画布、叠加层、流光粒子与发射轨迹
    │   ├── drawBuilding.ts       # 18 种建筑定制矢量图腾与动态动画
    │   └── DysonOrbitalCanvas.tsx# 3D 投影恒星、太阳帆环带与戴森壳层渲染
    ├── audio/synth.ts    # WebAudio 五声音阶程序化音效合成器
    ├── store/            # Zustand 状态桥接与零开销视觉粒子队列
    ├── components/       # 航天遥测风 HUD 与业务弹窗
    └── styles/theme.css  # 深空炭蓝 + 琥珀金纯 Vanilla CSS 设计系统
```

---

## 🗺️ 后续规划

- [ ] 区域框选蓝图复制粘贴 & 蓝图码分享
- [ ] 更多异星生态（冰巨星 / 中子星）与星际奇观
- [ ] 移动端触屏双指缩放与精简操作栏
- [ ] 自定义挑战地图编辑器

欢迎提 Issue、讨论数值与布局思路，或直接提交 Pull Request！

---

## 📄 开源协议

本项目基于 [MIT License](./LICENSE) 开源。Copyright © 2026 [luyixs](https://github.com/luyixs)。
