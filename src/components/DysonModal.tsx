import React from 'react';
import { DysonOrbitalCanvas } from '../canvas/DysonOrbitalCanvas';
import { useGameStore } from '../store/useGameStore';

export const DysonModal: React.FC = () => {
  useGameStore((s) => s.tickVersion);
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const { dyson } = game;

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="modal-title">☀️ 戴森球轨道遥测 · Dyson Megastructure</div>
            <div className="erp-card-sub">
              发射太阳帆构建戴森云，发射运载火箭闭合永久戴森壳层（50 枚完成 100%）
            </div>
          </div>
          <button className="icon-btn" onClick={() => setActiveModal('none')}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'stretch' }}>
            <div
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                background: '#090E17',
                border: '1px solid var(--border-strong)',
                minHeight: 280,
                display: 'flex',
              }}
            >
              <DysonOrbitalCanvas />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'space-between' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="erp-card">
                  <span className="erp-card-sub">总辐射功率</span>
                  <strong className="mono" style={{ fontSize: 18, color: 'var(--accent-warning)' }}>
                    {dyson.totalPowerMW.toFixed(1)} MW
                  </strong>
                </div>
                <div className="erp-card">
                  <span className="erp-card-sub">壳层闭合度</span>
                  <strong className="mono" style={{ fontSize: 18, color: 'var(--accent-primary)' }}>
                    {(dyson.shellProgress * 100).toFixed(1)}%
                  </strong>
                </div>
                <div className="erp-card">
                  <span className="erp-card-sub">在轨太阳帆</span>
                  <strong className="mono" style={{ fontSize: 16 }}>
                    {dyson.sailsInOrbit}
                  </strong>
                </div>
                <div className="erp-card">
                  <span className="erp-card-sub">已发射火箭</span>
                  <strong className="mono" style={{ fontSize: 16 }}>
                    {dyson.rocketsLaunched} / 50
                  </strong>
                </div>
                <div className="erp-card">
                  <span className="erp-card-sub">戴森云发电</span>
                  <strong className="mono">{dyson.sailPowerMW.toFixed(1)} MW</strong>
                </div>
                <div className="erp-card">
                  <span className="erp-card-sub">射线接收负载</span>
                  <strong className="mono">{dyson.drawnPowerMW.toFixed(1)} MW</strong>
                </div>
              </div>

              <div className="erp-card">
                <div className="erp-card-head">
                  <span className="erp-card-title">主脑奇点终局进度</span>
                  <span className="mono erp-card-sub">
                    {Math.min(100, Math.round((dyson.totalPowerMW / 500) * 100))}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${dyson.totalPowerMW >= 500 ? 'green' : 'amber'}`}
                    style={{ width: `${Math.min(100, (dyson.totalPowerMW / 500) * 100)}%` }}
                  />
                </div>
                <div className="erp-card-sub">
                  当戴森总辐射 ≥ 500 MW 时解锁终极「主脑奇点」科技，开启宇宙白矩阵量产！
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
