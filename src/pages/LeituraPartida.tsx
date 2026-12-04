import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import { QrCode, List, X } from 'lucide-react';
import type { Equipe, Rodada, JogadorOrdem } from '../App';
import './leitura.css';

type Placar = { id: string; metaPontos: number; pontosVulnerabilidade: number; data?: string; timeAzul: Equipe; timeVerde: Equipe; rodadas: Rodada[]; ordemJogadores: JogadorOrdem[]; status: string; vencedor: 'azul' | 'verde' | null; pontosTemporariosAzul?: number[]; pontosTemporariosVerde?: number[]; pagarMaoAzul?: number; pagarMaoVerde?: number; pagarMortoAzul?: boolean; pagarMortoVerde?: boolean };
type Sala = { codigo: string; token: string; origem?: string };
class LiveApiError extends Error { readonly status: number; constructor(message: string, status: number) { super(message); this.status = status; } }
async function api(method: string, body?: object, codigo?: string) {
  const r = await fetch('/api/partida-ao-vivo' + (codigo ? '?codigo=' + encodeURIComponent(codigo) : ''), { method, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const resposta = await r.json().catch(() => null);
  if (!r.ok || !resposta) throw new LiveApiError(resposta?.error || (r.status === 404 && method === 'POST' ? 'Serviço de compartilhamento não disponível neste servidor.' : r.status === 404 ? 'Partida não encontrada.' : 'Sincronização indisponível. Tente novamente.'), r.status);
  return resposta;
}
export function CompartilharPartida({ partida }: { partida: Placar }) {
  const chave = 'buraco-cloud-sala-' + partida.id;
  const [sala, setSala] = useState<Sala | null>(() => { try { const s = JSON.parse(localStorage.getItem(chave) || 'null'); return s?.origem ? null : s; } catch { return null; } });
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const criando = useRef(false);
  const atual = useRef(partida);
  atual.current = partida;
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const serial = JSON.stringify(partida);
  useEffect(() => {
    if (!sala) return;
    const enviar = () => {
      const snapshot = { ...JSON.parse(serial), data: new Date(Number(partida.id)).toLocaleString('pt-BR') };
      fila.current = fila.current.catch(() => {}).then(() => api('PUT', { ...sala, placar: snapshot })).then(() => setErro('')).catch((e: unknown) => { if (e instanceof LiveApiError && (e.status === 403 || e.status === 404)) { localStorage.removeItem(chave); setSala(null); setErro('Código antigo inválido. Gerando novo código…'); } else setErro('Sem sincronização. Tentando novamente…'); });
    };
    enviar();
    const timer = window.setInterval(enviar, 10000);
    return () => window.clearInterval(timer);
  }, [sala, serial]);
  async function criarSala() {
    if (sala || criando.current) return;
    criando.current = true;
    setOcupado(true); setErro('');
    try {
      const nova: Sala = await api('POST', { placar: { ...atual.current, data: new Date().toLocaleString('pt-BR') } });
      localStorage.setItem(chave, JSON.stringify(nova)); setSala(nova);
    } catch (e) { setErro((e as Error).message); }
    finally { criando.current = false; setOcupado(false); }
  }
  useEffect(() => { if (!sala) void criarSala(); }, [sala]);
  function abrir() { setAberto(true); void criarSala(); }
  useEffect(() => {
    if (!aberto) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const fechar = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    window.addEventListener('keydown', fechar);
    return () => { document.body.style.overflow = overflowAnterior; window.removeEventListener('keydown', fechar); };
  }, [aberto]);
  const link = sala ? 'https://buraco-tau.vercel.app/#/leitura/' + sala.codigo : '';
  return <>
    <button className="live-qr-button" type="button" onClick={abrir} aria-label="Compartilhar placar ao vivo" title="Compartilhar placar ao vivo"><QrCode size={22} /></button>
    {aberto && createPortal(<div className="live-share-fullscreen" role="dialog" aria-modal="true" aria-label="Compartilhar partida"><div className="live-share-fullscreen-content live-share">
      <button className="modal-close-btn" aria-label="Fechar" onClick={() => setAberto(false)}><X size={20}/></button>
      <h3>Compartilhar partida</h3><p>Modo somente leitura</p>
      {ocupado && <p>Gerando código…</p>}{erro && <p role="alert">{erro}</p>}
      {sala ? <><div className="live-code">{sala.codigo}</div><img className="live-qr-image" alt="QR Code para acompanhar a partida" src={'https://quickchart.io/qr?size=240&text=' + encodeURIComponent(link)} /><p>Escaneie ou acesse Acompanhar e digite o código.</p><a className="btn btn-primary" href={link} target="_blank" rel="noopener noreferrer">Abrir modo leitura</a><button className="btn btn-secondary" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiado(true); } catch { setErro('Não foi possível copiar. Use o link acima.'); } }}>{copiado ? 'Copiado!' : 'Copiar link'}</button></> : !ocupado && <button className="btn btn-secondary" onClick={abrir}>Tentar novamente</button>}
    </div></div>, document.body)}
  </>;
}
export function EntrarPartida() {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const navigate = useNavigate();
  return <main className="live-screen"><button className="btn btn-secondary" onClick={()=>navigate('/')}>Voltar</button><div className="glass-panel wizard-content"><QrCode size={32} style={{alignSelf:'center'}}/><h2>Acompanhar partida</h2><p>Digite o código de quatro caracteres exibido no QR Code da partida.</p><form className="live-share" onSubmit={async e => { e.preventDefault(); if (buscando || !/^[A-Z0-9]{4}$/.test(codigo)) return; setBuscando(true); setErro(''); try { await api('GET', undefined, codigo); navigate('/leitura/' + codigo); } catch(e) { setErro((e as Error).message); } finally { setBuscando(false); } }}><label htmlFor="codigo">Código da partida</label><input id="codigo" className="live-code-input" maxLength={4} value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="A7B2" disabled={buscando} required pattern="[A-Z0-9]{4}"/>{erro && <p role="alert">{erro}</p>}<button className="btn btn-primary" disabled={codigo.length !== 4 || buscando}>{buscando ? 'Conectando…' : 'Acompanhar'}</button></form></div></main>;
}
export function LeituraPartida() {
  const { codigo = '' } = useParams();
  const [placar, setPlacar] = useState<Placar | null>(null);
  const [erro, setErro] = useState('');
  const [rodadas, setRodadas] = useState(false);
  useEffect(() => {
    let ativo = true; let emCurso = false;
    setPlacar(null); setErro('');
    async function carregar() {
      if (emCurso) return;
      emCurso = true;
      try { const p = await api('GET', undefined, codigo.toUpperCase()); if (ativo) { setPlacar(p.placar); setErro(''); } }
      catch (e) { if (ativo) setErro((e as Error).message); }
      finally { emCurso = false; }
    }
    void carregar(); const timer = window.setInterval(carregar, 1000);
    return () => { ativo = false; window.clearInterval(timer); };
  }, [codigo]);
  const nomes = (e: Equipe) => e.jogadores.map(j => j.nome).join(' / ');
  if (!placar) return <main className="live-screen"><h2>Placar ao vivo</h2><p role="status">{erro || 'Conectando à partida…'}</p><a href="#/leitura">Digitar outro código</a></main>;
  const numero = placar.status === 'finalizado' ? placar.rodadas.length : placar.rodadas.length + 1;
  const dealer = placar.ordemJogadores[(numero - 1) % placar.ordemJogadores.length];
  const a = placar.timeAzul.pontuacaoTotal, v = placar.timeVerde.pontuacaoTotal;
  const parcialAzul = (placar.pontosTemporariosAzul || []).reduce((s,n)=>s+n,0) - (placar.pagarMaoAzul || 0) - (placar.pagarMortoAzul ? 100 : 0);
  const parcialVerde = (placar.pontosTemporariosVerde || []).reduce((s,n)=>s+n,0) - (placar.pagarMaoVerde || 0) - (placar.pagarMortoVerde ? 100 : 0);
  return <main className="live-screen">
    <div className="live-top"><span>{erro ? 'Reconectando…' : placar.status === 'finalizado' ? 'Partida finalizada' : '● Ao vivo'}</span><span>{codigo.toUpperCase()} · Rodada {numero}</span></div>
    <div className="dealer-banner">🎴 BARALHO: <strong className={dealer ? 'text-' + dealer.time : ''}>{dealer?.nome || 'A definir'}</strong></div>
    <div className="scoreboard-grid"><div className="score-team-panel panel-azul"><h2 className="team-names text-azul">{nomes(placar.timeAzul)}</h2><div className="score-display text-azul">{a}</div></div><div className="scoreboard-vs">VS</div><div className="score-team-panel panel-verde"><h2 className="team-names text-verde">{nomes(placar.timeVerde)}</h2><div className="score-display text-verde">{v}</div></div></div>
    {placar.status !== "finalizado" && <div className="glass-panel" style={{padding:14,display:"grid",gridTemplateColumns:"1fr 1fr",textAlign:"center",gap:10}}><div>Rodada {numero} · Azul<br/><strong className="text-azul">{parcialAzul} pts</strong></div><div>Rodada {numero} · Verde<br/><strong className="text-verde">{parcialVerde} pts</strong></div></div>}
    <div className="live-difference"><small>Diferença entre as equipes</small><strong className={a > v ? 'text-azul' : v > a ? 'text-verde' : ''}>{Math.abs(a-v)} pts</strong><span>{a === v ? 'Empate' : (a > v ? nomes(placar.timeAzul) : nomes(placar.timeVerde)) + ' na frente'}</span></div>
    {erro && <p role="status">{erro} Último placar recebido.</p>}
    <button className="btn btn-secondary live-rounds-button" onClick={() => setRodadas(true)}><List size={18}/> RODADAS</button>
    {rodadas && <div className="modal-overlay" onClick={() => setRodadas(false)}><div className="glass-panel modal-content live-history" onClick={e => e.stopPropagation()}><button className="modal-close-btn" aria-label="Fechar" onClick={() => setRodadas(false)}><X size={20}/></button><h3>Relatórios das rodadas</h3>{!placar.rodadas.length && <p>Nenhuma rodada finalizada.</p>}{[...placar.rodadas].reverse().map(r => <details key={r.numero}><summary>Rodada {r.numero} · <span className="text-azul">{r.pontosAzul}</span> × <span className="text-verde">{r.pontosVerde}</span></summary>{(['azul','verde'] as const).map(t => { const azul=t==='azul'; const total=azul?r.pontosAzul:r.pontosVerde; const mao=(azul?r.maoAzul:r.maoVerde)||0; const morto=azul?r.mortoAzul:r.mortoVerde; return <div key={t} className="live-report"><strong className={'text-'+t}>{nomes(azul?placar.timeAzul:placar.timeVerde)}</strong><span>Pontuação bruta: {total+mao+(morto?100:0)}</span><span>Pagar mão: −{mao}</span><span>Pagar morto: −{morto?100:0}</span><span>Total da rodada: {total}</span><span>Acumulado: {azul?r.acumuladoAzul:r.acumuladoVerde}</span></div>; })}</details>)}</div></div>}
  </main>;
}
