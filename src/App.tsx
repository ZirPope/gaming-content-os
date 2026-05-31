import { useState, useMemo, useEffect } from 'react';

// ─── TYPES ───────────────────────────────────────────────────────────────────

interface Row {
  id: number;
  titulo: string;
  plataforma: string;
  estado: string;
  juego: string;
  hora: string;
  url: string;
  vistas: string | number;
  likes: string | number;
}

// ─── HELPERS ────────────────────────────────────────────────────────────────

const detectPlatform = (url: string): string => {
  if (!url) return '';
  if (url.includes('tiktok.com')) return 'TikTok';
  if (url.includes('youtube.com/shorts') || url.includes('youtu.be'))
    return 'YouTube Shorts';
  if (url.includes('youtube.com')) return 'Video Largo YT';
  return '';
};

const parseViews = (v: string | number): number => {
  if (!v && v !== 0) return 0;
  if (typeof v === 'number') return v;
  const s = String(v).replace(/,/g, '').trim();
  if (s.endsWith('K') || s.endsWith('k')) return parseFloat(s) * 1000;
  if (s.endsWith('M') || s.endsWith('m')) return parseFloat(s) * 1000000;
  return parseFloat(s) || 0;
};

const fmtNum = (n: number): string => {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return Math.round(n).toString();
};

const hourBucket = (time: string): string | null => {
  if (!time) return null;
  return time.slice(0, 2) + ':00';
};

const STORAGE_KEY = 'gaming_content_db_rows';

const PLATFORM_COLORS: Record<string, { badge: string; text: string }> = {
  TikTok: { badge: '#69C9D020', text: '#69C9D0' },
  'YouTube Shorts': { badge: '#FF000020', text: '#FF4444' },
  'Video Largo YT': { badge: '#FF880020', text: '#FF8800' },
};

const GAME_COLORS: Record<string, string> = {
  Genshin: '#4FC3F7',
  ZZZ: '#B39DDB',
  Honkai: '#F48FB1',
  'Wuthering Waves': '#80CBC4',
  Otro: '#A5D6A7',
};

const GAMES = ['Genshin', 'ZZZ', 'Honkai', 'Wuthering Waves', 'Otro'];
const PLATFORMS = ['Video Largo YT', 'YouTube Shorts', 'TikTok'];
const ESTADOS = ['Por hacer', 'Publicado'];

const EMPTY_ROW: Row = {
  id: 0,
  titulo: '',
  plataforma: '',
  estado: 'Por hacer',
  juego: '',
  hora: '',
  url: '',
  vistas: '',
  likes: '',
};

const SAMPLE_DATA: Row[] = [
  {
    id: 1,
    titulo: 'Top 5 builds Hu Tao 4.5',
    plataforma: 'Video Largo YT',
    estado: 'Publicado',
    juego: 'Genshin',
    hora: '18:00',
    url: 'https://youtube.com/watch?v=abc123',
    vistas: 12400,
    likes: 540,
  },
  {
    id: 2,
    titulo: 'Hu Tao one-shot #shorts',
    plataforma: 'YouTube Shorts',
    estado: 'Publicado',
    juego: 'Genshin',
    hora: '20:00',
    url: 'https://youtube.com/shorts/xyz456',
    vistas: 88000,
    likes: 3200,
  },
  {
    id: 3,
    titulo: 'ZZZ Jane Doe tier S',
    plataforma: 'TikTok',
    estado: 'Publicado',
    juego: 'ZZZ',
    hora: '20:00',
    url: 'https://tiktok.com/@gamer/video/111',
    vistas: 145000,
    likes: 9800,
  },
  {
    id: 4,
    titulo: 'Honkai Acheron guide',
    plataforma: 'Video Largo YT',
    estado: 'Publicado',
    juego: 'Honkai',
    hora: '17:00',
    url: 'https://youtube.com/watch?v=hon123',
    vistas: 6700,
    likes: 210,
  },
  {
    id: 5,
    titulo: 'ZZZ Nicole combo viral',
    plataforma: 'TikTok',
    estado: 'Publicado',
    juego: 'ZZZ',
    hora: '21:00',
    url: 'https://tiktok.com/@gamer/video/222',
    vistas: 320000,
    likes: 21000,
  },
  {
    id: 6,
    titulo: 'Genshin Arlecchino showcase',
    plataforma: 'YouTube Shorts',
    estado: 'Publicado',
    juego: 'Genshin',
    hora: '19:00',
    url: 'https://youtube.com/shorts/arl789',
    vistas: 55000,
    likes: 2100,
  },
  {
    id: 7,
    titulo: 'WW Rover build completo',
    plataforma: 'Video Largo YT',
    estado: 'Por hacer',
    juego: 'Wuthering Waves',
    hora: '18:00',
    url: '',
    vistas: 0,
    likes: 0,
  },
  {
    id: 8,
    titulo: 'TikTok trending ZZZ 3.0',
    plataforma: 'TikTok',
    estado: 'Publicado',
    juego: 'ZZZ',
    hora: '22:00',
    url: 'https://tiktok.com/@gamer/video/333',
    vistas: 210000,
    likes: 14500,
  },
  {
    id: 9,
    titulo: 'Honkai shorts reacción',
    plataforma: 'YouTube Shorts',
    estado: 'Publicado',
    juego: 'Honkai',
    hora: '20:00',
    url: 'https://youtube.com/shorts/hon456',
    vistas: 31000,
    likes: 980,
  },
  {
    id: 10,
    titulo: 'Genshin pulls reaction',
    plataforma: 'TikTok',
    estado: 'Publicado',
    juego: 'Genshin',
    hora: '18:00',
    url: 'https://tiktok.com/@gamer/video/444',
    vistas: 92000,
    likes: 6200,
  },
];

