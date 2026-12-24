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

## ✨ 项目简介（v2.1 智造中枢 & 专属 ERP/MES 全屏页面）

**HeliosHex（星环智造 ERP）** 融合了《戴森球计划》的工业成长闭环、**真实智能工厂级别的独立 ERP/MES 智造指挥中心**、**2D ↔ 2.5D 立体六边形星球**与**双层立体传送带（L0 地面 + L1 高架）**：

> 在 **🏭 工厂拓扑车间** 搭建紧贴直连与 L1 跨湖高架产线，按 **`M`** 一键切入 **🖥️ 独立全屏 ERP/MES 中心**——通过实时 **OEE 综合效率驾驶舱、MRP 物料齐套预测、订单驱动产线技改、全线一键升阶、部门工单审批与 QMS 设备台账** 真正把产线管起来，最终点燃 3D 戴森球！
>
> 🎬 **宣传视频导演脚本与概念素材包**：[`docs/promo/TRAILER_SCRIPT.md`](./docs/promo/TRAILER_SCRIPT.md)（含 90 秒旗舰片 + 30 秒高燃短视频脚本、3 张 16:9 概念关键帧与 v2.1→v4.0 宏大远景路线图）

<div align="center">
  <img src="./docs/assets/gameplay-preview-v4.png" alt="HeliosHex v2.1 2.5D 车间与 29 种矢量物资图标" width="94%" />
  <br />
  <sub>🏭 工厂拓扑视图 — 2.5D 立体六边形主星、L1 高架传送带跨湖直送、29 种高辨识度工业物资矢量图标与可收束建造底座。</sub>
  <br /><br />
  <img src="./docs/assets/erp-mes-portal-v21.png" alt="HeliosHex v2.1 独立全屏 ERP/MES 智造指挥中心" width="94%" />
  <br />
  <sub>🖥️ 独立全屏 ERP / MES 智造指挥中心（快捷键 <code>M</code>）— 实时 OEE 稼动率驾驶舱、企业成长阶梯、订单驱动技改指令与部门待办工单。</sub>
</div>

---

## 🧩 v2.0 核心机制一览

<div align="center">
  <img src="./docs/assets/demo-hex-flow-zh.gif" alt="零传送带邻接流转与立体物流演示" width="720" />
</div>

<br />

<table>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/hex-grid.svg" width="44" alt="2D/2.5D与双层物流" /></td>
    <td>
      <strong>2D ↔ 2.5D 平滑切换 &amp; L0/L1 立体传送带</strong><br />
      保留紧贴免传送带直连的零门槛上手体验，同时新增<strong>左键拖拽连续铺带 (B)</strong>、<strong>垂直升降梯</strong>、<strong>分流器 / 合流器</strong>与<strong>原地升阶 (Mk.I→III)</strong>；按 <code>Q/E</code> 切换 <strong>L1 高架层</strong>可直接飞越湖泊、裂谷与地面厂房。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/mag-rail.svg" width="44" alt="ERP与BOM" /></td>
    <td>
      <strong>现代浅色 ERP / MES 工作台 &amp; 内置 BOM 计算器</strong><br />
      全浅色高对比工业界面（支持一键切换深色），左侧 52px 导航轨驱动单抽屉交互，按 <code>Tab</code> 一键收起全部侧栏与底座；内置<strong>客户销售订单（经营策略向 + 应急空运）</strong>、<strong>WMS 安全库存警报</strong>与<strong>多级树状 BOM 配方计算器</strong>。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/thermal-beacon.svg" width="44" alt="331格大主星与空间博弈" /></td>
    <td>
      <strong>331 格可拓展大主星 &amp; 27 种特色工业建筑</strong><br />
      主星扩容至半径 10（331 格），起手 61 格核心园区 + <strong>6 大可购买外围特色扇区</strong>（赤道光伏带、北湖化工湾区、深谷地热带、稀矿深勘特区等）；新增柔性制造单元、QMS 质检站、TPM 维保站、裂谷地热电站、储能电池簇、高压变电站等 27 种建筑。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/dyson-sphere.svg" width="44" alt="戴森球" /></td>
    <td>
      <strong>三颗特化星球 &amp; 3D 戴森球建设</strong><br />
      从均衡母星「<strong>苍蓝摇篮</strong>」起步，解锁富钛高硅的「<strong>炽岩熔域</strong>」与半星永昼 2.0× 光照的「<strong>永昼观星台</strong>」，跨星调度物流、弹射太阳帆、发射运载火箭闭合永久戴森壳层。
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/blueprint-puzzle.svg" width="44" alt="无感存储与Gist" /></td>
    <td>
      <strong>无感本地存储（方案 A）+ GitHub Gist 私有云（方案 B）</strong><br />
      异步防抖 <strong>IndexedDB</strong> 静默保存 + 3 手动槽位 + 导入前回滚快照 + 多标签页写入锁 + 一键 Gzip 存档码；可选填个人 GitHub Token 直连个人私有 Gist 云同步，并已预留方案 C（Serverless）/ 方案 D（自托管数据库）标准 <code>StorageProvider</code> 接口。
    </td>
  </tr>
</table>

<div align="center">
  <img src="./docs/assets/synergy-mechanics-zh.gif" alt="三大空间协同机制动态图解" width="760" />
</div>

---

## 📦 内容规模与体验特性

| 模块 | v2.0 已实现内容 |
| :--- | :--- |
| **立体工业链** | **29 种物品**、**22 条整洁配比配方**、**五色科研矩阵** + 太阳帆与运载火箭，支持 **L0 地面 + L1 高架** 双层物流 |
| **建筑与升阶** | **27 种独立建筑**（含升降梯、分流/合流器、出货站、柔性单元、质检/维保站、地热、储能、变电站）+ **Mk.I→III 原地升阶** + **100% 拆除返还** |
| **ERP / MES 系统** | **客户订单驱动**（新手首单/标准长单/加急快单/高品控单 + 应急空运）、**331 格 7 扇区扩地**、**WMS 安全库存警戒**、**多级 BOM 树与地图定位** |
| **视图与交互** | **2D / 2.5D 平滑切换**、**浅色 ERP / 深色双主题**、**全部侧栏与底座 100% 可收束 (`Tab`)**、4 种战术叠加层、交互式新手引导 |
| **无感存储与同步** | **方案 A**（IndexedDB 无感防抖 + 3 槽位 + 自动回滚快照 + BroadcastChannel 多标签锁 + Gzip 存档码）+ **方案 B**（GitHub Gist 私有云）+ **方案 C/D 预留接口** |
| **视听手感** | 纯代码 **WebAudio 五声音阶合成器**（建造、弹射、科研和弦），支持一键静音与最长 **4 小时离线演进** |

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
