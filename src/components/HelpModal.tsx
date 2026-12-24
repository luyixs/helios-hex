import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function HelpModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-help" style={{ width: 'min(680px, 94vw)' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>星环工业 · 极简操作与空间博弈指南</h2>
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
              零传送带微操 · 一分钟上手 · 每一格摆放都有策略取舍
            </div>
          </div>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="challenge-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            <div className="kpi-box">
              <div style={{ fontWeight: 700, color: '#38BDF8', marginBottom: 4 }}>1. 邻接即连通（零传送带）</div>
              <div style={{ fontSize: 12, color: '#CBD5E1' }}>
                相邻六边形上的建筑会自动把产出送入需要的下游机器；放置熔炉、制造台、化工与研究站时会自动推断默认配方。
              </div>
            </div>
            <div className="kpi-box">
              <div style={{ fontWeight: 700, color: '#38BDF8', marginBottom: 4 }}>2. 定向磁轨与立交枢纽</div>
              <div style={{ fontSize: 12, color: '#CBD5E1' }}>
                按 <span className="mono">L</span> 依次点击两座建筑自动寻路铺设磁轨。磁轨默认<strong>不可交叉</strong>，需建「立交枢纽」才可最多 3 轨立体交叉。
              </div>
            </div>
            <div className="kpi-box">
              <div style={{ fontWeight: 700, color: '#F59E0B', marginBottom: 4 }}>3. 风电尾流 vs 地形加成</div>
              <div style={{ fontSize: 12, color: '#CBD5E1' }}>
                高风速带发电 +50%，但每紧贴 1 座风电触发 <strong>-25% 尾流衰减</strong>；赤道光照带给光伏/弹射器 +60%。
              </div>
            </div>
            <div className="kpi-box">
              <div style={{ fontWeight: 700, color: '#2DD4BF', marginBottom: 4 }}>4. 共振增幅与热负荷管理</div>
              <div style={{ fontSize: 12, color: '#CBD5E1' }}>
                共振塔给周围 6 格 <strong>+50% 速率</strong>但增加 +1 热负荷；热负荷 ≥ 3 触发过热（-30%），需借水域（-2）或低温散热塔（-2/-3）降温。
              </div>
            </div>
          </div>

          <div className="kpi-box">
            <div className="section-label">常用快捷键</div>
            <div className="stock-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px 16px' }}>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>1 – 5</span><span>切换底部建造分类</span></div>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>L</span><span>定向磁轨连接工具</span></div>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>X / 右键</span><span>拆除建筑或磁轨（100% 返还）</span></div>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>Alt + 左键</span><span>吸管复制建筑类型</span></div>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>T / Space</span><span>打开科技树 / 暂停恢复</span></div>
              <div className="mod-row"><span style={{ color: '#94A3B8' }}>WASD / 滚轮</span><span>平移与缩放星球画布</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
