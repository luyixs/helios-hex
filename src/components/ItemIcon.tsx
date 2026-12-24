import React from 'react';
import { ITEMS } from '../sim/catalog';
import type { ItemId } from '../sim/types';

interface ItemIconProps {
  item: ItemId;
  size?: number;
  className?: string;
}

/**
 * High-contrast, silhouette-distinct custom SVG icons for all 29 HeliosHex items.
 * Engineered to stay crystal-clear from 14px inline chips up to 36px ERP cards on both Light & Dark themes.
 */
export const ItemIcon: React.FC<ItemIconProps> = ({ item, size = 18, className }) => {
  const def = ITEMS[item];
  const color = def?.color ?? '#64748B';

  const renderGlyph = () => {
    switch (item) {
      // --- RAW ORES (Faceted rocks / veins / droplet) ---
      case 'iron_ore':
        return (
          <>
            <polygon points="12,3 20,8 19,17 11,21 4,16 5,7" fill="#64748B" stroke="#334155" strokeWidth="1.4" />
            <polygon points="12,3 17,9 12,13 6,8" fill="#94A3B8" />
            <polygon points="12,13 19,17 11,21 8,15" fill="#475569" />
            <circle cx="15" cy="11" r="1.4" fill="#CBD5E1" />
          </>
        );
      case 'copper_ore':
        return (
          <>
            <polygon points="11,3 20,7 19,17 12,21 4,15 5,7" fill="#EA580C" stroke="#9A3412" strokeWidth="1.4" />
            <polygon points="11,3 17,8 11,12 6,8" fill="#FB923C" />
            <polygon points="11,12 19,17 12,21 7,15" fill="#C2410C" />
            <path d="M13 8 L16 12 L13 14" stroke="#FED7AA" strokeWidth="1.4" fill="none" />
          </>
        );
      case 'coal':
        return (
          <>
            <polygon points="8,4 17,5 21,12 16,20 7,19 3,11" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
            <polygon points="8,4 16,7 12,12 5,10" fill="#475569" />
            <path d="M9 13 L15 16 M12 8 L17 12" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
          </>
        );
      case 'stone':
        return (
          <>
            <polygon points="5,8 12,4 20,9 18,18 9,20 4,15" fill="#A8A29E" stroke="#57534E" strokeWidth="1.4" />
            <polygon points="5,8 12,4 15,11 7,13" fill="#D6D3D1" />
            <path d="M9 15 L16 14" stroke="#78716C" strokeWidth="1.3" strokeLinecap="round" />
          </>
        );
      case 'crude_oil':
        return (
          <>
            <path
              d="M12 3 C12 3 19 10.5 19 15 C19 18.8 15.9 21.2 12 21.2 C8.1 21.2 5 18.8 5 15 C5 10.5 12 3 12 3 Z"
              fill="#1E1B4B"
              stroke="#4338CA"
              strokeWidth="1.4"
            />
            <path d="M9.5 14.5 C9.5 16.4 10.8 17.8 12.6 18" stroke="#818CF8" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </>
        );
      case 'silicon_ore':
        return (
          <>
            <polygon points="12,2.5 16.5,9 14.5,20 9.5,20 7.5,9" fill="#0284C7" stroke="#0369A1" strokeWidth="1.3" />
            <polygon points="16.5,9 21,12 18.5,20 14.5,20" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
            <polygon points="7.5,9 3,13 6,20 9.5,20" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.2" />
            <polygon points="12,2.5 14.5,9 12,13 9.5,9" fill="#BAE6FD" />
          </>
        );
      case 'titanium_ore':
        return (
          <>
            <polygon points="12,3 20,7.5 18.5,17.5 12,21 5.5,17.5 4,7.5" fill="#7C3AED" stroke="#5B21B6" strokeWidth="1.4" />
            <polygon points="12,3 18,8 12,12 6,8" fill="#C4B5FD" />
            <polygon points="12,12 18.5,17.5 12,21" fill="#6D28D9" />
          </>
        );

      // --- PROCESSED MATERIALS (Isometric ingots, rods, wafers, plates) ---
      case 'iron_ingot':
        return (
          <>
            <polygon points="4,13 13,7 20,10 11,16" fill="#CBD5E1" stroke="#475569" strokeWidth="1.3" />
            <polygon points="4,13 11,16 11,19.5 4,16.5" fill="#64748B" stroke="#475569" strokeWidth="1.3" />
            <polygon points="11,16 20,10 20,13.5 11,19.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.3" />
          </>
        );
      case 'copper_ingot':
        return (
          <>
            <polygon points="4,13 13,7 20,10 11,16" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
            <polygon points="4,13 11,16 11,19.5 4,16.5" fill="#C2410C" stroke="#9A3412" strokeWidth="1.3" />
            <polygon points="11,16 20,10 20,13.5 11,19.5" fill="#EA580C" stroke="#9A3412" strokeWidth="1.3" />
          </>
        );
      case 'magnet':
        return (
          <>
            <path
              d="M6 5 V13 C6 16.5 8.7 19 12 19 C15.3 19 18 16.5 18 13 V5"
              fill="none"
              stroke="#DC2626"
              strokeWidth="4.2"
              strokeLinecap="butt"
            />
            <rect x="3.9" y="4.5" width="4.2" height="3.6" fill="#E2E8F0" stroke="#475569" strokeWidth="0.9" />
            <rect x="15.9" y="4.5" width="4.2" height="3.6" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="0.9" />
          </>
        );
      case 'graphite':
        return (
          <>
            <polygon points="12,3.5 18.5,7.2 18.5,14.8 12,18.5 5.5,14.8 5.5,7.2" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
            <polygon points="12,6.8 15.8,9 15.8,13.2 12,15.4 8.2,13.2 8.2,9" fill="#64748B" />
            <line x1="12" y1="3.5" x2="12" y2="18.5" stroke="#94A3B8" strokeWidth="1" opacity="0.55" />
          </>
        );
      case 'glass':
        return (
          <>
            <rect x="4" y="4" width="16" height="16" rx="2.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
            <line x1="7.5" y1="15.5" x2="15.5" y2="7.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="12" y1="16.5" x2="16.5" y2="12" stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case 'silicon_ingot':
        return (
          <>
            <circle cx="12" cy="12" r="8.5" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1.4" />
            <circle cx="12" cy="12" r="6" fill="#38BDF8" opacity="0.35" />
            <path d="M6 12 H18 M12 6 V18 M8 8 H16 M8 16 H16" stroke="#BAE6FD" strokeWidth="1" />
          </>
        );
      case 'titanium_ingot':
        return (
          <>
            <polygon points="4,13 13,6.5 20,9.5 11,16" fill="#DDD6FE" stroke="#5B21B6" strokeWidth="1.3" />
            <polygon points="4,13 11,16 11,19.5 4,16.5" fill="#6D28D9" stroke="#5B21B6" strokeWidth="1.3" />
            <polygon points="11,16 20,9.5 20,13 11,19.5" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="1.3" />
          </>
        );

      // --- COMPONENTS (Distinct mechanical / electronic silhouettes) ---
      case 'gear':
        return (
          <>
            <g fill="#475569" stroke="#1E293B" strokeWidth="1.1">
              <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" />
              <rect x="2.5" y="10.2" width="19" height="3.6" rx="1" />
              <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" transform="rotate(45 12 12)" />
              <rect x="10.2" y="2.5" width="3.6" height="19" rx="1" transform="rotate(-45 12 12)" />
            </g>
            <circle cx="12" cy="12" r="6.2" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.3" />
            <circle cx="12" cy="12" r="2.7" fill="#F8FAFC" stroke="#334155" strokeWidth="1.2" />
          </>
        );
      case 'circuit':
        return (
          <>
            <rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="#059669" stroke="#065F46" strokeWidth="1.4" />
            <path d="M6.5 8 H10 V11 H14 M6.5 15 H11 V13 H17.5 M14 8 H17.5" stroke="#A7F3D0" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="#1E293B" stroke="#FBBF24" strokeWidth="0.9" />
            <circle cx="6.5" cy="8" r="1.1" fill="#FDE047" />
            <circle cx="17.5" cy="15" r="1.1" fill="#FDE047" />
          </>
        );
      case 'coil':
        return (
          <>
            <ellipse cx="12" cy="12" rx="7.5" ry="7.5" fill="none" stroke="#B45309" strokeWidth="3.2" />
            <ellipse cx="12" cy="12" rx="7.5" ry="7.5" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="3 2" />
            <circle cx="12" cy="12" r="3.2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.3" />
          </>
        );
      case 'hydrogen':
        return (
          <>
            <circle cx="12" cy="12" r="8.2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3.4" fill="#0EA5E9" />
            <ellipse cx="12" cy="12" rx="7.6" ry="3.2" fill="none" stroke="#0284C7" strokeWidth="1.1" transform="rotate(-30 12 12)" />
            <circle cx="17.5" cy="8.5" r="1.5" fill="#2563EB" />
          </>
        );
      case 'graphene':
        return (
          <>
            <polygon points="8.5,5 12,7 12,11 8.5,13 5,11 5,7" fill="#0D9488" fillOpacity="0.35" stroke="#0F766E" strokeWidth="1.4" />
            <polygon points="15.5,5 19,7 19,11 15.5,13 12,11 12,7" fill="#14B8A6" fillOpacity="0.45" stroke="#0F766E" strokeWidth="1.4" />
            <polygon points="12,11 15.5,13 15.5,17 12,19 8.5,17 8.5,13" fill="#2DD4BF" fillOpacity="0.55" stroke="#0F766E" strokeWidth="1.4" />
          </>
        );
      case 'processor':
        return (
          <>
            <g stroke="#D97706" strokeWidth="1.5" strokeLinecap="round">
              <path d="M8 3 V5.5 M12 3 V5.5 M16 3 V5.5 M8 18.5 V21 M12 18.5 V21 M16 18.5 V21" />
              <path d="M3 8 H5.5 M3 12 H5.5 M3 16 H5.5 M18.5 8 H21 M18.5 12 H21 M18.5 16 H21" />
            </g>
            <rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="#1E293B" stroke="#475569" strokeWidth="1.3" />
            <rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="#2563EB" stroke="#93C5FD" strokeWidth="1" />
            <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'titanium_alloy':
        return (
          <>
            <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#4338CA" stroke="#312E81" strokeWidth="1.4" />
            <polygon points="12,6 17,9 17,15 12,18 7,15 7,9" fill="#818CF8" stroke="#E0E7FF" strokeWidth="1.1" />
            <line x1="7" y1="9" x2="17" y2="15" stroke="#FFFFFF" strokeWidth="1.4" />
          </>
        );
      case 'antimatter':
        return (
          <>
            <circle cx="12" cy="12" r="8.5" fill="#1E1B4B" stroke="#7C3AED" strokeWidth="1.5" />
            <ellipse cx="12" cy="12" rx="7.5" ry="3.2" fill="none" stroke="#C084FC" strokeWidth="1.3" transform="rotate(40 12 12)" />
            <ellipse cx="12" cy="12" rx="7.5" ry="3.2" fill="none" stroke="#38BDF8" strokeWidth="1.3" transform="rotate(-40 12 12)" />
            <circle cx="12" cy="12" r="2.8" fill="#F8FAFC" />
          </>
        );

      // --- 5 COLOR SCIENCE MATRICES (Crisp isometric glowing data cubes!) ---
      case 'blue_matrix':
      case 'red_matrix':
      case 'yellow_matrix':
      case 'green_matrix':
      case 'white_matrix': {
        const palettes: Record<string, { top: string; left: string; right: string; stroke: string; core: string }> = {
          blue_matrix: { top: '#60A5FA', left: '#2563EB', right: '#1D4ED8', stroke: '#1E3A8A', core: '#EFF6FF' },
          red_matrix: { top: '#F87171', left: '#DC2626', right: '#B91C1C', stroke: '#7F1D1D', core: '#FEF2F2' },
          yellow_matrix: { top: '#FDE047', left: '#EAB308', right: '#CA8A04', stroke: '#854D0E', core: '#FEFCE8' },
          green_matrix: { top: '#34D399', left: '#059669', right: '#047857', stroke: '#064E3B', core: '#ECFDF5' },
          white_matrix: { top: '#FFFFFF', left: '#E2E8F0', right: '#CBD5E1', stroke: '#475569', core: '#38BDF8' },
        };
        const p = palettes[item];
        return (
          <>
            <polygon points="12,3 20,7.5 12,12 4,7.5" fill={p.top} stroke={p.stroke} strokeWidth="1.2" />
            <polygon points="4,7.5 12,12 12,21 4,16.5" fill={p.left} stroke={p.stroke} strokeWidth="1.2" />
            <polygon points="20,7.5 12,12 12,21 20,16.5" fill={p.right} stroke={p.stroke} strokeWidth="1.2" />
            <circle cx="12" cy="12" r="2.2" fill={p.core} />
          </>
        );
      }

      // --- DYSON PAYLOADS ---
      case 'solar_sail':
        return (
          <>
            <polygon points="12,2.5 21,12 12,21.5 3,12" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.4" />
            <polygon points="12,2.5 21,12 12,12" fill="#FACC15" />
            <polygon points="12,21.5 3,12 12,12" fill="#EAB308" />
            <line x1="12" y1="2.5" x2="12" y2="21.5" stroke="#A16207" strokeWidth="1.1" />
            <line x1="3" y1="12" x2="21" y2="12" stroke="#A16207" strokeWidth="1.1" />
          </>
        );
      case 'carrier_rocket':
        return (
          <>
            <path d="M12 2.5 C15 5.5 15.8 10 15.8 15 H8.2 C8.2 10 9 5.5 12 2.5 Z" fill="#F8FAFC" stroke="#334155" strokeWidth="1.3" />
            <path d="M12 2.5 C13.5 4.2 14.3 6 14.7 7.5 H9.3 C9.7 6 10.5 4.2 12 2.5 Z" fill="#EA580C" />
            <polygon points="8.2,12 4.5,17 8.2,16" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
            <polygon points="15.8,12 19.5,17 15.8,16" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
            <polygon points="10,15.5 14,15.5 12,21.5" fill="#F97316" />
            <circle cx="12" cy="10.8" r="1.4" fill="#38BDF8" />
          </>
        );

      default:
        return <circle cx="12" cy="12" r="8" fill={color} />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
      aria-label={def?.name ?? item}
    >
      {renderGlyph()}
    </svg>
  );
};
