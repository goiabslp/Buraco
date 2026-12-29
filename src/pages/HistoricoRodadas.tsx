import { ChevronDown } from 'lucide-react';
import type { Equipe, JogadorOrdem, Rodada } from '../App';
import { arredondarTerminadoEm5, detalharRodada, somarRodadasBruto } from '../utils/pontuacao';
import './historicoRodadas.css';
import { carteadorDaRodada } from '../utils/ordem';

interface HistoricoRodadasProps {
  rodadas: Rodada[];
  timeAzul: Equipe;
  timeVerde: Equipe;
  ordemJogadores?: JogadorOrdem[];
  metaPontos: number;
  pontosVulnerabilidade: number;
}

const pontos = (valor: number) => (valor > 0 ? '+' : '') + valor + ' pts';

export function HistoricoRodadas({ rodadas, timeAzul, timeVerde, ordemJogadores, metaPontos, pontosVulnerabilidade }: HistoricoRodadasProps) {
  if (!rodadas.length) {
    return <div className="sem-rodadas">Nenhuma rodada finalizada ainda. Lance a pontuação de ambos os times para computar a rodada.</div>;
  }

  const equipes = [
    { time: 'azul' as const, nome: 'Time Azul', equipe: timeAzul },
    { time: 'verde' as const, nome: 'Time Verde', equipe: timeVerde },
  ];
  const limite = pontosVulnerabilidade || 1500;

  return (
    <div className="history-reports">
      <div className="history-round-list">
        {rodadas.map((r, indice) => {
          const carteador = r.carteador ?? carteadorDaRodada(ordemJogadores, r.numero);
          return (
            <details className="history-round" key={r.numero}>
              <summary className="history-round-trigger">
                <span className="history-round-heading">
                  <strong>Rodada {r.numero}</strong>
                  {carteador && <small>Baralho: {carteador.nome}</small>}
                </span>
                <span className="history-round-scores">
                  <span className="text-azul" aria-label={'Time azul: ' + pontos(r.pontosAzul)}>{pontos(r.pontosAzul)}</span>
                  <span className="history-vs">×</span>
                  <span className="text-verde" aria-label={'Time verde: ' + pontos(r.pontosVerde)}>{pontos(r.pontosVerde)}</span>
                </span>
                <ChevronDown size={18} aria-hidden="true" className="history-chevron" />
              </summary>
              <div className="round-report-grid history-report-grid">
                {equipes.map(({time, nome, equipe}) => {
                  const d = detalharRodada(r, time);
                  const brutoAcumulado = somarRodadasBruto(rodadas.slice(0, indice + 1), time);
                  const ajuste = d.acumulado === arredondarTerminadoEm5(brutoAcumulado) ? d.acumulado - brutoAcumulado : 0;
                  return (
                    <div key={time} className={'round-report-card card-' + time}>
                      <div className={'round-report-team-name text-' + time}>
                        {nome}
                        <small>{equipe.jogadores.map(j => j.nome).join(' / ')}</small>
                      </div>
                      <div className="round-report-rows">
                        {d.lancamentos ? d.lancamentos.map((valor, i) => (
                          <div className="round-report-row" key={i}>
                            <span className="report-row-label">{d.atalho ? 'Atalho -300' : i === 0 ? 'Mesa' : 'Cartas'}</span>
                            <span className="report-row-value">{pontos(valor)}</span>
                          </div>
                        )) : <p className="history-legacy-note">Lançamentos individuais não registrados nesta rodada.</p>}
                        <div className="round-report-row">
                          <span className="report-row-label">Pontuação bruta</span>
                          <span className="report-row-value">{pontos(d.bruto)}</span>
                        </div>
                        <div className="round-report-row">
                          <span className="report-row-label">Pagar mão</span>
                          <span className={'report-row-value ' + (d.mao ? 'text-danger' : 'text-muted')}>{pontos(-d.mao)}</span>
                        </div>
                        <div className="round-report-row">
                          <span className="report-row-label">Pagar morto</span>
                          <span className={'report-row-value ' + (d.morto ? 'text-danger' : 'text-muted')}>{pontos(d.morto ? -100 : 0)}</span>
                        </div>
                        <div className="round-report-row report-row-total">
                          <span className="report-row-label">Total da rodada</span>
                          <span className={'report-row-value text-' + time}>{pontos(d.total)}</span>
                        </div>
                        {ajuste !== 0 && <div className="round-report-row">
                          <span className="report-row-label">Arredondamento do acumulado</span>
                          <span className="report-row-value">{pontos(ajuste)}</span>
                        </div>}
                        <div className="round-report-row report-row-acc">
                          <span className="report-row-label">Placar após a rodada</span>
                          <span className="report-row-value">{d.acumulado} pts</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
      <section className="history-match-summary" aria-label="Resumo da partida">
        <h4>Resumo da partida</h4>
        <div className="history-summary-grid">
          {equipes.map(({time, nome, equipe}) => {
            const total = equipe.pontuacaoTotal;
            const outro = time === 'azul' ? timeVerde.pontuacaoTotal : timeAzul.pontuacaoTotal;
            return <div className={'round-report-card card-' + time} key={time}>
              <strong className={'text-' + time}>{nome}</strong>
              <div className="round-report-row"><span className="report-row-label">Acumulado</span><span className="report-row-value">{total} pts</span></div>
              <div className="round-report-row"><span className="report-row-label">Vantagem</span><span className="report-row-value">{Math.max(0, total - outro)} pts</span></div>
              <div className="round-report-row"><span className="report-row-label">Vulnerabilidade</span><span className="report-row-value">{total >= limite ? 'Vulnerável' : 'Faltam ' + (limite - total) + ' pts'}</span></div>
              <div className="round-report-row"><span className="report-row-label">Meta</span><span className="report-row-value">{total >= metaPontos ? 'Atingida' : 'Faltam ' + (metaPontos - total) + ' pts'}</span></div>
            </div>;
          })}
        </div>
      </section>
    </div>
  );
}
