import { X } from 'lucide-react';
import { DysonOrbitalCanvas } from '../canvas/DysonOrbitalCanvas';
import { useGameStore } from '../store/useGameStore';

export function DysonModal() {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const { dyson } = game;

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-dyson" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>戴森球轨道遥测 · Dyson Megastructure</h2>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
              发射太阳帆构建环带戴森云，发射运载火箭闭合永久戴森壳层（50 枚完成 100%）
            </div>
          </div>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="dyson-layout">
            <div className="dyson-stage">
              <DysonOrbitalCanvas />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'space-between' }}>
              <div className="kpi-grid">
                <div className="kpi-box">
                  <div className="kpi-label">总辐射功率</div>
                  <div className="kpi-val" style={{ color: '#FBBF24' }}>
                    {dyson.totalPowerMW.toFixed(1)} <span style={{ fontSize: 12 }}>MW</span>
                  </div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">壳层闭合度</div>
                  <div className="kpi-val" style={{ color: '#38BDF8' }}>
                    {(dyson.shellProgress * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">在轨太阳帆</div>
                  <div className="kpi-val">{dyson.sailsInOrbit}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">已发射火箭</div>
                  <div className="kpi-val">{dyson.rocketsLaunched}</div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">戴森云发电</div>
                  <div className="kpi-val" style={{ fontSize: 16, color: '#FDE047' }}>
                    {dyson.sailPowerMW.toFixed(1)} MW
                  </div>
                </div>
                <div className="kpi-box">
                  <div className="kpi-label">当前接收负载</div>
                  <div className="kpi-val" style={{ fontSize: 16, color: '#2DD4BF' }}>
                    {dyson.drawnPowerMW.toFixed(1)} MW
                  </div>
                </div>
              </div>

              <div className="kpi-box">
                <div className="kpi-label" style={{ marginBottom: 6 }}>
                  主脑奇点 · 终局进度
                </div>
                <div className="power-bar-track" style={{ width: '100%', height: 10 }}>
                  <div
                    className="power-bar-fill"
                    style={{
                      width: `${Math.min(100, (dyson.totalPowerMW / 500) * 100)}%`,
                      backgroundColor: dyson.totalPowerMW >= 500 ? '#2DD4BF' : '#F59E0B',
                    }}
                  />
                </div>
                <div className="mod-row mono" style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>
                  <span>{dyson.totalPowerMW.toFixed(0)} / 500 MW</span>
                  <span>{game.victoryAchieved ? '已达成主线胜利' : '需 500 MW + 40 白糖'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
