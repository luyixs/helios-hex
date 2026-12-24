import React, { useEffect, useState } from 'react';
import { saveManager } from '../sim/storage';
import { useGameStore } from '../store/useGameStore';

function formatTime(ts: number | null): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export const StorageDrawer: React.FC = () => {
  const saveStatus = useGameStore((s) => s.saveStatus);
  const lastSavedAt = useGameStore((s) => s.lastSavedAt);
  const localSlots = useGameStore((s) => s.localSlots);
  const gistConfig = useGameStore((s) => s.gistConfig);
  const gistBusy = useGameStore((s) => s.gistBusy);

  const setActiveDrawer = useGameStore((s) => s.setActiveDrawer);
  const refreshLocalSlots = useGameStore((s) => s.refreshLocalSlots);
  const reclaimWriteLease = useGameStore((s) => s.reclaimWriteLease);
  const saveNow = useGameStore((s) => s.saveNow);
  const saveToManualSlot = useGameStore((s) => s.saveToManualSlot);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const deleteLocalSlot = useGameStore((s) => s.deleteLocalSlot);
  const exportSaveCode = useGameStore((s) => s.exportSaveCode);
  const importSaveCode = useGameStore((s) => s.importSaveCode);
  const updateGistConfig = useGameStore((s) => s.updateGistConfig);
  const uploadGistNow = useGameStore((s) => s.uploadGistNow);
  const downloadGistNow = useGameStore((s) => s.downloadGistNow);
  const newCampaignGame = useGameStore((s) => s.newCampaignGame);
  const notify = useGameStore((s) => s.notify);

  const [tab, setTab] = useState<'local' | 'gist' | 'adapters'>('local');
  const [importText, setImportText] = useState('');
  const [tokenInput, setTokenInput] = useState(gistConfig.token);
  const [gistIdInput, setGistIdInput] = useState(gistConfig.gistId);

  useEffect(() => {
    void refreshLocalSlots();
  }, [refreshLocalSlots]);

  useEffect(() => {
    setGistIdInput(gistConfig.gistId);
  }, [gistConfig.gistId]);

  const manualSlots = [1, 2, 3] as const;
  const snapshots = localSlots.filter((s) => s.isSnapshot || s.slotId.startsWith('snap_'));

  const handleCopyCode = async () => {
    const code = await exportSaveCode();
    try {
      await navigator.clipboard.writeText(code);
      notify(`已复制压缩存档码（${code.length} 字符，可直接跨设备粘贴）`, 'success');
    } catch {
      setImportText(code);
      notify('已将存档码填入下方输入框，请手动全选复制', 'info');
    }
  };

  const handleImportCode = async () => {
    const ok = await importSaveCode(importText);
    if (ok) setImportText('');
  };

  return (
    <section className="erp-drawer" aria-label="无感存储与云端同步">
      <div className="drawer-header">
        <div className="drawer-title">
          <span>💾 存储与云同步</span>
          <span className={`badge ${saveStatus === 'conflict' ? 'badge-red' : 'badge-green'}`}>
            {saveStatus === 'conflict' ? '多标签锁冲突' : '无感存储中'}
          </span>
        </div>
        <button className="icon-btn" onClick={() => setActiveDrawer('none')} title="收起抽屉">
          ✕
        </button>
      </div>

      <div className="drawer-tabs">
        <button
          className={`drawer-tab ${tab === 'local' ? 'active' : ''}`}
          onClick={() => setTab('local')}
        >
          方案 A · 本地无感
        </button>
        <button
          className={`drawer-tab ${tab === 'gist' ? 'active' : ''}`}
          onClick={() => setTab('gist')}
        >
          方案 B · Gist
        </button>
        <button
          className={`drawer-tab ${tab === 'adapters' ? 'active' : ''}`}
          onClick={() => setTab('adapters')}
        >
          C/D 扩展口
        </button>
      </div>

      <div className="drawer-body">
        {tab === 'local' && (
          <>
            <div className="erp-card">
              <div className="erp-card-head">
                <span className="erp-card-title">IndexedDB 自动主存档</span>
                <span className="mono erp-card-sub">上次: {formatTime(lastSavedAt)}</span>
              </div>
              <div className="erp-card-sub">
                每次建造、交付订单或切页时静默防抖写入本地 IndexedDB（带冗余校验备份与多标签页写入锁）。
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-sm btn-primary" onClick={() => void saveNow()}>
                  立即落盘
                </button>
                {saveStatus === 'conflict' && (
                  <button className="btn btn-sm btn-danger" onClick={reclaimWriteLease}>
                    接管写入锁
                  </button>
                )}
                <button
                  className="btn btn-sm"
                  onClick={() => {
                    if (window.confirm('开启全新主线？（旧进度会自动保留在回滚快照中）')) {
                      void newCampaignGame();
                    }
                  }}
                >
                  开启新档
                </button>
              </div>
            </div>

            {/* 3 Manual Slots */}
            <div className="erp-card">
              <div className="erp-card-title">3 个独立手动存档槽</div>
              {manualSlots.map((idx) => {
                const slotId = `slot_${idx}`;
                const meta = localSlots.find((s) => s.slotId === slotId);
                return (
                  <div
                    key={slotId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 8px',
                      borderRadius: 6,
                      background: 'var(--surface-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 12 }}>槽位 #{idx}</div>
                      <div className="erp-card-sub mono">
                        {meta
                          ? `${meta.credits} CR · ${meta.buildingCount} 建筑 · ${formatTime(meta.updatedAt)}`
                          : '空槽位'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => void saveToManualSlot(idx)}
                      >
                        存入
                      </button>
                      {meta && (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => void loadFromSlot(slotId)}
                        >
                          读取
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compressed Save Code */}
            <div className="erp-card">
              <div className="erp-card-head">
                <span className="erp-card-title">跨设备 Gzip 存档码</span>
                <button className="btn btn-sm btn-primary" onClick={() => void handleCopyCode()}>
                  一键复制存档码
                </button>
              </div>
              <textarea
                className="erp-textarea mono"
                rows={3}
                style={{ fontSize: 11 }}
                placeholder="在此粘贴 HHX2Z:... 压缩存档码或 JSON 存档..."
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
              <button
                className="btn btn-sm"
                disabled={!importText.trim()}
                onClick={() => void handleImportCode()}
              >
                校验并导入（覆盖前自动生成回滚快照）
              </button>
            </div>

            {/* Rollback Snapshots */}
            <div className="erp-card">
              <div className="erp-card-title">自动回滚快照 ({snapshots.length})</div>
              {snapshots.length === 0 ? (
                <div className="erp-card-sub">
                  每次导入存档、拉取云端或重置新档前，系统都会自动保留一份本地回滚快照，永防误操作。
                </div>
              ) : (
                snapshots.slice(0, 5).map((snap) => (
                  <div
                    key={snap.slotId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11.5,
                      padding: '4px 0',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{snap.label}</div>
                      <div className="erp-card-sub mono">
                        {formatTime(snap.updatedAt)} · {snap.credits} CR
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => void loadFromSlot(snap.slotId)}
                      >
                        恢复
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => void deleteLocalSlot(snap.slotId)}
                      >
                        删
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tab === 'gist' && (
          <div className="erp-card">
            <div className="erp-card-head">
              <span className="erp-card-title">GitHub Gist 私有云同步</span>
              <span className={`badge ${gistConfig.token ? 'badge-green' : 'badge-slate'}`}>
                {gistConfig.token ? '已配置 Token' : '未配置'}
              </span>
            </div>
            <div className="erp-card-sub">
              填入你个人 GitHub Personal Access Token（仅需勾选 <code>gist</code> 权限）。Token 仅保存在当前浏览器本地，直连 <code>api.github.com/gists</code>，零中转服务器！
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 11.5 }}>GitHub Token (gist scope)</span>
              <input
                type="password"
                className="erp-input mono"
                placeholder="ghp_... 或 github_pat_..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 11.5 }}>私有 Gist ID（首次上传留空自动创建）</span>
              <input
                className="erp-input mono"
                placeholder="例如 9f8a7b6c5d..."
                value={gistIdInput}
                onChange={(e) => setGistIdInput(e.target.value)}
              />
            </label>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-sm"
                onClick={() => {
                  updateGistConfig({ token: tokenInput.trim(), gistId: gistIdInput.trim() });
                  notify('已保存 GitHub Gist 配置至本地浏览器', 'success');
                }}
              >
                保存配置
              </button>
              <button
                className="btn btn-sm btn-primary"
                style={{ flex: 1 }}
                disabled={gistBusy || !tokenInput.trim()}
                onClick={() => {
                  updateGistConfig({ token: tokenInput.trim(), gistId: gistIdInput.trim() });
                  void uploadGistNow();
                }}
              >
                {gistBusy ? '同步中...' : '上传至私有 Gist'}
              </button>
            </div>

            <button
              className="btn btn-sm btn-success"
              disabled={gistBusy || !tokenInput.trim() || !gistIdInput.trim()}
              onClick={() => {
                updateGistConfig({ token: tokenInput.trim(), gistId: gistIdInput.trim() });
                void downloadGistNow();
              }}
            >
              从 Gist 拉取并覆盖（自动留本地回滚快照）
            </button>

            {gistConfig.lastSyncedAt && (
              <div className="erp-card-sub mono">
                最近云同步：{formatTime(gistConfig.lastSyncedAt)}（
                {gistConfig.lastSyncDirection === 'upload' ? '已上传' : '已拉取'}）
              </div>
            )}
          </div>
        )}

        {tab === 'adapters' && (
          <>
            <div className="erp-card-sub">
              本系统采用统一 <code>StorageProvider</code> 存储适配层，已完整实现方案 A/B，并为未来方案 C/D 预留标准接口：
            </div>
            {saveManager.getProviders().map((p) => (
              <div key={p.capabilities.id} className="erp-card" style={{ gap: 4 }}>
                <div className="erp-card-head">
                  <span className="erp-card-title">{p.capabilities.name}</span>
                  <span
                    className={`badge ${p.capabilities.available ? 'badge-green' : 'badge-slate'}`}
                  >
                    {p.capabilities.available ? '已启用' : '接口已预留'}
                  </span>
                </div>
                <div className="erp-card-sub">{p.capabilities.description}</div>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
};
