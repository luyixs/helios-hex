import { useState } from 'react';
import { Download, RotateCcw, Save, Upload, X } from 'lucide-react';
import { exportSaveJson } from '../sim/storage';
import { useGameStore } from '../store/useGameStore';

export function SaveModal() {
  const game = useGameStore((s) => s.game);
  const saveNow = useGameStore((s) => s.saveNow);
  const importCampaignJson = useGameStore((s) => s.importCampaignJson);
  const newCampaignGame = useGameStore((s) => s.newCampaignGame);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDownload = () => {
    const json = exportSaveJson(game);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dyson-hex-save-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal('none')}>
      <div className="modal-window" id="modal-save" style={{ width: 'min(540px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>存档与数据管理</h2>
          <button id="btn-close-modal" className="icon-btn" onClick={() => setActiveModal('none')}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button className="action-btn primary" onClick={saveNow}>
              <Save size={14} />
              立即保存本地
            </button>
            <button className="action-btn" onClick={handleDownload}>
              <Download size={14} />
              导出 JSON 备份
            </button>
          </div>

          <div className="kpi-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="section-label" style={{ marginBottom: 0 }}>
              导入 JSON 存档
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="在此粘贴导出的 JSON 存档内容..."
              rows={4}
              style={{
                width: '100%',
                background: '#080D16',
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: 6,
                padding: 8,
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
                resize: 'vertical',
              }}
            />
            <button
              className="action-btn"
              disabled={!importText.trim()}
              onClick={() => importCampaignJson(importText)}
            >
              <Upload size={14} />
              验证并覆盖导入
            </button>
          </div>

          <div className="kpi-box">
            {!confirmReset ? (
              <button className="action-btn danger" onClick={() => setConfirmReset(true)}>
                <RotateCcw size={14} />
                重新开始新存档
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="action-btn danger" onClick={newCampaignGame}>
                  确认清空并重置
                </button>
                <button className="action-btn" onClick={() => setConfirmReset(false)}>
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