// ─── ANALYTICS ───────────────────────────────────────────────────────────────

function useAnalytics(rows: Row[]) {
  return useMemo(() => {
    const published = rows.filter(
      (r) => r.estado === 'Publicado' && parseViews(r.vistas) > 0
    );
    const byPlatform: Record<
      string,
      { total: number; count: number; likes: number }
    > = {};
    PLATFORMS.forEach((p) => {
      byPlatform[p] = { total: 0, count: 0, likes: 0 };
    });
    published.forEach((r) => {
      const v = parseViews(r.vistas),
        l = parseViews(r.likes);
      if (byPlatform[r.plataforma]) {
        byPlatform[r.plataforma].total += v;
        byPlatform[r.plataforma].count++;
        byPlatform[r.plataforma].likes += l;
      }
    });
    const platformAvg = Object.entries(byPlatform)
      .map(([p, d]) => ({
        platform: p,
        avg: d.count ? d.total / d.count : 0,
        total: d.total,
        count: d.count,
      }))
      .sort((a, b) => b.avg - a.avg);
    const hourMap: Record<
      string,
      { platform: string; hour: string; total: number; count: number }
    > = {};
    published.forEach((r) => {
      const h = hourBucket(r.hora);
      if (!h) return;
      const key = `${r.plataforma}__${h}`;
      if (!hourMap[key])
        hourMap[key] = { platform: r.plataforma, hour: h, total: 0, count: 0 };
      hourMap[key].total += parseViews(r.vistas);
      hourMap[key].count++;
    });
    const hourEntries = Object.values(hourMap).map((e) => ({
      ...e,
      avg: e.total / e.count,
    }));
    const bestHourByPlatform: Record<string, (typeof hourEntries)[0] | null> =
      {};
    PLATFORMS.forEach((p) => {
      const e = hourEntries
        .filter((x) => x.platform === p)
        .sort((a, b) => b.avg - a.avg);
      bestHourByPlatform[p] = e[0] || null;
    });
    const byGame: Record<string, { total: number; count: number }> = {};
    published.forEach((r) => {
      if (!byGame[r.juego]) byGame[r.juego] = { total: 0, count: 0 };
      byGame[r.juego].total += parseViews(r.vistas);
      byGame[r.juego].count++;
    });
    const gameRanking = Object.entries(byGame)
      .map(([g, d]) => ({ game: g, avg: d.total / d.count, count: d.count }))
      .sort((a, b) => b.avg - a.avg);
    const ttHours = hourEntries
      .filter((e) => e.platform === 'TikTok')
      .sort((a, b) => b.avg - a.avg);
    const topVideo =
      [...published].sort(
        (a, b) => parseViews(b.vistas) - parseViews(a.vistas)
      )[0] || null;
    return {
      platformAvg,
      bestHourByPlatform,
      gameRanking,
      ttHours,
      bestTT: ttHours[0] || null,
      worstTT: ttHours[ttHours.length - 1] || null,
      topVideo,
    };
  }, [rows]);
}

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────────────

const PlatformBadge = ({ value }: { value: string }) => {
  const c = PLATFORM_COLORS[value] || { badge: '#33333340', text: '#888' };
  return (
    <span
      style={{
        background: c.badge,
        color: c.text,
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        border: `1px solid ${c.text}30`,
      }}
    >
      {value === 'TikTok'
        ? '🎵 TikTok'
        : value === 'YouTube Shorts'
        ? '▶ Shorts'
        : value === 'Video Largo YT'
        ? '📺 YT'
        : value}
    </span>
  );
};

