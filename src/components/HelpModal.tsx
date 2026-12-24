import React from 'react';
import { useGameStore } from '../store/useGameStore';

export const HelpModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const applyDemoStarter = useGameStore((s) => s.applyDemoStarter);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">📖 星环智造 v2.0 立体产线与 ERP 指南</div>
          <button className="icon-btn" onClick={() => setActiveModal('none')}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="erp-card">
              <div className="erp-card-title">1. 混合双层物流（零传送带 + L0/L1 立体桥）</div>
              <div className="erp-card-sub">
                • <strong>紧贴直连</strong>：L0 地面相邻的矿机、熔炉、制造台自动互相传料，上手零门槛。<br />
                • <strong>拖拽传送带 (B)</strong>：按住左键拖拽即可连续铺设六边形传送带。<br />
                • <strong>L1 高架立交 (Q/E)</strong>：建造「垂直升降梯」将物料升至 L1 高架层，L1 高架带可直接飞越水域、裂谷与地面厂房，再用降落升降梯送入「ERP 出货站台」！
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-title">2. ERP 订单、扇区扩地与品控</div>
              <div className="erp-card-sub">
                • 交付客户订单赚取工业信用点 (CR)，点击外围锁区标牌即可划拨 6 大特色外围工业园区（主星共 331 格）。<br />
                • 经营策略向节奏：急单缺料可使用「应急空运」救场，高品控订单建造「QMS 质检站」即可将良率提至 99%。<br />
                • 使用「原地升阶 (U)」直接将矿机/熔炉/制造台/传送带升级至 Mk.II/III，不拆产线直接提速。
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-title">3. 常用快捷键</div>
              <div className="erp-card-sub mono">
                V：2D / 2.5D 立体视图切换<br />
                Q / E：切换 L0 地面 / L1 高架层<br />
                B：传送带工具 · R：旋转单格方向<br />
                U：原地升阶 · X：拆除 (100%返还)<br />
                O / W / F：订单 / WMS仓储 / BOM配方<br />
                Tab：一键收起/展开全部侧栏与底座<br />
                Space：暂停/继续 · Alt+点击：吸管复制
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-title">4. 无感存储与 GitHub Gist 云同步</div>
              <div className="erp-card-sub">
                • 方案 A：IndexedDB 静默防抖自动保存 + 3 手动槽位 + 导入前回滚快照 + 多标签页写入锁 + 一键 Gzip 存档码。<br />
                • 方案 B：左侧「存档」抽屉可配置个人 GitHub Token（仅需 gist 权限），一键同步至你的私有 Gist。<br />
                • 方案 C/D：已预留统一 StorageProvider 扩展接口。
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                applyDemoStarter();
                setActiveModal('none');
              }}
            >
              一键部署 L1 跨湖立体示范产线
            </button>
            <button className="btn" onClick={() => setActiveModal('none')}>
              关闭指南
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
