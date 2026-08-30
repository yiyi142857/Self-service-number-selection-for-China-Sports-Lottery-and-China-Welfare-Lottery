'use client';

import { useEffect, useMemo, useState } from 'react';

type Brand = 'sports' | 'welfare';
type Zone = { name: string; min: number; max: number; pick: number; color: 'red' | 'blue' | 'gold'; unique?: boolean };
type Game = { id: string; name: string; brand: Brand; kind: 'combo' | 'digits'; short: string; schedule: string; zones: Zone[]; variablePick?: boolean };

const games: Game[] = [
  { id: 'dlt', name: '超级大乐透', brand: 'sports', kind: 'combo', short: '前区 5 + 后区 2', schedule: '周一、三、六', zones: [
    { name: '前区', min: 1, max: 35, pick: 5, color: 'red' }, { name: '后区', min: 1, max: 12, pick: 2, color: 'blue' },
  ] },
  { id: 'p3', name: '排列3', brand: 'sports', kind: 'digits', short: '3 位数字', schedule: '每日', zones: Array.from({ length: 3 }, (_, i) => ({ name: ['百位', '十位', '个位'][i], min: 0, max: 9, pick: 1, color: 'gold' as const, unique: false })) },
  { id: 'p5', name: '排列5', brand: 'sports', kind: 'digits', short: '5 位数字', schedule: '每日', zones: Array.from({ length: 5 }, (_, i) => ({ name: `第${i + 1}位`, min: 0, max: 9, pick: 1, color: 'gold' as const, unique: false })) },
  { id: 'qxc', name: '7星彩', brand: 'sports', kind: 'digits', short: '前六位 + 后区', schedule: '周二、五、日', zones: [
    ...Array.from({ length: 6 }, (_, i) => ({ name: `第${i + 1}位`, min: 0, max: 9, pick: 1, color: 'gold' as const, unique: false })),
    { name: '后区', min: 0, max: 14, pick: 1, color: 'blue', unique: false },
  ] },
  { id: 'ssq', name: '双色球', brand: 'welfare', kind: 'combo', short: '红球 6 + 蓝球 1', schedule: '周二、四、日', zones: [
    { name: '红球', min: 1, max: 33, pick: 6, color: 'red' }, { name: '蓝球', min: 1, max: 16, pick: 1, color: 'blue' },
  ] },
  { id: 'fc3d', name: '福彩3D', brand: 'welfare', kind: 'digits', short: '3 位数字', schedule: '每日', zones: Array.from({ length: 3 }, (_, i) => ({ name: ['百位', '十位', '个位'][i], min: 0, max: 9, pick: 1, color: 'gold' as const, unique: false })) },
  { id: 'qlc', name: '七乐彩', brand: 'welfare', kind: 'combo', short: '30 选 7', schedule: '周一、三、五', zones: [{ name: '基本号', min: 1, max: 30, pick: 7, color: 'red' }] },
  { id: 'kl8', name: '快乐8', brand: 'welfare', kind: 'combo', short: '80 选 1–10', schedule: '每日', variablePick: true, zones: [{ name: '选号区', min: 1, max: 80, pick: 10, color: 'red' }] },
];

const pad = (n: number, digits = 2) => String(n).padStart(digits, '0');

function secureRandomInt(min: number, max: number) {
  const range = max - min + 1;
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const maxUint = 0xffffffff;
    const limit = maxUint - (maxUint % range);
    const values = new Uint32Array(1);
    do crypto.getRandomValues(values); while (values[0] >= limit);
    return min + (values[0] % range);
  }
  return min + Math.floor(Math.random() * range);
}

function randomZone(zone: Zone, count = zone.pick) {
  if (zone.unique === false) return Array.from({ length: count }, () => secureRandomInt(zone.min, zone.max));
  const values = new Set<number>();
  while (values.size < count) values.add(secureRandomInt(zone.min, zone.max));
  return [...values].sort((a, b) => a - b);
}

function blankSelection(game: Game) { return game.zones.map(() => [] as number[]); }
function lineKey(line: number[][]) { return line.map((z) => z.join(',')).join('|'); }