const MiniBar = ({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color: string;
}) => (
  <div
    style={{
      background: '#1a1a2e',
      borderRadius: 3,
      height: 5,
      width: '100%',
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        background: color,
        height: '100%',
        width: `${Math.min(100, (value / Math.max(max, 1)) * 100)}%`,
        borderRadius: 3,
      }}
    />
  </div>
);

const StatCard = ({
  label,
  value,
  sub,
  color = '#A78BFA',
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) => (
  <div
    style={{
      background: '#0D0D1A',
      border: `1px solid ${color}30`,
      borderRadius: 10,
      padding: '14px 18px',
      flex: 1,
      minWidth: 130,
    }}
  >
    <div
      style={{
        color,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        marginBottom: 6,
      }}
    >
      {label}
    </div>
    <div style={{ color: '#F1F0FF', fontSize: 20, fontWeight: 800 }}>
      {value}
    </div>
    {sub && (
      <div style={{ color: '#555', fontSize: 11, marginTop: 3 }}>{sub}</div>
    )}
  </div>
);

// ─── MAIN ────────────────────────────────────────────────────────────────────

export default function App() {
  // ── State ──
  const [rows, setRows] = useState<Row[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : SAMPLE_DATA;
    } catch {
      return SAMPLE_DATA;
    }
  });
  const [editId, setEditId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Row>({ ...EMPTY_ROW });
  const [newRow, setNewRow] = useState<Row>({ ...EMPTY_ROW, id: Date.now() });
  const [addingNew, setAddingNew] = useState(false);
  const [filter, setFilter] = useState({
    platform: 'Todos',
    game: 'Todos',
    estado: 'Todos',
  });
  const [sortBy, setSortBy] = useState<'vistas' | 'likes'>('vistas');
  const [view, setView] = useState<'table' | 'dashboard'>('table');
  const [lastSaved, setLastSaved] = useState<string>('');

  // ── Persist to localStorage on every change ──
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
      const now = new Date();
      setLastSaved(
        `${now.getHours().toString().padStart(2, '0')}:${now
          .getMinutes()
          .toString()
          .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
      );
    } catch {
      /* quota exceeded */
    }
  }, [rows]);

  const analytics = useAnalytics(rows);

  // ── CRUD ──
  const filteredRows = useMemo(() => {
    let r = [...rows];
    if (filter.platform !== 'Todos')
      r = r.filter((x) => x.plataforma === filter.platform);
    if (filter.game !== 'Todos') r = r.filter((x) => x.juego === filter.game);
    if (filter.estado !== 'Todos')
      r = r.filter((x) => x.estado === filter.estado);
    r.sort((a, b) => parseViews(b[sortBy]) - parseViews(a[sortBy]));
    return r;
  }, [rows, filter, sortBy]);

  const saveEdit = () => {
    const u = { ...editData };
    if (!u.plataforma && u.url) u.plataforma = detectPlatform(u.url);
    setRows(rows.map((r) => (r.id === editId ? u : r)));
    setEditId(null);
  };
  const saveNew = () => {
    const r = { ...newRow, id: Date.now() };
    if (!r.plataforma && r.url) r.plataforma = detectPlatform(r.url);
    setRows([...rows, r]);
    setNewRow({ ...EMPTY_ROW, id: Date.now() });
    setAddingNew(false);
  };

  // ── Styles ──
  const inp: React.CSSProperties = {
    background: '#0D0D1A',
    border: '1px solid #2a2a4a',
    color: '#E2E0FF',
    borderRadius: 5,
    padding: '4px 8px',
    fontSize: 12,
    width: '100%',
    outline: 'none',
  };
  const sel: React.CSSProperties = { ...inp, cursor: 'pointer' };
  const th: React.CSSProperties = {
    padding: '10px 12px',
    textAlign: 'left',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.12em',
    color: '#6060A0',
    borderBottom: '1px solid #1a1a3a',
    whiteSpace: 'nowrap',
  };
  const td: React.CSSProperties = {
    padding: '9px 12px',
    fontSize: 12,
    borderBottom: '1px solid #111128',
    verticalAlign: 'middle',
  };
  const {
    platformAvg,
    bestHourByPlatform,
    gameRanking,
    ttHours,
    bestTT,
    worstTT,
    topVideo,
  } = analytics;

  return (
    <>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#07070F}
        ::-webkit-scrollbar{width:6px;height:6px}
        ::-webkit-scrollbar-track{background:#0D0D1A}
        ::-webkit-scrollbar-thumb{background:#2a2a5a;border-radius:3px}
        .rh:hover td{background:#0D0D20!important}
        .tb{cursor:pointer;padding:7px 18px;border-radius:6px;font-size:12px;font-weight:700;border:none;transition:all .2s}
        .ta{background:#7C6AF5;color:#fff}
        .ti{background:transparent;color:#555;border:1px solid #1a1a3a}
        .ti:hover{color:#A78BFA;border-color:#A78BFA40}
        .ib{cursor:pointer;background:none;border:none;color:#555;padding:4px 6px;border-radius:4px;transition:all .15s;font-size:13px}
        .ib:hover{color:#A78BFA;background:#A78BFA15}
        .db:hover{color:#F87171!important;background:#F8717115!important}
        .arb{cursor:pointer;background:#7C6AF510;border:1px dashed #7C6AF540;color:#7C6AF5;border-radius:6px;padding:8px;font-size:12px;font-weight:600;width:100%;transition:all .2s;margin-top:4px}
        .arb:hover{background:#7C6AF520;border-color:#7C6AF5}
        .sb{cursor:pointer;background:#7C6AF5;border:none;color:#fff;border-radius:5px;padding:5px 12px;font-size:12px;font-weight:700}
        .sb:hover{background:#9B8AF6}
        .pulse{animation:pulse 2s infinite}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
        .ic{background:linear-gradient(135deg,#0D0D1A,#10101f);border:1px solid #1a1a3a;border-radius:12px;padding:18px 20px;margin-bottom:12px}
        input[type="time"]::-webkit-calendar-picker-indicator{filter:invert(1)}
        input:focus,select:focus{border-color:#7C6AF5!important}
      `}</style>

      <div
        style={{
          minHeight: '100vh',
          background: '#07070F',
          fontFamily: 'monospace',
          color: '#E2E0FF',
          padding: '20px 16px',
        }}
      >
        {/* HEADER */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 3,
              }}
            >
              <div
                className="pulse"
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#7C6AF5',
                  boxShadow: '0 0 8px #7C6AF5',
                }}
              />
              <span
                style={{
                  fontSize: 10,
                  color: '#7C6AF5',
                  fontWeight: 700,
                  letterSpacing: '0.2em',
                }}
              >
                GAMING CONTENT OS
              </span>
              {lastSaved && (
                <span style={{ fontSize: 10, color: '#2a6a3a', marginLeft: 8 }}>
                  💾 guardado {lastSaved}
                </span>
              )}
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#F1F0FF' }}>
              Content Database <span style={{ color: '#7C6AF5' }}>v3.0</span>
            </h1>
          </div>
          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <button
              className={`tb ${view === 'table' ? 'ta' : 'ti'}`}
              onClick={() => setView('table')}
            >
              ⊞ Tabla
            </button>
            <button
              className={`tb ${view === 'dashboard' ? 'ta' : 'ti'}`}
              onClick={() => setView('dashboard')}
            >
              ◈ Dashboard
            </button>
          </div>
        </div>

        {/* KPI STRIP */}
        <div
          style={{
            display: 'flex',
            gap: 10,
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          <StatCard
            label="Total Videos"
            value={rows.length}
            sub={`${
              rows.filter((r) => r.estado === 'Publicado').length
            } publicados`}
            color="#A78BFA"
          />
          <StatCard
            label="Vistas Totales"
            value={fmtNum(rows.reduce((s, r) => s + parseViews(r.vistas), 0))}
            color="#69C9D0"
          />
          <StatCard
            label="Mejor Plataforma"
            value={platformAvg[0]?.platform?.split(' ')[0] || '—'}
            sub={platformAvg[0] ? `⌀ ${fmtNum(platformAvg[0].avg)}` : ''}
            color="#FF8800"
          />
          <StatCard
            label="Top Juego"
            value={gameRanking[0]?.game || '—'}
            sub={gameRanking[0] ? `⌀ ${fmtNum(gameRanking[0].avg)}` : ''}
            color="#F472B6"
          />
          {topVideo && (
            <StatCard
              label="Video Top"
              value={fmtNum(parseViews(topVideo.vistas))}
              sub={topVideo.titulo.slice(0, 20) + '…'}
              color="#34D399"
            />
          )}
        </div>

        {/* ═══ TABLE ═══════════════════════════════════════════════════════ */}
        {view === 'table' && (
          <>
            <div
              style={{
                display: 'flex',
                gap: 8,
                marginBottom: 12,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <span style={{ color: '#555', fontSize: 11, fontWeight: 600 }}>
                FILTRAR:
              </span>
              {[
                { key: 'platform' as const, opts: ['Todos', ...PLATFORMS] },
                { key: 'game' as const, opts: ['Todos', ...GAMES] },
                { key: 'estado' as const, opts: ['Todos', ...ESTADOS] },
              ].map(({ key, opts }) => (
                <select
                  key={key}
                  value={filter[key]}
                  onChange={(e) =>
                    setFilter((f) => ({ ...f, [key]: e.target.value }))
                  }
                  style={{ ...sel, width: 'auto', fontSize: 11 }}
                >
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ))}
              <span style={{ color: '#555', fontSize: 11, marginLeft: 6 }}>
                ORDEN:
              </span>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'vistas' | 'likes')
                }
                style={{ ...sel, width: 'auto', fontSize: 11 }}
              >
                <option value="vistas">Vistas</option>
                <option value="likes">Likes</option>
              </select>
              <span style={{ color: '#333', fontSize: 11, marginLeft: 'auto' }}>
                {filteredRows.length} filas
              </span>
            </div>

            <div
              style={{
                overflowX: 'auto',
                borderRadius: 10,
                border: '1px solid #1a1a3a',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: 880,
                }}
              >
                <thead>
                  <tr style={{ background: '#0A0A18' }}>
                    {[
                      '#',
                      'TÍTULO',
                      'PLATAFORMA',
                      'ESTADO',
                      'JUEGO',
                      'HORA',
                      'URL',
                      'VISTAS',
                      'LIKES',
                      '',
                    ].map((h) => (
                      <th key={h} style={th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, idx) => {
                    const isEdit = editId === row.id;
                    const vN = parseViews(row.vistas);
                    const maxV = Math.max(
                      ...rows.map((r) => parseViews(r.vistas)),
                      1
                    );
                    const gc = GAME_COLORS[row.juego] || '#888';
                    return (
                      <tr
                        key={row.id}
                        className="rh"
                        style={{
                          background: idx % 2 === 0 ? '#080812' : '#07070F',
                        }}
                      >
                        <td style={{ ...td, color: '#333', width: 28 }}>
                          {idx + 1}
                        </td>
                        <td style={{ ...td, minWidth: 180 }}>
                          {isEdit ? (
                            <input
                              value={editData.titulo}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  titulo: e.target.value,
                                }))
                              }
                              style={inp}
                            />
                          ) : (
                            <span style={{ fontWeight: 600 }}>
                              {row.titulo || (
                                <span style={{ color: '#333' }}>—</span>
                              )}
                            </span>
                          )}
                        </td>
                        <td style={{ ...td, minWidth: 120 }}>
                          {isEdit ? (
                            <select
                              value={editData.plataforma}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  plataforma: e.target.value,
                                }))
                              }
                              style={sel}
                            >
                              <option value="">Auto</option>
                              {PLATFORMS.map((p) => (
                                <option key={p}>{p}</option>
                              ))}
                            </select>
                          ) : row.plataforma ? (
                            <PlatformBadge value={row.plataforma} />
                          ) : (
                            <span style={{ color: '#333' }}>—</span>
                          )}
                        </td>
                        <td style={{ ...td, minWidth: 105 }}>
                          {isEdit ? (
                            <select
                              value={editData.estado}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  estado: e.target.value,
                                }))
                              }
                              style={sel}
                            >
                              {ESTADOS.map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                          ) : (
                            <span
                              style={{
                                color:
                                  row.estado === 'Publicado'
                                    ? '#34D399'
                                    : '#F59E0B',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {row.estado === 'Publicado'
                                ? '● Publicado'
                                : '○ Por hacer'}
                            </span>
                          )}
                        </td>
                        <td style={{ ...td, minWidth: 100 }}>
                          {isEdit ? (
                            <select
                              value={editData.juego}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  juego: e.target.value,
                                }))
                              }
                              style={sel}
                            >
                              <option value="">—</option>
                              {GAMES.map((g) => (
                                <option key={g}>{g}</option>
                              ))}
                            </select>
                          ) : (
                            <span
                              style={{
                                color: gc,
                                fontWeight: 700,
                                fontSize: 11,
                              }}
                            >
                              {row.juego || '—'}
                            </span>
                          )}
                        </td>
                        <td style={{ ...td, width: 75 }}>
                          {isEdit ? (
                            <input
                              type="time"
                              value={editData.hora}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  hora: e.target.value,
                                }))
                              }
                              style={inp}
                            />
                          ) : (
                            <span style={{ color: '#A78BFA', fontWeight: 700 }}>
                              {row.hora || '—'}
                            </span>
                          )}
                        </td>
                        <td style={{ ...td, minWidth: 130, maxWidth: 170 }}>
                          {isEdit ? (
                            <input
                              value={editData.url}
                              placeholder="https://..."
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  url: e.target.value,
                                }))
                              }
                              style={inp}
                            />
                          ) : row.url ? (
                            <a
                              href={row.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: '#7C6AF5',
                                fontSize: 11,
                                textDecoration: 'none',
                              }}
                            >
                              {row.url.includes('tiktok') ? '🎵 ' : '▶ '}
                              {row.url.slice(0, 20)}…
                            </a>
                          ) : (
                            <span style={{ color: '#333' }}>—</span>
                          )}
                        </td>
                        <td style={{ ...td, minWidth: 85 }}>
                          {isEdit ? (
                            <input
                              value={editData.vistas}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  vistas: e.target.value,
                                }))
                              }
                              style={inp}
                              placeholder="0"
                            />
                          ) : (
                            <div>
                              <div
                                style={{
                                  color: vN > 100000 ? '#34D399' : '#E2E0FF',
                                  fontWeight: 700,
                                }}
                              >
                                {fmtNum(vN)}
                              </div>
                              <MiniBar
                                value={vN}
                                max={maxV}
                                color={vN > 100000 ? '#34D399' : '#7C6AF5'}
                              />
                            </div>
                          )}
                        </td>
                        <td style={{ ...td, width: 75 }}>
                          {isEdit ? (
                            <input
                              value={editData.likes}
                              onChange={(e) =>
                                setEditData((d) => ({
                                  ...d,
                                  likes: e.target.value,
                                }))
                              }
                              style={inp}
                              placeholder="0"
                            />
                          ) : (
                            <span style={{ color: '#F472B6', fontWeight: 700 }}>
                              {fmtNum(parseViews(row.likes))}
                            </span>
                          )}
                        </td>
                        <td style={{ ...td, width: 76, whiteSpace: 'nowrap' }}>
                          {isEdit ? (
                            <>
                              <button className="sb" onClick={saveEdit}>
                                ✓
                              </button>{' '}
                              <button
                                className="ib"
                                onClick={() => setEditId(null)}
                              >
                                ✕
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                className="ib"
                                onClick={() => {
                                  setEditId(row.id);
                                  setEditData({ ...row });
                                }}
                              >
                                ✎
                              </button>
                              <button
                                className="ib db"
                                onClick={() =>
                                  setRows(rows.filter((r) => r.id !== row.id))
                                }
                              >
                                ✕
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {addingNew && (
                    <tr style={{ background: '#0D0D22' }}>
                      <td style={{ ...td, color: '#7C6AF5' }}>+</td>
                      <td style={td}>
                        <input
                          value={newRow.titulo}
                          placeholder="Título…"
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, titulo: e.target.value }))
                          }
                          style={inp}
                        />
                      </td>
                      <td style={td}>
                        <select
                          value={newRow.plataforma}
                          onChange={(e) =>
                            setNewRow((d) => ({
                              ...d,
                              plataforma: e.target.value,
                            }))
                          }
                          style={sel}
                        >
                          <option value="">Auto</option>
                          {PLATFORMS.map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      </td>
                      <td style={td}>
                        <select
                          value={newRow.estado}
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, estado: e.target.value }))
                          }
                          style={sel}
                        >
                          {ESTADOS.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td style={td}>
                        <select
                          value={newRow.juego}
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, juego: e.target.value }))
                          }
                          style={sel}
                        >
                          <option value="">—</option>
                          {GAMES.map((g) => (
                            <option key={g}>{g}</option>
                          ))}
                        </select>
                      </td>
                      <td style={td}>
                        <input
                          type="time"
                          value={newRow.hora}
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, hora: e.target.value }))
                          }
                          style={inp}
                        />
                      </td>
                      <td style={td}>
                        <input
                          value={newRow.url}
                          placeholder="https://..."
                          onChange={(e) =>
                            setNewRow((d) => ({
                              ...d,
                              url: e.target.value,
                              plataforma:
                                detectPlatform(e.target.value) ||
                                newRow.plataforma,
                            }))
                          }
                          style={inp}
                        />
                      </td>
                      <td style={td}>
                        <input
                          value={String(newRow.vistas)}
                          placeholder="0"
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, vistas: e.target.value }))
                          }
                          style={inp}
                        />
                      </td>
                      <td style={td}>
                        <input
                          value={String(newRow.likes)}
                          placeholder="0"
                          onChange={(e) =>
                            setNewRow((d) => ({ ...d, likes: e.target.value }))
                          }
                          style={inp}
                        />
                      </td>
                      <td style={td}>
                        <button className="sb" onClick={saveNew}>
                          ✓
                        </button>{' '}
                        <button
                          className="ib"
                          onClick={() => setAddingNew(false)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <button className="arb" onClick={() => setAddingNew(true)}>
              + Agregar video
            </button>
          </>
        )}

        {/* ═══ DASHBOARD ═══════════════════════════════════════════════════ */}
        {view === 'dashboard' && (
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}
          >
            <div className="ic" style={{ gridColumn: '1 / -1' }}>
              <div
                style={{
                  color: '#A78BFA',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  marginBottom: 14,
                }}
              >
                ◈ RENDIMIENTO POR PLATAFORMA
              </div>
              {platformAvg.map((p, i) => {
                const c = PLATFORM_COLORS[p.platform] || { text: '#888' };
                return (
                  <div key={p.platform} style={{ marginBottom: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: 4,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        {i === 0 && <span>🏆</span>}
                        <PlatformBadge value={p.platform} />
                        <span style={{ color: '#555', fontSize: 11 }}>
                          {p.count} videos
                        </span>
                      </div>
                      <span style={{ color: c.text, fontWeight: 800 }}>
                        {fmtNum(p.avg)}{' '}
                        <span style={{ color: '#444', fontSize: 11 }}>⌀</span>
                      </span>
                    </div>
                    <MiniBar
                      value={p.avg}
                      max={platformAvg[0]?.avg || 1}
                      color={c.text}
                    />
                  </div>
                );
              })}
              {platformAvg[0] && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '9px 12px',
                    background: '#A78BFA10',
                    borderRadius: 7,
                    fontSize: 11,
                    color: '#A78BFA',
                  }}
                >
                  💡 <strong>{platformAvg[0].platform}</strong> lidera con ⌀{' '}
                  <strong>{fmtNum(platformAvg[0].avg)}</strong> vistas
                  {platformAvg[1]
                    ? `, ${(
                        platformAvg[0].avg / Math.max(platformAvg[1].avg, 1)
                      ).toFixed(1)}× más que ${platformAvg[1].platform}.`
                    : '.'}
                </div>
              )}
            </div>

            <div className="ic">
              <div
                style={{
                  color: '#69C9D0',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  marginBottom: 14,
                }}
              >
                ⏱ MEJOR HORA POR PLATAFORMA
              </div>
              {PLATFORMS.map((p) => {
                const best = bestHourByPlatform[p];
                const c = PLATFORM_COLORS[p] || { text: '#888' };
                return (
                  <div
                    key={p}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 0',
                      borderBottom: '1px solid #1a1a2e',
                    }}
                  >
                    <PlatformBadge value={p} />
                    {best ? (
                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            color: c.text,
                            fontWeight: 800,
                            fontSize: 18,
                          }}
                        >
                          {best.hour}
                        </span>
                        <span
                          style={{
                            color: '#555',
                            fontSize: 11,
                            display: 'block',
                          }}
                        >
                          {fmtNum(best.avg)} ⌀
                        </span>
                      </div>
                    ) : (
                      <span style={{ color: '#333', fontSize: 11 }}>
                        Sin datos
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="ic">
              <div
                style={{
                  color: '#69C9D0',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  marginBottom: 14,
                }}
              >
                🎵 ANÁLISIS HORARIO — TIKTOK
              </div>
              {bestTT && worstTT && bestTT.hour !== worstTT.hour ? (
                <>
                  <div
                    style={{
                      color: '#E2E0FF',
                      fontSize: 12,
                      lineHeight: 1.8,
                      marginBottom: 12,
                    }}
                  >
                    <span style={{ color: '#69C9D0', fontWeight: 800 }}>
                      {bestTT.hour}
                    </span>{' '}
                    →{' '}
                    <span style={{ color: '#34D399', fontWeight: 800 }}>
                      {fmtNum(bestTT.avg)}
                    </span>{' '}
                    ⌀ vistas
                    <br />
                    <span style={{ color: '#F87171', fontWeight: 800 }}>
                      {worstTT.hour}
                    </span>{' '}
                    →{' '}
                    <span style={{ color: '#F87171', fontWeight: 800 }}>
                      {fmtNum(worstTT.avg)}
                    </span>{' '}
                    ⌀ vistas
                  </div>
                  {ttHours.map((h) => (
                    <div
                      key={h.hour}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{
                          color: '#A78BFA',
                          fontWeight: 700,
                          width: 40,
                          fontSize: 11,
                        }}
                      >
                        {h.hour}
                      </span>
                      <div style={{ flex: 1 }}>
                        <MiniBar
                          value={h.avg}
                          max={ttHours[0]?.avg || 1}
                          color={h.hour === bestTT.hour ? '#69C9D0' : '#3a3a6a'}
                        />
                      </div>
                      <span
                        style={{
                          color: '#555',
                          fontSize: 11,
                          width: 55,
                          textAlign: 'right',
                        }}
                      >
                        {fmtNum(h.avg)}
                      </span>
                    </div>
                  ))}
                </>
              ) : (
                <div style={{ color: '#444', fontSize: 12 }}>
                  Agrega más videos de TikTok con diferentes horas.
                </div>
              )}
            </div>

            <div className="ic">
              <div
                style={{
                  color: '#F472B6',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  marginBottom: 14,
                }}
              >
                🎮 RANKING POR JUEGO
              </div>
              {gameRanking.map((g, i) => (
                <div key={g.game} style={{ marginBottom: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 3,
                    }}
                  >
                    <span
                      style={{
                        color: GAME_COLORS[g.game] || '#888',
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      {['🥇', '🥈', '🥉'][i] || '  '} {g.game}
                    </span>
                    <span style={{ color: '#555', fontSize: 11 }}>
                      {fmtNum(g.avg)} ⌀ · {g.count}
                    </span>
                  </div>
                  <MiniBar
                    value={g.avg}
                    max={gameRanking[0]?.avg || 1}
                    color={GAME_COLORS[g.game] || '#888'}
                  />
                </div>
              ))}
            </div>

            <div
              className="ic"
              style={{ gridColumn: '1 / -1', borderColor: '#7C6AF540' }}
            >
              <div
                style={{
                  color: '#7C6AF5',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  marginBottom: 14,
                }}
              >
                ⚡ REPORTE AUTOMATIZADO
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 12,
                }}
              >
                {[
                  {
                    label: '¿MEJOR HORA EN TIKTOK?',
                    color: '#69C9D0',
                    content: bestTT ? (
                      <>
                        <div
                          style={{
                            color: '#F1F0FF',
                            fontSize: 22,
                            fontWeight: 800,
                          }}
                        >
                          {bestTT.hour}
                        </div>
                        <div
                          style={{
                            color: '#69C9D0',
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          ⌀ {fmtNum(bestTT.avg)} vistas
                        </div>
                        <div
                          style={{ color: '#555', fontSize: 11, marginTop: 5 }}
                        >
                          {bestTT.count} video(s)
                        </div>
                      </>
                    ) : (
                      <div style={{ color: '#444', fontSize: 12 }}>
                        Sin datos
                      </div>
                    ),
                  },
                  {
                    label: '¿QUÉ FORMATO RINDE MÁS?',
                    color: '#FF8800',
                    content: platformAvg[0] ? (
                      <>
                        <PlatformBadge value={platformAvg[0].platform} />
                        <div
                          style={{
                            color: '#F1F0FF',
                            fontSize: 22,
                            fontWeight: 800,
                            marginTop: 8,
                          }}
                        >
                          {fmtNum(platformAvg[0].avg)}
                        </div>
                        <div style={{ color: '#FF8800', fontSize: 12 }}>
                          vistas promedio
                        </div>
                      </>
                    ) : (
                      <div style={{ color: '#444', fontSize: 12 }}>
                        Sin datos
                      </div>
                    ),
                  },
                  {
                    label: 'DESGLOSE HORARIO',
                    color: '#A78BFA',
                    content:
                      bestTT && worstTT && bestTT.hour !== worstTT.hour ? (
                        <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                          <span style={{ color: '#34D399', fontWeight: 700 }}>
                            {bestTT.hour}
                          </span>{' '}
                          →{' '}
                          <span style={{ color: '#34D399' }}>
                            {fmtNum(bestTT.avg)}
                          </span>{' '}
                          ⌀<br />
                          <span style={{ color: '#F87171', fontWeight: 700 }}>
                            {worstTT.hour}
                          </span>{' '}
                          →{' '}
                          <span style={{ color: '#F87171' }}>
                            {fmtNum(worstTT.avg)}
                          </span>{' '}
                          ⌀<br />
                          <div
                            style={{
                              marginTop: 6,
                              padding: '5px 8px',
                              background: '#34D39910',
                              borderRadius: 5,
                              fontSize: 11,
                              color: '#34D399',
                            }}
                          >
                            📈 ×
                            {(bestTT.avg / Math.max(worstTT.avg, 1)).toFixed(1)}{' '}
                            mejor
                          </div>
                        </div>
                      ) : (
                        <div style={{ color: '#444', fontSize: 12 }}>
                          Agrega más videos
                        </div>
                      ),
                  },
                ].map(({ label, color, content }) => (
                  <div
                    key={label}
                    style={{
                      background: '#07070F',
                      borderRadius: 8,
                      padding: 14,
                      border: '1px solid #1a1a3a',
                    }}
                  >
                    <div
                      style={{
                        color,
                        fontSize: 10,
                        fontWeight: 700,
                        marginBottom: 8,
                        letterSpacing: '0.06em',
                      }}
                    >
                      {label}
                    </div>
                    {content}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            marginTop: 16,
            color: '#1a1a3a',
            fontSize: 10,
            textAlign: 'center',
          }}
        >
          GAMING CONTENT OS v3 · localStorage activo · {rows.length} entradas
        </div>
      </div>
    </>
  );
}
