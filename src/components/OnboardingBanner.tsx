import React from 'react';
import { useGameStore } from '../store/useGameStore';

const STEPS = [
  {
    step: 0,
    title: '步骤 1/4 · 开采铁矿',
    text: '选择底部「脉动采矿机」并建造在右侧高亮铁矿脉 (1,0) 上，或直接点击一键部署示范产线体验。',
    tool: 'miner' as const,
    cat: 'extract' as const,
  },
  {
    step: 1,
    title: '步骤 2/4 · 冶炼铁块',
    text: '在采矿机相邻空地 (1,-1) 建造「电弧熔炉」——相邻设备免传送带自动直连，也可按 B 拖拽铺带！',
    tool: 'smelter' as const,
    cat: 'production' as const,
  },
  {
    step: 2,
    title: '步骤 3/4 · 接入出货站',
    text: '建造「ERP 出货站台」或将铁块送入星港核心，交付首张新手订单 WO-001 赚取启动信用点 (CR)。',
    tool: 'dispatch_dock' as const,
    cat: 'logistics' as const,
  },
  {
    step: 3,
    title: '步骤 4/4 · 完成首单并扩地',
    text: '打开左侧「订单」面板交付 WO-001，攒够 CR 后点击外围锁区扇区标牌即可划拨更大工业园区！',
    tool: 'select' as const,
    cat: 'logistics' as const,
  },
];

export const OnboardingBanner: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setTool = useGameStore((s) => s.setTool);
  const setDockCategory = useGameStore((s) => s.setDockCategory);
  const toggleDrawer = useGameStore((s) => s.toggleDrawer);
  const applyDemoStarter = useGameStore((s) => s.applyDemoStarter);
  const dismissOnboarding = useGameStore((s) => s.dismissOnboarding);

  if (game.mode !== 'campaign' || game.onboardingStep >= 4) return null;

  const cur = STEPS[Math.min(game.onboardingStep, STEPS.length - 1)];

  return (
    <div className="ftue-banner" role="status">
      <span className="ftue-step-pill">{cur.title}</span>
      <span className="ftue-text">{cur.text}</span>
      <div className="ftue-actions">
        {cur.step < 3 ? (
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              setDockCategory(cur.cat);
              setTool(cur.tool);
            }}
          >
            选用建筑
          </button>
        ) : (
          <button className="btn btn-sm btn-primary" onClick={() => toggleDrawer('orders')}>
            打开订单
          </button>
        )}
        <button className="btn btn-sm" onClick={applyDemoStarter}>
          一键示范产线
        </button>
        <button className="btn btn-sm" onClick={dismissOnboarding} title="关闭新手引导">
          跳过
        </button>
      </div>
    </div>
  );
};