export default function Home() {
  const [brand, setBrand] = useState<Brand>('sports');
  const [gameId, setGameId] = useState('dlt');
  const game = games.find((item) => item.id === gameId) ?? games[0];
  const [activeZone, setActiveZone] = useState(0);
  const [happyCount, setHappyCount] = useState(10);
  const [selection, setSelection] = useState<number[][]>(() => blankSelection(games[0]));
  const [batch, setBatch] = useState(5);
  const [results, setResults] = useState<number[][][]>([]);
  const [toast, setToast] = useState('');

  useEffect(() => { try { const saved = localStorage.getItem(`lucky-number-history-${gameId}`); setResults(saved ? JSON.parse(saved) : []); } catch { setResults([]); } }, [gameId]);
  useEffect(() => { try { localStorage.setItem(`lucky-number-history-${gameId}`, JSON.stringify(results.slice(0, 30))); } catch {} }, [results, gameId]);

  const selectGame = (next: Game) => { setGameId(next.id); setBrand(next.brand); setSelection(blankSelection(next)); setResults([]); setActiveZone(0); };
  const targetPick = (zoneIndex: number) => game.variablePick && zoneIndex === 0 ? happyCount : game.zones[zoneIndex].pick;
  const currentComplete = useMemo(() => game.zones.every((_, i) => selection[i]?.length === targetPick(i)), [game, selection, happyCount]);

  const toggleNumber = (value: number) => {
    setSelection((current) => {
      const next = current.map((x) => [...x]);
      if (game.kind === 'digits') next[activeZone] = [value];
      else {
        const selected = next[activeZone] ?? [];
        if (selected.includes(value)) next[activeZone] = selected.filter((n) => n !== value);
        else if (selected.length < targetPick(activeZone)) next[activeZone] = [...selected, value].sort((a, b) => a - b);
      }
      return next;
    });
    if (game.kind === 'digits' && activeZone < game.zones.length - 1) setActiveZone(activeZone + 1);
  };

  const makeLine = () => game.zones.map((zone, i) => randomZone(zone, targetPick(i)));
  const generate = () => {
    const made: number[][][] = [];
    const seen = new Set<string>();
    if (currentComplete) { made.push(selection.map((z) => [...z])); seen.add(lineKey(selection)); }
    let attempts = 0;
    while (made.length < batch && attempts < batch * 20) { const line = makeLine(); const key = lineKey(line); if (!seen.has(key)) { seen.add(key); made.push(line); } attempts += 1; }
    setResults((old) => [...made, ...old].slice(0, 30));
    setToast(`已生成 ${made.length} 注 ${game.name}`); setTimeout(() => setToast(''), 1800);
  };

  const formatLine = (line: number[][]) => line.map((numbers) => numbers.map((n) => pad(n, game.kind === 'digits' ? 1 : 2)).join(game.kind === 'digits' ? ' ' : '  ')).join(game.zones.length > 1 && game.kind === 'combo' ? '  +  ' : game.id === 'qxc' ? '  |  ' : '');
  const copyResults = async () => { const text = results.map((line, i) => `${pad(i + 1)}. ${formatLine(line)}`).join('\n'); if (!text) return; await navigator.clipboard.writeText(`${game.name}\n${text}`); setToast('号码已复制'); setTimeout(() => setToast(''), 1800); };
  const zone = game.zones[activeZone];
  const pool = Array.from({ length: zone.max - zone.min + 1 }, (_, i) => zone.min + i);

  return (
    <main className={`app ${brand}`}>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="好运选号台首页"><span className="brand-mark">好</span><span><b>好运选号台</b><small>本地随机选号工具</small></span></a>
        <div className="safe-note"><span>●</span> 数据仅保存在此设备</div>
      </header>

      <section className="hero" id="top">
        <div><p className="eyebrow">LOTTERY NUMBER STUDIO</p><h1>选一组，<em>碰个好彩头。</em></h1><p className="hero-copy">沿用原程序“不重复随机取数 + 自动排序”的逻辑，扩展为体彩、福彩常见全国联网数字彩的一站式选号台。</p></div>
        <div className="hero-stamp" aria-hidden="true"><span>随机</span><b>不预测</b></div>
      </section>

      <nav className="brand-tabs" aria-label="彩票类型">
        <button className={brand === 'sports' ? 'active' : ''} onClick={() => selectGame(games.find((g) => g.brand === 'sports')!)}><span className="sports-dot">体</span><b>体育彩票</b><small>4 个彩种</small></button>
        <button className={brand === 'welfare' ? 'active' : ''} onClick={() => selectGame(games.find((g) => g.brand === 'welfare')!)}><span className="welfare-dot">福</span><b>福利彩票</b><small>4 个彩种</small></button>
      </nav>

      <section className="workspace">
        <aside className="game-list">
          <p className="section-label">选择彩种</p>
          {games.filter((g) => g.brand === brand).map((item) => <button key={item.id} className={game.id === item.id ? 'active' : ''} onClick={() => selectGame(item)}><span><b>{item.name}</b><small>{item.short}</small></span><i>›</i></button>)}
          <div className="responsible"><b>理性参与</b><p>随机号码不提高中奖概率，本工具不提供预测、投注或支付服务。</p></div>
        </aside>

        <section className="picker-card">
          <div className="picker-heading"><div><span className="game-badge">{brand === 'sports' ? '体彩' : '福彩'}</span><h2>{game.name}</h2><p>{game.short} · {game.schedule}开奖（休市除外）</p></div><button className="ghost" onClick={() => setSelection(blankSelection(game))}>清空</button></div>

          {game.variablePick && <div className="count-selector"><span>选择玩法</span>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} className={happyCount === n ? 'active' : ''} onClick={() => { setHappyCount(n); setSelection([[]]); }}>选{['','一','二','三','四','五','六','七','八','九','十'][n]}</button>)}</div>}

          <div className="zone-tabs" role="tablist">{game.zones.map((z, i) => <button key={`${z.name}-${i}`} className={activeZone === i ? 'active' : ''} onClick={() => setActiveZone(i)}><span>{z.name}</span><small>{selection[i]?.length ?? 0}/{targetPick(i)}</small></button>)}</div>

          <div className="selection-preview">{game.zones.map((z, i) => <div key={`${z.name}-preview-${i}`} className="preview-zone"><small>{z.name}</small><div>{Array.from({ length: targetPick(i) }, (_, j) => <span key={j} className={`ball ${z.color} ${selection[i]?.[j] === undefined ? 'empty' : ''}`}>{selection[i]?.[j] === undefined ? '—' : pad(selection[i][j], game.kind === 'digits' ? 1 : 2)}</span>)}</div></div>)}</div>

          <div className="pool-head"><p><b>{zone.name}</b>　从 {pad(zone.min)}–{pad(zone.max)} 中选择 {targetPick(activeZone)} 个</p><span>已选 {selection[activeZone]?.length ?? 0}</span></div>
          <div className={`number-pool ${pool.length > 40 ? 'dense' : ''}`}>{pool.map((n) => <button key={n} aria-pressed={selection[activeZone]?.includes(n)} className={selection[activeZone]?.includes(n) ? `selected ${zone.color}` : ''} onClick={() => toggleNumber(n)}>{pad(n, game.kind === 'digits' ? 1 : 2)}</button>)}</div>

          <div className="action-row">
            <button className="random-one" onClick={() => setSelection(makeLine())}><span>↻</span> 随机填满当前一注</button>
            <div className="batch"><span>生成</span>{[1, 5, 10].map((n) => <button key={n} className={batch === n ? 'active' : ''} onClick={() => setBatch(n)}>{n} 注</button>)}</div>
            <button className="primary" onClick={generate}>生成号码 <span>→</span></button>
          </div>
        </section>

        <aside className="result-panel">
          <div className="result-head"><div><p className="section-label">号码清单</p><b>{results.length ? `${results.length} 注已保存` : '等待生成'}</b></div>{results.length > 0 && <button onClick={() => setResults([])}>清空</button>}</div>
          <div className="results">
            {results.length === 0 ? <div className="empty-state"><span>✦</span><b>好运从一组号码开始</b><p>手动选号或直接随机生成</p></div> : results.map((line, i) => <div className="result-line" key={`${lineKey(line)}-${i}`}><small>{pad(i + 1)}</small><div>{line.map((numbers, z) => <span key={z} className={game.zones[z]?.color ?? 'red'}>{numbers.map((n) => pad(n, game.kind === 'digits' ? 1 : 2)).join(game.kind === 'digits' ? ' ' : ' · ')}</span>)}</div><button aria-label="删除此注" onClick={() => setResults((old) => old.filter((_, index) => index !== i))}>×</button></div>)}
          </div>
          <button className="copy" disabled={!results.length} onClick={copyResults}>复制全部号码</button>
        </aside>
      </section>

      <footer><span>规则范围更新于 2026 年 8 月</span><p>仅供娱乐与选号记录，请以官方销售机构公布规则为准。不得向未成年人销售彩票或兑付奖金。</p></footer>
      {toast && <div className="toast" role="status">✓ {toast}</div>}
    </main>
  );
}
