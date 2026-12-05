import React, { useState, useEffect } from 'react';
import { Undo2, RotateCcw, Plus, Trophy, Award, AlertTriangle, CheckCircle2, Trash2, X, ChevronUp, ChevronDown, Users, List } from 'lucide-react';
import { arredondarTerminadoEm5, somarRodadasBruto } from '../utils/pontuacao';
import type { Equipe, Rodada, JogadorOrdem } from '../App';

interface PartidaPageProps {
  compartilhamento?: React.ReactNode;
  timeAzul: Equipe;
  timeVerde: Equipe;
  rodadas: Rodada[];
  metaPontos: number;
  pontosVulnerabilidade: number;
  status: 'jogando' | 'finalizado';
  vencedor: 'azul' | 'verde' | null;
  pontosTemporariosAzul: number[];
  pontosTemporariosVerde: number[];
  pagarMaoAzul: number;
  pagarMaoVerde: number;
  pagarMortoAzul: boolean;
  pagarMortoVerde: boolean;
  ordemJogadores: JogadorOrdem[];
  ordemDefinida?: boolean;
  onSalvarOrdem: (novaOrdem: JogadorOrdem[]) => void;
  onLancarPontos: (time: 'azul' | 'verde', pontos: number) => void;
  onAtalhoMenos300: (time: 'azul' | 'verde') => void;
  onDefinirPagarMao: (time: 'azul' | 'verde', valor: number) => void;
  onAlternarPagarMorto: (time: 'azul' | 'verde') => void;
  onConfirmarRodada: () => void;
  onDesfazer: () => void;
  onReiniciar: () => void;
  onNovaPartidaMesmosJogadores: () => void;
  onLimparPontos: (time: 'azul' | 'verde') => void;
}

