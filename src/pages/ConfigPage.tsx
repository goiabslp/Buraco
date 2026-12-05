import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Users, Play, Trophy, AlertTriangle, BookOpen, ArrowLeft, ArrowRight, QrCode } from 'lucide-react';
import type { PartidaSalva } from '../App';
import { HISTORICO_JOGOS } from '../data/historicoJogos';
import { normalizarPartidaEmAndamento } from '../utils/pontuacao';
import './config-wizard.css';
import { PwaControls } from '../PwaControls';

interface ConfigPageProps {
  onIniciar: (jogadoresAzul: string[], jogadoresVerde: string[], meta: number, vulnerabilidade: number) => void;
  onCarregarPartida: (partida: PartidaSalva) => void;
}

export const ConfigPage: React.FC<ConfigPageProps> = ({ onIniciar, onCarregarPartida }) => {
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState(0);
  const [numJogadores, setNumJogadores] = useState<1 | 2>(2);
  const [jogadoresAzul, setJogadoresAzul] = useState(['', '']);
  const [jogadoresVerde, setJogadoresVerde] = useState(['', '']);
  const [metaPontos, setMetaPontos] = useState(3000);
  const [vulnerabilidadePontos, setVulnerabilidadePontos] = useState(1500);
  // Histórico de jogos salvos (carregado do código e sincronizado com o LocalStorage)
  const [partidasSalvas, setPartidasSalvas] = useState<PartidaSalva[]>(HISTORICO_JOGOS);
  const [codigosRemotos, setCodigosRemotos] = useState<Record<string,string>>({});

  useEffect(() => {
    const salvasRaw = localStorage.getItem('buraco_partidas_recentes');
    let listaLocalStorage: PartidaSalva[] = [];
    if (salvasRaw) {
      try {
        listaLocalStorage = JSON.parse(salvasRaw);
      } catch (e) {
        console.error('Erro ao ler partidas recentes', e);
      }
    }

    // Mescla as partidas do código com as do localStorage sem duplicação
    const idsPresentes = new Set(listaLocalStorage.map(p => p.id));
    const partidasDoCodigo = HISTORICO_JOGOS.filter(p => !idsPresentes.has(p.id));
    const todasPartidas = [...listaLocalStorage, ...partidasDoCodigo].map((p) =>
      normalizarPartidaEmAndamento(p)
    );

    setPartidasSalvas(todasPartidas);
    fetch('/api/partida-ao-vivo?historico=1', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(result => {
      if (!Array.isArray(result?.partidas)) return;
      setCodigosRemotos(Object.fromEntries(result.partidas.filter((p: PartidaSalva & { codigo?: string }) => p.codigo).map((p: PartidaSalva & { codigo: string }) => [p.id,p.codigo])));
      setPartidasSalvas(prev => {
        const ids = new Set(prev.map(p => p.id));
        return [...prev, ...result.partidas.filter((p: PartidaSalva) => !ids.has(p.id))];
      });
    }).catch(() => {});
    localStorage.setItem('buraco_partidas_recentes', JSON.stringify(todasPartidas));
  }, []);


  const escolher = (n: 1 | 2) => { setNumJogadores(n); setEtapa(2); };
  const nomes = (time: 'azul' | 'verde') => {
    const valores = time === 'azul' ? jogadoresAzul : jogadoresVerde;
    const atualizar = time === 'azul' ? setJogadoresAzul : setJogadoresVerde;
    return <form className="wizard-content" onSubmit={e => { e.preventDefault(); if (valores.slice(0,numJogadores).every(v=>v.trim())) setEtapa(etapa+1); }}>
      <div className={'team-badge badge-'+time}>TIME {time.toUpperCase()}</div>
      <h2>Nomes dos jogadores</h2>
      <p>Informe {numJogadores === 1 ? 'o nome do jogador' : 'os nomes da dupla'}.</p>
      {valores.slice(0,numJogadores).map((nome,i)=><div className="input-group" key={i}><label className="input-label" htmlFor={time+i}>Nome do jogador {i+1}</label><div className="input-wrapper"><User size={18} className={'input-icon icon-'+time}/><input id={time+i} className={'input-field input-'+time} value={nome} onChange={e=>atualizar(prev=>prev.map((v,j)=>j===i?e.target.value.toLocaleUpperCase('pt-BR'):v))} required maxLength={60} placeholder="Digite o nome" autoComplete="off"/></div></div>)}
      <button className="btn btn-primary wizard-next" disabled={!valores.slice(0,numJogadores).every(v=>v.trim())}>Avançar <ArrowRight size={18}/></button>
    </form>;
  };
  const ajuste = (meta: boolean) => {
    const valor = meta ? metaPontos : vulnerabilidadePontos;
    const max = meta ? 10000 : Math.min(5000,metaPontos);
    return <div className="wizard-content">
      <div className="wizard-symbol">{meta ? <Trophy size={30}/> : <AlertTriangle size={30}/>}</div>
      <h2>{meta ? 'Meta de Pontuação' : 'Vulnerabilidade'}</h2>
      <p>{meta ? 'Pontuação necessária para vencer a partida' : 'Pontos para o time entrar em vulnerabilidade'}</p>
      <output className="wizard-value">{valor.toLocaleString('pt-BR')} <small>pts</small></output>
      <input aria-label={meta?'Meta de pontuação':'Vulnerabilidade'} type="range" min={500} max={max} step={500} value={valor} className="range-slider" onChange={e=>{ const n=Number(e.target.value); if(meta){setMetaPontos(n);setVulnerabilidadePontos(v=>Math.min(v,n));}else setVulnerabilidadePontos(n); }}/>
      <div className="wizard-range-labels"><span>500</span><span>{max.toLocaleString('pt-BR')}</span></div>
      <button type="button" className="btn btn-primary wizard-next" onClick={()=>setEtapa(etapa+1)}>Avançar <ArrowRight size={18}/></button>
    </div>;
  };
  return <div className="config-container wizard-shell">
    <header className="config-header"><div className="card-title-container">
          <div className="card-title-letter">
            <span className="card-corner top-left">♠</span>
            <span className="card-letter-main">B</span>
            <span className="card-corner bottom-right">♠</span>
          </div>
          <div className="card-title-letter red-suit">
            <span className="card-corner top-left">♥</span>
            <span className="card-letter-main">U</span>
            <span className="card-corner bottom-right">♥</span>
          </div>
          <div className="card-title-letter">
            <span className="card-corner top-left">♣</span>
            <span className="card-letter-main">R</span>
            <span className="card-corner bottom-right">♣</span>
          </div>
          <div className="card-title-letter red-suit">
            <span className="card-corner top-left">♦</span>
            <span className="card-letter-main">A</span>
            <span className="card-corner bottom-right">♦</span>
          </div>
          <div className="card-title-letter">
            <span className="card-corner top-left">♠</span>
            <span className="card-letter-main">C</span>
            <span className="card-corner bottom-right">♠</span>
          </div>
          <div className="card-title-letter red-suit">
            <span className="card-corner top-left">♥</span>
            <span className="card-letter-main">O</span>
            <span className="card-corner bottom-right">♥</span>
          </div>
        </div></header>
    {etapa===0 ? <nav className="wizard-menu" aria-label="Menu principal">
      <button className="btn btn-primary wizard-menu-button" onClick={()=>setEtapa(1)}><Play size={24} fill="currentColor"/> Jogar</button>
      <button className="btn btn-secondary wizard-menu-button" onClick={()=>navigate('/leitura')}><QrCode size={24}/> Acompanhar</button>
      <button className="btn btn-secondary wizard-menu-button" onClick={()=>setEtapa(7)}><BookOpen size={24}/> Histórico</button>
    <PwaControls />
    </nav> : <>
      <div className="wizard-navigation"><button className="btn btn-secondary btn-sm" onClick={()=>setEtapa(etapa===7?0:etapa-1)}><ArrowLeft size={16}/> Voltar</button>{etapa<=6&&<span>Etapa {etapa} de 6</span>}</div>
      {etapa<=6&&<div className="wizard-progress" role="progressbar" aria-label="Progresso da configuração" aria-valuenow={etapa} aria-valuemin={0} aria-valuemax={6}>{Array.from({length:6},(_,i)=><span key={i} className={i<etapa?'complete':''}/>)}</div>}
      <section key={etapa} className="wizard-step">
        {etapa===1&&<div className="glass-panel wizard-content"><h2>Quantidade de Jogadores</h2><p>Escolha o formato da partida.</p><button className="btn btn-secondary wizard-choice" onClick={()=>escolher(1)}><User size={26}/><span>Mano a Mano <small>1 × 1</small></span><ArrowRight size={18}/></button><button className="btn btn-secondary wizard-choice" onClick={()=>escolher(2)}><Users size={26}/><span>Dupla <small>2 × 2</small></span><ArrowRight size={18}/></button></div>}
        {etapa===2&&<div className="glass-panel team-setup-card setup-azul"><div className="card-header-accent bg-azul"/>{nomes('azul')}</div>}
        {etapa===3&&<div className="glass-panel team-setup-card setup-verde"><div className="card-header-accent bg-verde"/>{nomes('verde')}</div>}
        {etapa===4&&<div className="glass-panel">{ajuste(true)}</div>}
        {etapa===5&&<div className="glass-panel">{ajuste(false)}</div>}
        {etapa===6&&<div className="glass-panel wizard-content"><div className="wizard-symbol"><Trophy size={32}/></div><h2>Tudo pronto!</h2><div className="wizard-summary"><strong className="text-azul">{jogadoresAzul.slice(0,numJogadores).join(' / ')}</strong><span>VS</span><strong className="text-verde">{jogadoresVerde.slice(0,numJogadores).join(' / ')}</strong></div><p>Meta: {metaPontos.toLocaleString('pt-BR')} pts · Vulnerabilidade: {vulnerabilidadePontos.toLocaleString('pt-BR')} pts</p><button className="btn btn-primary wizard-next" onClick={()=>onIniciar(jogadoresAzul.slice(0,numJogadores).map(n=>n.trim().toUpperCase()),jogadoresVerde.slice(0,numJogadores).map(n=>n.trim().toUpperCase()),metaPontos,vulnerabilidadePontos)}><Play size={20} fill="currentColor"/> Iniciar a Partida</button></div>}
        {etapa===7&&(partidasSalvas.length ? (<div className="glass-panel config-settings-card recent-matches-card">
          <div className="settings-header">
            <BookOpen className="settings-icon text-muted" size={22} />
            <h2>Histórico de Jogos</h2>
            <span className="history-count-badge" style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {partidasSalvas.length} jogo(s) registrado(s)
            </span>
          </div>
          <div className="settings-body recent-matches-list">
            {partidasSalvas.map((p) => {
              const nomesAzul = p.timeAzul.jogadores.map(j => j.nome).join(' / ');
              const nomesVerde = p.timeVerde.jogadores.map(j => j.nome).join(' / ');
              const finalizada = p.status === 'finalizado';

              return (
                <div key={p.id} className="recent-match-item">
                  <div className="recent-match-info">
                    <div className="recent-match-teams">
                      <span className="team-blue-text">{nomesAzul}</span>
                      <span className="vs-divider">VS</span>
                      <span className="team-green-text">{nomesVerde}</span>
                    </div>
                    <div className="recent-match-details">
                      <span className="recent-match-score">
                        {p.timeAzul.pontuacaoTotal} pts vs {p.timeVerde.pontuacaoTotal} pts
                      </span>
                      <span className="recent-match-date">{p.data}</span>
                      {finalizada && p.vencedor && (
                        <span className={`recent-match-winner-tag text-${p.vencedor}`}>
                          🏆 {p.vencedor === 'azul' ? nomesAzul : nomesVerde}
                        </span>
                      )}
                      <span className={`recent-match-status-tag ${finalizada ? 'status-finished' : 'status-ongoing'}`}>
                        {finalizada ? 'Finalizada' : 'Em Andamento'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${finalizada ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => codigosRemotos[p.id] ? navigate('/leitura/' + codigosRemotos[p.id]) : onCarregarPartida(p)}
                  >
                    {finalizada ? 'Acessar Partida' : 'Continuar Partida'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>) : <div className="glass-panel wizard-content"><h2>Histórico</h2><p>Nenhuma partida registrada.</p></div>)}
      </section>
    </>}
  </div>;
};