export const PartidaPage: React.FC<PartidaPageProps> = ({
  compartilhamento,
  timeAzul,
  timeVerde,
  rodadas,
  metaPontos,
  pontosVulnerabilidade,
  status,
  vencedor,
  pontosTemporariosAzul,
  pontosTemporariosVerde,
  pagarMaoAzul,
  pagarMaoVerde,
  pagarMortoAzul,
  pagarMortoVerde,
  ordemJogadores,
  ordemDefinida,
  onSalvarOrdem,
  onLancarPontos,
  onAtalhoMenos300,
  onDefinirPagarMao,
  onAlternarPagarMorto,
  onConfirmarRodada,
  onDesfazer,
  onReiniciar,
  onNovaPartidaMesmosJogadores,
  onLimparPontos,
}) => {
  // Estados locais para controlar o Modal de Pontuação
  const [modalAberto, setModalAberto] = useState(false);
  const [modalTime, setModalTime] = useState<'azul' | 'verde' | null>(null);
  const [pontosInput, setPontosInput] = useState<string>('');

  // Estados locais para controlar o Modal de Pagar Mão
  const [modalMaoAberto, setModalMaoAberto] = useState(false);
  const [modalMaoTime, setModalMaoTime] = useState<'azul' | 'verde' | null>(null);
  const [maoInput, setMaoInput] = useState<string>('');
  const [maoErro, setMaoErro] = useState<string>('');

  // Estados locais para controlar confirmação de reiniciar
  const [confirmarReiniciarAberto, setConfirmarReiniciarAberto] = useState(false);

  // Estado local para confirmação de Nova Partida (perguntar se continua com os mesmos jogadores)
  const [modalNovaPartidaAberto, setModalNovaPartidaAberto] = useState(false);

  // Estado local para exibir/ocultar a tabela de rodadas no mobile
  const [historicoAberto, setHistoricoAberto] = useState(false);

  // Estado local para controlar o Modal de Relatório Final da Rodada
  const [modalRelatorioAberto, setModalRelatorioAberto] = useState(false);

  // Estado local para controlar se o modal de vitória está aberto
  const [modalVencedorAberto, setModalVencedorAberto] = useState(true);

  // Estados para o modal de organização dos jogadores (1 a 4)
  const [modalOrdemAberto, setModalOrdemAberto] = useState(!ordemDefinida && ordemJogadores.length > 0);
  const [ordemEdicao, setOrdemEdicao] = useState<JogadorOrdem[]>(ordemJogadores);

  useEffect(() => {
    setOrdemEdicao(ordemJogadores);
  }, [ordemJogadores]);

  useEffect(() => {
    if (!ordemDefinida && ordemJogadores.length > 0) {
      setModalOrdemAberto(true);
    }
  }, [ordemDefinida, ordemJogadores.length]);

  const handleMoverJogador = (index: number, direcao: 'cima' | 'baixo') => {
    const novoIndex = direcao === 'cima' ? index - 1 : index + 1;
    if (novoIndex < 0 || novoIndex >= ordemEdicao.length) return;

    const novaLista = [...ordemEdicao];
    const temp = novaLista[index];
    novaLista[index] = novaLista[novoIndex];
    novaLista[novoIndex] = temp;

    const reordenada = novaLista.map((j, i) => ({
      ...j,
      numero: i + 1,
    }));

    setOrdemEdicao(reordenada);
  };

  const handleConfirmarOrdem = () => {
    onSalvarOrdem(ordemEdicao);
    setModalOrdemAberto(false);
  };

  // Efeito para reabrir o modal sempre que o status se tornar finalizado
  useEffect(() => {
    if (status === 'finalizado') {
      setModalVencedorAberto(true);
    }
  }, [status]);

  // Estados para animação dos placares
  const [animarAzul, setAnimarAzul] = useState(false);
  const [animarVerde, setAnimarVerde] = useState(false);

  // Verificação de avanço: cada equipe deve adicionar 2x os pontos na mesma rodada, exceto quando aciona o atalho de -300 (inserção única)
  const azulCompleto = pontosTemporariosAzul.length === 2 || (pontosTemporariosAzul.length === 1 && pontosTemporariosAzul[0] === -300);
  const verdeCompleto = pontosTemporariosVerde.length === 2 || (pontosTemporariosVerde.length === 1 && pontosTemporariosVerde[0] === -300);
  const temAmbosLancamentos = azulCompleto && verdeCompleto;

  const formatarLancamentos = (pontos: number[]) => {
    if (pontos.length === 1 && pontos[0] === -300) return '-300';
    if (pontos.length < 2) return '';
    const [p1, p2] = pontos;
    const sinal = p2 >= 0 ? `+ ${p2}` : `- ${Math.abs(p2)}`;
    return `${p1} ${sinal}`;
  };

  // Verificação de Vulnerabilidade com fallback de segurança (equipe atingiu ou superou o limite)
  const limiteVulnerabilidade = pontosVulnerabilidade || 1500;
  const azulVulneravel = timeAzul.pontuacaoTotal >= limiteVulnerabilidade;
  const verdeVulneravel = timeVerde.pontuacaoTotal >= limiteVulnerabilidade;

  // Efeito para disparar animação de alteração do total do Time Azul
  useEffect(() => {
    if (timeAzul.pontuacaoTotal !== 0) {
      setAnimarAzul(true);
      const timer = setTimeout(() => setAnimarAzul(false), 600);
      return () => clearTimeout(timer);
    }
  }, [timeAzul.pontuacaoTotal]);

  // Efeito para disparar animação de alteração do total do Time Verde
  useEffect(() => {
    if (timeVerde.pontuacaoTotal !== 0) {
      setAnimarVerde(true);
      const timer = setTimeout(() => setAnimarVerde(false), 600);
      return () => clearTimeout(timer);
    }
  }, [timeVerde.pontuacaoTotal]);

  // Nomes formatados segundo a Regra dos Nomes
  const formatarNomesEquipe = (equipe: Equipe) => {
    if (equipe.jogadores.length === 1) {
      return equipe.jogadores[0].nome;
    }
    return equipe.jogadores.map(j => j.nome).join(' / ');
  };

  const nomeAzulExibicao = formatarNomesEquipe(timeAzul);
  const nomeVerdeExibicao = formatarNomesEquipe(timeVerde);

  // Abre modal para pontuar um time específico
  const abrirModalPontuacao = (time: 'azul' | 'verde') => {
    setModalTime(time);
    setPontosInput('');
    setModalAberto(true);
  };

  // Trata a mudança do input de pontos aceitando apenas formato de sinal opcional seguido de dígitos
  const handleMudarPontosInput = (valor: string) => {
    const regex = /^[+-]?\d*$/;
    if (regex.test(valor)) {
      setPontosInput(valor);
    }
  };

  // Confirma e envia os pontos do modal
  const handleConfirmarPontos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTime) return;
    
    const valorTratado = pontosInput.trim();
    if (valorTratado === '' || valorTratado === '+' || valorTratado === '-') return;

    const valor = parseInt(valorTratado, 10);
    if (isNaN(valor)) return;

    const atuais = modalTime === 'azul' ? pontosTemporariosAzul : pontosTemporariosVerde;
    if (atuais.length === 0 && valor === -300) {
      onAtalhoMenos300(modalTime);
    } else {
      onLancarPontos(modalTime, valor);
    }
    setModalAberto(false);
    setModalTime(null);
  };

  const handleAtalhoMenos300 = (time: 'azul' | 'verde') => {
    onAtalhoMenos300(time);
  };

  // Abre modal de Pagar Mão para um time específico
  const abrirModalMao = (time: 'azul' | 'verde') => {
    const valorAtual = time === 'azul' ? pagarMaoAzul : pagarMaoVerde;
    setModalMaoTime(time);
    setMaoInput(valorAtual > 0 ? String(valorAtual) : '');
    setMaoErro('');
    setModalMaoAberto(true);
  };

  // Aceita apenas dígitos positivos no campo de Pagar Mão
  const handleMudarMaoInput = (valor: string) => {
    if (/^\d*$/.test(valor)) {
      setMaoInput(valor);
      if (maoErro) setMaoErro('');
    }
  };

  // Valida que o valor termina em 0 ou 5 (múltiplo de 5) e aplica o débito
  const handleConfirmarMao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMaoTime) return;

    const valorTratado = maoInput.trim();
    if (valorTratado === '') {
      setMaoErro('Digite um valor de pontos (ex: 100 ou 195).');
      return;
    }

    const valor = parseInt(valorTratado, 10);
    if (isNaN(valor) || valor <= 0) {
      setMaoErro('O valor deve ser maior que zero.');
      return;
    }

    if (valor % 5 !== 0) {
      setMaoErro('O valor deve terminar em 0 ou 5 (ex: 100 ou 195).');
      return;
    }

    onDefinirPagarMao(modalMaoTime, valor);
    setModalMaoAberto(false);
    setModalMaoTime(null);
    setMaoErro('');
  };

  const rodadaAtual = rodadas.length + 1;
  const totalJogadores = ordemJogadores.length || 4;
  const indiceCarteador = (rodadaAtual - 1) % totalJogadores;
  const carteadorAtual = ordemJogadores && ordemJogadores.length > 0 ? ordemJogadores[indiceCarteador] : null;

  // Renderização da tabela de rodadas acumuladas
  const renderTabelaRodadas = () => {
    if (rodadas.length === 0) {
      return (
        <div className="sem-rodadas">
          Nenhuma rodada finalizada ainda. Lance a pontuação de ambos os times para computar a rodada.
        </div>
      );
    }

    const totalAzul = timeAzul.pontuacaoTotal;
    const totalVerde = timeVerde.pontuacaoTotal;
    const limiteVulnerabilidade = pontosVulnerabilidade || 1500;

    const faltaVulnerarAzul = Math.max(0, limiteVulnerabilidade - totalAzul);
    const faltaVulnerarVerde = Math.max(0, limiteVulnerabilidade - totalVerde);

    const faltaMetaAzul = Math.max(0, metaPontos - totalAzul);
    const faltaMetaVerde = Math.max(0, metaPontos - totalVerde);

    return (
      <div className="table-responsive">
        <table className="rounds-table">
          <thead>
            <tr>
              <th>Rodada</th>
              <th>Dá as Cartas</th>
              <th>Time Azul ({nomeAzulExibicao})</th>
              <th>Time Verde ({nomeVerdeExibicao})</th>
            </tr>
          </thead>
          <tbody>
            {rodadas.map((r) => {
              const azulPositivo = r.pontosAzul >= 0;
              const verdePositivo = r.pontosVerde >= 0;
              const idxCarteadorRodada = (r.numero - 1) % totalJogadores;
              const carteadorRodada = ordemJogadores && ordemJogadores.length > 0 ? ordemJogadores[idxCarteadorRodada] : null;

              return (
                <tr key={r.numero} className="round-row">
                  <td className="round-num">RD {r.numero}</td>
                  <td className="round-dealer-cell">
                    {carteadorRodada ? (
                      <span className={`round-dealer-tag dealer-tag-${carteadorRodada.time}`}>
                        🎴 {carteadorRodada.nome} (#{carteadorRodada.numero})
                      </span>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                  <td className={`round-score-change ${azulPositivo ? 'positivo' : 'negativo'}`}>
                    <div>{azulPositivo ? `+${r.pontosAzul}` : r.pontosAzul}</div>
                    {((r.maoAzul && r.maoAzul > 0) || r.mortoAzul) && (
                      <div className="round-penalties">
                        {r.maoAzul && r.maoAzul > 0 && (
                          <span className="round-penalty-tag">Mão: -{r.maoAzul}</span>
                        )}
                        {r.mortoAzul && (
                          <span className="round-penalty-tag">Morto: -100</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className={`round-score-change ${verdePositivo ? 'positivo' : 'negativo'}`}>
                    <div>{verdePositivo ? `+${r.pontosVerde}` : r.pontosVerde}</div>
                    {((r.maoVerde && r.maoVerde > 0) || r.mortoVerde) && (
                      <div className="round-penalties">
                        {r.maoVerde && r.maoVerde > 0 && (
                          <span className="round-penalty-tag">Mão: -{r.maoVerde}</span>
                        )}
                        {r.mortoVerde && (
                          <span className="round-penalty-tag">Morto: -100</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="tfoot-row tfoot-total">
              <td className="tfoot-metric" colSpan={2}>TOTAL ACUMULADO</td>
              <td className="tfoot-val azul-acc">{totalAzul} pts</td>
              <td className="tfoot-val verde-acc">{totalVerde} pts</td>
            </tr>
            <tr className="tfoot-row tfoot-diferenca">
              <td className="tfoot-metric" colSpan={2}>DIFERENÇA ATUAL</td>
              <td className="tfoot-val azul-acc" style={{ color: totalAzul > totalVerde ? '#60a5fa' : 'var(--text-muted)', fontWeight: totalAzul > totalVerde ? 800 : 'normal' }}>
                {totalAzul > totalVerde ? `+${totalAzul - totalVerde} pts` : totalAzul === totalVerde ? '0 pts' : '-'}
              </td>
              <td className="tfoot-val verde-acc" style={{ color: totalVerde > totalAzul ? '#34d399' : 'var(--text-muted)', fontWeight: totalVerde > totalAzul ? 800 : 'normal' }}>
                {totalVerde > totalAzul ? `+${totalVerde - totalAzul} pts` : totalAzul === totalVerde ? '0 pts' : '-'}
              </td>
            </tr>
            <tr className="tfoot-row tfoot-vulnerabilidade">
              <td className="tfoot-metric" colSpan={2}>FALTA P/ VULNERAR (Meta: {limiteVulnerabilidade})</td>
              <td className={`tfoot-val ${faltaVulnerarAzul === 0 ? 'vulneravel-texto' : 'azul-acc'}`}>
                {faltaVulnerarAzul === 0 ? 'VULNERÁVEL' : `${faltaVulnerarAzul} pts`}
              </td>
              <td className={`tfoot-val ${faltaVulnerarVerde === 0 ? 'vulneravel-texto' : 'verde-acc'}`}>
                {faltaVulnerarVerde === 0 ? 'VULNERÁVEL' : `${faltaVulnerarVerde} pts`}
              </td>
            </tr>
            <tr className="tfoot-row tfoot-meta">
              <td className="tfoot-metric" colSpan={2}>RESTANTE PARA VITÓRIA (Meta: {metaPontos})</td>
              <td className={`tfoot-val ${faltaMetaAzul === 0 ? 'meta-atingida-texto' : 'azul-acc'}`}>
                {faltaMetaAzul === 0 ? 'META ATINGIDA' : `${faltaMetaAzul} pts`}
              </td>
              <td className={`tfoot-val ${faltaMetaVerde === 0 ? 'meta-atingida-texto' : 'verde-acc'}`}>
                {faltaMetaVerde === 0 ? 'META ATINGIDA' : `${faltaMetaVerde} pts`}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  return (
    <div className="partida-container match-viewport">
      <div className="match-content">
      {/* CABEÇALHO */}
      <header className="partida-header glass-panel">
        <div className="header-meta">
          <div className="header-meta-item">
            <span className="meta-label">Meta do Jogo</span>
            <span className="meta-value value-trophy">
              <Trophy size={14} className="icon-trophy" /> {metaPontos} pts
            </span>
          </div>
          
          {/* Título BURACO em formato de cartas compactas */}
          <div className="card-title-container">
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
          </div>

          <div className="header-round-badge">
            <span className="round-label">Rodada Atual</span>
            <span className="round-value">{rodadaAtual}</span>
            {compartilhamento}
          </div>
        </div>

        {/* INDICADOR DE QUEM DÁ AS CARTAS NA RODADA */}
        {carteadorAtual && (
          <div className="dealer-banner">
            <div className="dealer-info">
              <span className="dealer-icon">🎴</span>
              <div className="dealer-text-single">
                <span className="dealer-baralho-label">BARALHO:</span>
                <span className={`dealer-player-highlight text-${carteadorAtual.time}`}>
                  {carteadorAtual.nome.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PLACAR PRINCIPAL */}
        <div className="scoreboard-grid">
          {/* Time Azul */}
          <div className={`score-team-panel panel-azul ${azulVulneravel ? 'vulneravel-active' : ''}`}>
            <h2 className="team-names text-azul">{nomeAzulExibicao}</h2>
            <div className={`score-display text-azul ${animarAzul ? 'score-change' : ''}`}>
              {timeAzul.pontuacaoTotal}
            </div>
            <div className="team-indicator indicator-azul"></div>
            {azulVulneravel && <span className="tag-vulneravel">VULNERÁVEL</span>}
          </div>

          <div className="scoreboard-vs">VS</div>

          {/* Time Verde */}
          <div className={`score-team-panel panel-verde ${verdeVulneravel ? 'vulneravel-active' : ''}`}>
            <h2 className="team-names text-verde">{nomeVerdeExibicao}</h2>
            <div className={`score-display text-verde ${animarVerde ? 'score-change' : ''}`}>
              {timeVerde.pontuacaoTotal}
            </div>
            <div className="team-indicator indicator-verde"></div>
            {verdeVulneravel && <span className="tag-vulneravel">VULNERÁVEL</span>}
          </div>
        </div>
      </header>

      {/* BANNER DE PARTIDA FINALIZADA (exibido quando o modal é fechado) */}
      {status === 'finalizado' && vencedor && !modalVencedorAberto && (
        <div className="finished-banner glass-panel fade-in">
          <div className="finished-banner-content">
            <Trophy className="finished-trophy-icon" size={26} />
            <div className="finished-banner-text">
              <span className="finished-banner-title">Partida Finalizada!</span>
              <span className="finished-banner-desc">
                Campeão: <strong className={`text-${vencedor}`}>{vencedor === 'azul' ? nomeAzulExibicao : nomeVerdeExibicao}</strong> ({vencedor === 'azul' ? timeAzul.pontuacaoTotal : timeVerde.pontuacaoTotal} pts) vs {vencedor === 'azul' ? nomeVerdeExibicao : nomeAzulExibicao} ({vencedor === 'azul' ? timeVerde.pontuacaoTotal : timeAzul.pontuacaoTotal} pts)
              </span>
            </div>
          </div>
          <div className="finished-banner-actions">
            <button 
              type="button" 
              className="btn btn-warning btn-sm"
              onClick={() => setModalVencedorAberto(true)}
              title="Reabrir tela de comemoração do vencedor"
            >
              <Trophy size={14} /> Ver Campeão
            </button>
            <button 
              type="button" 
              className={`btn ${vencedor === 'azul' ? 'btn-azul' : 'btn-verde'} btn-sm`}
              onClick={() => setModalNovaPartidaAberto(true)}
            >
              Nova Partida
            </button>
          </div>
        </div>
      )}

      {/* TOTAL PARCIAL DA RODADA ATUAL (ATUALIZADO CONFORME INSERÇÃO DE CADA TIME) */}
      <div className="glass-panel round-live-summary">
        <div className="round-live-item item-azul">
          <span className="round-live-label">Rodada {rodadaAtual} • Azul</span>
          <strong className="round-live-value text-azul">
            {(() => {
              const total =
                pontosTemporariosAzul.reduce((acc, v) => acc + v, 0) -
                pagarMaoAzul -
                (pagarMortoAzul ? 100 : 0);
              return `${total > 0 ? `+${total}` : total} pts`;
            })()}
          </strong>
        </div>

        <div className="round-live-divider" aria-hidden="true"></div>

        <div className="round-live-item item-verde">
          <span className="round-live-label">Rodada {rodadaAtual} • Verde</span>
          <strong className="round-live-value text-verde">
            {(() => {
              const total =
                pontosTemporariosVerde.reduce((acc, v) => acc + v, 0) -
                pagarMaoVerde -
                (pagarMortoVerde ? 100 : 0);
              return `${total > 0 ? `+${total}` : total} pts`;
            })()}
          </strong>
        </div>
      </div>

      {/* ÁREA DE CONTROLES E LANÇAMENTO */}
      <div className="controls-grid">
        {(['azul', 'verde'] as const).map((time) => {
          const isAzul = time === 'azul';
          const vulneravel = isAzul ? azulVulneravel : verdeVulneravel;
          const pontosTemp = isAzul ? pontosTemporariosAzul : pontosTemporariosVerde;
          const completo = isAzul ? azulCompleto : verdeCompleto;
          const maoValor = isAzul ? pagarMaoAzul : pagarMaoVerde;
          const mortoPago = isAzul ? pagarMortoAzul : pagarMortoVerde;
          const somaBase = pontosTemp.reduce((acc, v) => acc + v, 0);
          const temAlgoLancado = pontosTemp.length > 0 || maoValor > 0 || mortoPago;

          return (
            <div key={time} className={`glass-panel control-card card-${time} ${vulneravel ? 'vulneravel-active' : ''}`}>
              <div className={`control-card-header ${vulneravel ? 'bg-danger' : `bg-${time}-accent`}`}></div>
              <div className="control-card-body">
                {vulneravel && <span className="tag-vulneravel">VULNERÁVEL</span>}
                <h3>{isAzul ? 'Time Azul' : 'Time Verde'}</h3>

                {/* Indicador de pontos lançados na rodada (débitos de Mão/Morto computam apenas no bloco acima) */}
                {pontosTemp.length > 0 && (
                  <div className="round-status-box">
                    <div className="round-status-content">
                      {pontosTemp.length === 1 && pontosTemp[0] === -300 ? (
                        <div className={`status-launched-${time}`}>
                          <CheckCircle2 size={16} /> Lançado: <span>-300 pts</span>
                        </div>
                      ) : pontosTemp.length === 1 ? (
                        <div className={`status-launched-${time}`}>
                          <CheckCircle2 size={16} /> 1º Lançamento: <span>{pontosTemp[0]} pts</span>
                        </div>
                      ) : (
                        <div className={`status-launched-${time}`}>
                          <CheckCircle2 size={16} /> Lançado: <span>{somaBase} pts</span> ({formatarLancamentos(pontosTemp)})
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="control-buttons">
                  {!completo && (
                    <>
                      <button 
                        type="button" 
                        className={`btn btn-${time}`}
                        onClick={() => abrirModalPontuacao(time)}
                        disabled={status === 'finalizado'}
                      >
                        <Plus size={18} /> {pontosTemp.length === 1 ? 'Adicionar 2º Ponto' : 'Adicionar Pontos'}
                      </button>
                      
                      <button 
                        type="button" 
                        className={`btn btn-${time}-outline`}
                        onClick={() => handleAtalhoMenos300(time)}
                        disabled={status === 'finalizado'}
                      >
                        Atalho -300
                      </button>
                    </>
                  )}

                  {/* Botões de penalidade por equipe: Pagar Mão e Pagar Morto (ocultos quando -300 master está ativo) */}
                  {!(pontosTemp.length === 1 && pontosTemp[0] === -300) && (
                    <div className="penalty-buttons-row">
                      <button
                        type="button"
                        className={`btn btn-penalty ${maoValor > 0 ? 'btn-penalty-active' : ''}`}
                        onClick={() => abrirModalMao(time)}
                        disabled={status === 'finalizado'}
                        title="Debitar pontos de mão da equipe nesta rodada"
                      >
                        {maoValor > 0 ? `Mão (-${maoValor})` : 'Pagar Mão'}
                      </button>

                      <button
                        type="button"
                        className={`btn btn-penalty ${mortoPago ? 'btn-penalty-active' : ''}`}
                        onClick={() => onAlternarPagarMorto(time)}
                        disabled={status === 'finalizado'}
                        aria-pressed={mortoPago}
                        title="Penalizar a equipe com -100 pontos por pagar o morto"
                      >
                        {mortoPago ? 'Morto (-100)' : 'Pagar Morto'}
                      </button>
                    </div>
                  )}

                  {temAlgoLancado && (
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      onClick={() => onLimparPontos(time)}
                      disabled={status === 'finalizado'}
                      style={{ marginTop: '0.25rem' }}
                    >
                      <Trash2 size={16} /> Limpar Lançamento
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      </div>
      <footer className="match-dock" aria-label="Ações da partida">
      {temAmbosLancamentos && (
        <div className="confirm-round-section fade-in">
          <button
            type="button"
            className="btn btn-primary confirm-round-btn"
            onClick={() => setModalRelatorioAberto(true)}
            disabled={status === 'finalizado'}
          >
            Confirmar Lançamento
          </button>
        </div>
      )}

      {/* HISTÓRICO / TABELA DE RODADAS */}
      <section className="glass-panel history-section match-dock-actions">
        <div className="section-header">
          <h2 className="section-title">Histórico de Rodadas</h2>
          <div className="section-actions">
            {/* Botão exclusivo do mobile para abrir/fechar a tabela de rodadas */}
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-historico-mobile"
              onClick={() => setHistoricoAberto((aberto) => !aberto)}
              aria-expanded={historicoAberto}
              title="Mostrar ou ocultar a tabela de rodadas"
            >
              <List size={16} /> Rodadas
            </button>
            <button 
              type="button" 
              className="btn btn-secondary btn-sm"
              onClick={onDesfazer}
              disabled={
                rodadas.length === 0 &&
                pontosTemporariosAzul.length === 0 &&
                pontosTemporariosVerde.length === 0 &&
                pagarMaoAzul === 0 &&
                pagarMaoVerde === 0 &&
                !pagarMortoAzul &&
                !pagarMortoVerde
              }
              title="Desfazer último lançamento ou rodada"
            >
              <Undo2 size={16} /> Desfazer
            </button>
            <button 
              type="button" 
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmarReiniciarAberto(true)}
              title="Reiniciar partida do zero"
            >
              <RotateCcw size={16} /> Reiniciar
            </button>
          </div>
        </div>
      </section>
      </footer>
      {historicoAberto && <div className="modal-overlay" onClick={()=>setHistoricoAberto(false)}><div className="glass-panel modal-content match-rounds-modal" role="dialog" aria-modal="true" aria-label="Histórico de rodadas" onClick={e=>e.stopPropagation()}><button type="button" className="modal-close-btn" aria-label="Fechar rodadas" onClick={()=>setHistoricoAberto(false)}><X size={20}/></button><h3 className="modal-title">Histórico de Rodadas</h3>{renderTabelaRodadas()}</div></div>}

      {/* MODAL DE LANÇAMENTO DE PONTUAÇÃO */}
      {modalAberto && modalTime && (() => {
        const isAzul = modalTime === 'azul';
        const pontosEquipe = isAzul ? pontosTemporariosAzul : pontosTemporariosVerde;
        const maoEquipe = isAzul ? pagarMaoAzul : pagarMaoVerde;
        const mortoEquipe = isAzul ? pagarMortoAzul : pagarMortoVerde;
        const somaInseridos = pontosEquipe.reduce((acc, v) => acc + v, 0);
        const totalRodadaModal = somaInseridos - maoEquipe - (mortoEquipe ? 100 : 0);

        return (
          <div className="modal-overlay">
            <div className="glass-panel modal-content">
              <div className={`card-header-accent ${isAzul ? 'bg-azul' : 'bg-verde'}`}></div>
              <div className="modal-team-header">
                <span className={`order-team-pill pill-${modalTime}`}>
                  {isAzul ? 'Time Azul' : 'Time Verde'}
                </span>
                <h3 className="modal-title" style={{ marginTop: 0, marginBottom: 0 }}>
                  Rodada {rodadaAtual} • {pontosEquipe.length + 1}º Lançamento
                </h3>
              </div>
              <div className={`modal-players-highlight text-${modalTime}`}>
                {isAzul ? nomeAzulExibicao : nomeVerdeExibicao}
              </div>
              <div className="modal-current-score" style={{ marginBottom: '0.85rem' }}>
                Pontuação geral: <strong className={`text-${modalTime}`}>{isAzul ? timeAzul.pontuacaoTotal : timeVerde.pontuacaoTotal} pts</strong>
              </div>

              {/* Resumo da rodada atual da equipe (Pontos inseridos, Morto e Mão) */}
              <div className="modal-round-breakdown">
                <div className="modal-breakdown-title">Pontos da Rodada {rodadaAtual}</div>
                <div className="modal-breakdown-row">
                  <span>Pontos inseridos</span>
                  <strong>
                    {pontosEquipe.length > 0
                      ? `${somaInseridos >= 0 ? `+${somaInseridos}` : somaInseridos} pts (${pontosEquipe.join(' + ')})`
                      : '0 pts'}
                  </strong>
                </div>
                <div className="modal-breakdown-row">
                  <span>Morto</span>
                  <strong className={mortoEquipe ? 'text-danger' : 'text-muted'}>
                    {mortoEquipe ? '-100 pts' : '0 pts'}
                  </strong>
                </div>
                <div className="modal-breakdown-row">
                  <span>Mão</span>
                  <strong className={maoEquipe > 0 ? 'text-danger' : 'text-muted'}>
                    {maoEquipe > 0 ? `-${maoEquipe} pts` : '0 pts'}
                  </strong>
                </div>
                <div className="modal-breakdown-row modal-breakdown-total">
                  <span>Total na rodada</span>
                  <strong className={`text-${modalTime}`}>
                    {totalRodadaModal > 0 ? `+${totalRodadaModal}` : totalRodadaModal} pts
                  </strong>
                </div>
              </div>

              <form onSubmit={handleConfirmarPontos}>
                <div className="input-group">
                  <label className="input-label">Digite a pontuação</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className={`input-field ${isAzul ? 'input-azul' : 'input-verde'}`}
                    placeholder="Ex: +120 ou -300"
                    value={pontosInput}
                    onChange={(e) => handleMudarPontosInput(e.target.value)}
                    autoFocus
                    required
                  />
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setModalAberto(false);
                      setModalTime(null);
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={`btn ${isAzul ? 'btn-azul' : 'btn-verde'}`}
                  >
                    Confirmar
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL DE PAGAR MÃO */}
      {modalMaoAberto && modalMaoTime && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <div className={`card-header-accent ${modalMaoTime === 'azul' ? 'bg-azul' : 'bg-verde'}`}></div>
            <h3 className="modal-title">
              Rodada {rodadaAtual} • Pagar Mão
            </h3>
            <div className={`modal-players-highlight text-${modalMaoTime}`}>
              {modalMaoTime === 'azul' ? nomeAzulExibicao : nomeVerdeExibicao}
            </div>
            <div className="modal-current-score">
              Valor a ser debitado dos pontos da equipe nesta rodada (terminado em <strong>0</strong> ou <strong>5</strong>).
            </div>

            <form onSubmit={handleConfirmarMao}>
              <div className="input-group">
                <label className="input-label">Pontos da mão</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className={`input-field ${modalMaoTime === 'azul' ? 'input-azul' : 'input-verde'}`}
                  placeholder="Ex: 100 ou 195"
                  value={maoInput}
                  onChange={(e) => handleMudarMaoInput(e.target.value)}
                  autoFocus
                  required
                />
                {maoErro && <span className="input-error-text">{maoErro}</span>}
              </div>

              {(modalMaoTime === 'azul' ? pagarMaoAzul : pagarMaoVerde) > 0 && (
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  style={{ width: '100%', marginTop: '0.75rem' }}
                  onClick={() => {
                    onDefinirPagarMao(modalMaoTime, 0);
                    setModalMaoAberto(false);
                    setModalMaoTime(null);
                    setMaoErro('');
                  }}
                >
                  <Trash2 size={16} /> Remover Mão desta Rodada
                </button>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setModalMaoAberto(false);
                    setModalMaoTime(null);
                    setMaoErro('');
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                >
                  Debitar Mão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE REINICIALIZAÇÃO */}
      {confirmarReiniciarAberto && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content confirm-modal">
            <div className="card-header-accent bg-danger"></div>
            <div className="warning-icon-wrapper text-danger">
              <AlertTriangle size={32} />
            </div>
            <h3 className="modal-title text-center">Reiniciar Partida?</h3>
            <p className="modal-text text-center">
              Todos os nomes de jogadores, rodadas e pontuações atuais serão perdidos permanentemente. Tem certeza?
            </p>
            <div className="modal-actions full-width-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmarReiniciarAberto(false)}
              >
                Voltar ao Jogo
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setConfirmarReiniciarAberto(false);
                  onReiniciar();
                }}
              >
                Sim, Reiniciar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COMEMORATIVO / ANÚNCIO DE VENCEDOR */}
      {status === 'finalizado' && vencedor && modalVencedorAberto && (
        <div className="modal-overlay" onClick={() => setModalVencedorAberto(false)}>
          {/* Confetes / Naipes Caindo no plano de fundo do modal */}
          <div className="confetti-container">
            {Array.from({ length: 60 }).map((_, idx) => {
              const naipes = ['♠', '♥', '♦', '♣'];
              const naipe = naipes[idx % 4];
              const classeNaipe = idx % 2 === 0 ? 'red-suit' : 'blue-suit';
              
              const left = Math.random() * 100;
              const animationDelay = Math.random() * 6;
              const animationDuration = 4 + Math.random() * 5;
              const size = 16 + Math.random() * 24;
              const rotation = Math.random() * 360;
              
              return (
                <span
                  key={idx}
                  className={`confetti-item ${classeNaipe}`}
                  style={{
                    left: `${left}%`,
                    animationDelay: `${animationDelay}s`,
                    animationDuration: `${animationDuration}s`,
                    fontSize: `${size}px`,
                    transform: `rotate(${rotation}deg)`,
                  }}
                >
                  {naipe}
                </span>
              );
            })}
          </div>

          <div 
            className="glass-panel modal-content winner-modal winner-glow"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botão Fechar Modal (X) */}
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setModalVencedorAberto(false)}
              title="Fechar e ver placar completo"
              aria-label="Fechar modal de vitória"
            >
              <X size={18} />
            </button>

            <div className={`card-header-accent ${vencedor === 'azul' ? 'bg-azul' : 'bg-verde'}`}></div>
            <div className="trophy-cup-wrapper">
              <Award className={`icon-winner-${vencedor}`} size={56} />
              {/* Estrelas cintilantes */}
              <div className="sparkle sparkle-1">★</div>
              <div className="sparkle sparkle-2">✦</div>
              <div className="sparkle sparkle-3">★</div>
              <div className="sparkle sparkle-4">✦</div>
            </div>
            
            <h3 className="winner-subtitle text-center">PARABÉNS!</h3>
            <h2 className="winner-title text-center">TEMOS UM VENCEDOR!</h2>
            
            {/* Nomes da Equipe em Destaque Gigante */}
            <div className={`winner-team-name-giant text-center text-${vencedor}`}>
              {vencedor === 'azul' ? nomeAzulExibicao : nomeVerdeExibicao}
            </div>

            {/* Placar Final das Duas Equipes */}
            <div className="winner-both-scores-wrapper">
              <div className={`winner-team-score-card ${vencedor === 'azul' ? 'is-winner' : ''}`}>
                {vencedor === 'azul' && <div className="winner-crown-badge">CAMPEÃO 🏆</div>}
                <span className="winner-team-name-card text-azul">{nomeAzulExibicao}</span>
                <div className="winner-score-num text-azul">
                  {timeAzul.pontuacaoTotal} <span className="winner-score-pts-sm">PTS</span>
                </div>
              </div>

              <div className="winner-scores-divider">VS</div>

              <div className={`winner-team-score-card ${vencedor === 'verde' ? 'is-winner' : ''}`}>
                {vencedor === 'verde' && <div className="winner-crown-badge">CAMPEÃO 🏆</div>}
                <span className="winner-team-name-card text-verde">{nomeVerdeExibicao}</span>
                <div className="winner-score-num text-verde">
                  {timeVerde.pontuacaoTotal} <span className="winner-score-pts-sm">PTS</span>
                </div>
              </div>
            </div>

            <div className="winner-details-compact text-center">
              <p className="meta-info">
                Meta de pontos superada ({metaPontos} pts) em {rodadas.length} rodadas.
              </p>
            </div>

            <div className="winner-actions">
              <div className="winner-actions-secondary">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setModalVencedorAberto(false)}
                  title="Fechar modal e ver o placar completo"
                >
                  Ver Placar
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onDesfazer}
                  title="Desfazer última jogada para continuar jogando"
                >
                  <Undo2 size={14} /> Desfazer
                </button>
              </div>
              
              <button
                type="button"
                className={`btn ${vencedor === 'azul' ? 'btn-azul' : 'btn-verde'}`}
                onClick={() => setModalNovaPartidaAberto(true)}
              >
                Nova Partida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ORGANIZAÇÃO DOS JOGADORES (1 A 4) */}
      {modalOrdemAberto && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content order-modal">
            <div className="card-header-accent bg-azul"></div>
            
            <div className="order-modal-header">
              <div className="order-icon-wrapper">
                <Users size={28} className="text-azul" />
              </div>
              <h3 className="modal-title text-center">Organizar Jogadores (1 a 4)</h3>
              <p className="order-modal-subtitle text-center">
                Defina a ordem dos jogadores na mesa. Cada rodada indicará automaticamente quem deve dar as cartas nesta sequência.
              </p>
            </div>

            <div className="order-list">
              {ordemEdicao.map((jogador, index) => {
                const isPrimeiro = index === 0;
                const isUltimo = index === ordemEdicao.length - 1;

                return (
                  <div key={`${jogador.nome}-${index}`} className={`order-player-card card-${jogador.time}`}>
                    <div className="order-number-badge">
                      {jogador.numero}º
                    </div>
                    
                    <div className="order-player-details">
                      <span className="order-player-name">{jogador.nome}</span>
                      <span className={`order-team-pill pill-${jogador.time}`}>
                        {jogador.time === 'azul' ? 'Time Azul' : 'Time Verde'}
                      </span>
                    </div>

                    <div className="order-move-actions">
                      <button
                        type="button"
                        className="btn-order-move"
                        disabled={isPrimeiro}
                        onClick={() => handleMoverJogador(index, 'cima')}
                        title="Subir posição"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn-order-move"
                        disabled={isUltimo}
                        onClick={() => handleMoverJogador(index, 'baixo')}
                        title="Descer posição"
                      >
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="order-rounds-hint">
              <span className="hint-icon">💡</span>
              <span>
                <strong>Rodízio:</strong> Rd 1: {ordemEdicao[0]?.nome || 'Jogador 1'} • Rd 2: {ordemEdicao[1]?.nome || 'Jogador 2'} • Rd 3: {ordemEdicao[2]?.nome || 'Jogador 3'} • Rd 4: {ordemEdicao[3]?.nome || 'Jogador 4'}
              </span>
            </div>

            <div className="modal-actions full-width-actions" style={{ marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmarOrdem}
              >
                Confirmar Ordem
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE NOVA PARTIDA (PERGUNTAR SE DESEJA CONTINUAR COM OS MESMOS JOGADORES) */}
      {modalNovaPartidaAberto && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content new-match-modal">
            <div className="card-header-accent bg-azul"></div>
            <div className="new-match-icon-wrapper">
              <Users size={28} className="text-azul" />
            </div>
            
            <h3 className="modal-title text-center">Nova Partida</h3>
            <p className="modal-question text-center">
              Deseja continuar com os <strong>mesmos jogadores</strong>?
            </p>

            <div className="new-match-teams-preview">
              <div className="new-match-team-card card-azul">
                <span className="order-team-pill pill-azul">Time Azul</span>
                <strong className="text-azul">{nomeAzulExibicao}</strong>
              </div>
              <div className="new-match-team-card card-verde">
                <span className="order-team-pill pill-verde">Time Verde</span>
                <strong className="text-verde">{nomeVerdeExibicao}</strong>
              </div>
            </div>

            <div className="new-match-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalNovaPartidaAberto(false);
                  onNovaPartidaMesmosJogadores();
                }}
              >
                <Users size={16} /> Sim, Mesmos Jogadores
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setModalNovaPartidaAberto(false);
                  onReiniciar();
                }}
              >
                <RotateCcw size={16} /> Trocar Jogadores
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setModalNovaPartidaAberto(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RELATÓRIO FINAL DA RODADA */}
      {modalRelatorioAberto && (() => {
        const houveAlgumMorto = pagarMortoAzul || pagarMortoVerde;
        const houveAlgumaMao = pagarMaoAzul > 0 || pagarMaoVerde > 0;

        const baseAzul = pontosTemporariosAzul.reduce((acc, v) => acc + v, 0);
        const baseVerde = pontosTemporariosVerde.reduce((acc, v) => acc + v, 0);

        const totalRodadaAzul = baseAzul - pagarMaoAzul - (pagarMortoAzul ? 100 : 0);
        const totalRodadaVerde = baseVerde - pagarMaoVerde - (pagarMortoVerde ? 100 : 0);

        const geralBrutoAzul = somarRodadasBruto(rodadas, 'azul') + totalRodadaAzul;
        const geralBrutoVerde = somarRodadasBruto(rodadas, 'verde') + totalRodadaVerde;

        const novoAcumuladoAzul = arredondarTerminadoEm5(geralBrutoAzul);
        const novoAcumuladoVerde = arredondarTerminadoEm5(geralBrutoVerde);

        const arredondamentoAzul = novoAcumuladoAzul - geralBrutoAzul;
        const arredondamentoVerde = novoAcumuladoVerde - geralBrutoVerde;

        const equipesRelatorio = [
          {
            time: 'azul' as const,
            nome: nomeAzulExibicao,
            pontosTemp: pontosTemporariosAzul,
            base: baseAzul,
            mao: pagarMaoAzul,
            morto: pagarMortoAzul,
            arredondamento: arredondamentoAzul,
            totalRodada: totalRodadaAzul,
            novoAcumulado: novoAcumuladoAzul,
          },
          {
            time: 'verde' as const,
            nome: nomeVerdeExibicao,
            pontosTemp: pontosTemporariosVerde,
            base: baseVerde,
            mao: pagarMaoVerde,
            morto: pagarMortoVerde,
            arredondamento: arredondamentoVerde,
            totalRodada: totalRodadaVerde,
            novoAcumulado: novoAcumuladoVerde,
          },
        ];

        return (
          <div className="modal-overlay">
            <div className="glass-panel modal-content round-report-modal">
              <div className="card-header-accent bg-azul"></div>
              <h3 className="modal-title text-center">Relatório da Rodada {rodadaAtual}</h3>
              <p className="round-report-subtitle text-center">
                Confira os valores antes de finalizar a rodada.
              </p>

              <div className="round-report-grid">
                {equipesRelatorio.map((eq) => (
                  <div key={eq.time} className={`round-report-card card-${eq.time}`}>
                    <div className={`round-report-team-name text-${eq.time}`}>
                      {eq.nome}
                    </div>

                    <div className="round-report-rows">
                      <div className="round-report-row">
                        <span className="report-row-label">Pontuação</span>
                        <span className="report-row-value">
                          {eq.base >= 0 ? `+${eq.base}` : eq.base} pts
                          <small className="report-row-detail">
                            ({formatarLancamentos(eq.pontosTemp)})
                          </small>
                        </span>
                      </div>

                      {houveAlgumMorto && (
                        <div className="round-report-row">
                          <span className="report-row-label">Pagar Morto</span>
                          <span className={`report-row-value ${eq.morto ? 'text-danger' : 'text-muted'}`}>
                            {eq.morto ? '= -100 pts' : '0 pts'}
                          </span>
                        </div>
                      )}

                      {houveAlgumaMao && (
                        <div className="round-report-row">
                          <span className="report-row-label">Pagar Mão</span>
                          <span className={`report-row-value ${eq.mao > 0 ? 'text-danger' : 'text-muted'}`}>
                            {eq.mao > 0 ? `= -${eq.mao} pts` : '0 pts'}
                          </span>
                        </div>
                      )}

                      <div className="round-report-row report-row-total">
                        <span className="report-row-label">Total na Rodada</span>
                        <span className={`report-row-value text-${eq.time}`}>
                          {eq.totalRodada >= 0 ? `+${eq.totalRodada}` : eq.totalRodada} pts
                        </span>
                      </div>

                      {eq.arredondamento > 0 && (
                        <div className="round-report-row">
                          <span className="report-row-label">Arredondamento Geral</span>
                          <span className="report-row-value" style={{ color: '#fbbf24' }}>
                            +{eq.arredondamento} pts
                          </span>
                        </div>
                      )}

                      <div className="round-report-row report-row-acc">
                        <span className="report-row-label">Novo Placar</span>
                        <span className="report-row-value">
                          {eq.novoAcumulado} pts
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalRelatorioAberto(false)}
                >
                  Voltar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setModalRelatorioAberto(false);
                    onConfirmarRodada();
                  }}
                >
                  Confirmar Rodada
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
