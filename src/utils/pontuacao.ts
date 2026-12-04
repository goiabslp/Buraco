import type { Equipe, Rodada } from '../App';

// Arredonda +5 pts quando o resultado geral termina em 5 (ex: 255 -> 260) para terminar sempre com 0
export const arredondarTerminadoEm5 = (valor: number): number => {
  return Math.abs(valor) % 10 === 5 ? valor + 5 : valor;
};

// Calcula a soma bruta das rodadas de uma equipe (mantendo os lançamentos exatos)
export const somarRodadasBruto = (rodadas: Rodada[], time: 'azul' | 'verde'): number => {
  return rodadas.reduce((acc, r) => acc + (time === 'azul' ? r.pontosAzul : r.pontosVerde), 0);
};

interface PartidaNormalizavel {
  status: string;
  timeAzul: Equipe;
  timeVerde: Equipe;
  rodadas: Rodada[];
}

/**
 * Corrige partidas em andamento mantendo os lançamentos das rodadas exatamente como lançados
 * e aplicando o arredondamento de +5 pontos apenas no resultado final geral quando terminar em 5.
 */
export const normalizarPartidaEmAndamento = <T extends PartidaNormalizavel>(partida: T): T => {
  if (partida.status !== 'jogando') {
    return partida;
  }

  const rodadas = Array.isArray(partida.rodadas) ? partida.rodadas : [];

  if (rodadas.length === 0) {
    const totalAzul = arredondarTerminadoEm5(partida.timeAzul.pontuacaoTotal);
    const totalVerde = arredondarTerminadoEm5(partida.timeVerde.pontuacaoTotal);

    if (totalAzul === partida.timeAzul.pontuacaoTotal && totalVerde === partida.timeVerde.pontuacaoTotal) {
      return partida;
    }

    return {
      ...partida,
      timeAzul: { ...partida.timeAzul, pontuacaoTotal: totalAzul },
      timeVerde: { ...partida.timeVerde, pontuacaoTotal: totalVerde },
    };
  }

  let somaBrutaAzul = 0;
  let somaBrutaVerde = 0;
  let houveAlteracao = false;

  const rodadasAtualizadas: Rodada[] = rodadas.map((r) => {
    somaBrutaAzul += r.pontosAzul;
    somaBrutaVerde += r.pontosVerde;

    const acumuladoAzul = arredondarTerminadoEm5(somaBrutaAzul);
    const acumuladoVerde = arredondarTerminadoEm5(somaBrutaVerde);

    if (acumuladoAzul !== r.acumuladoAzul || acumuladoVerde !== r.acumuladoVerde) {
      houveAlteracao = true;
    }

    return {
      ...r,
      acumuladoAzul,
      acumuladoVerde,
    };
  });

  const totalGeralAzul = arredondarTerminadoEm5(somaBrutaAzul);
  const totalGeralVerde = arredondarTerminadoEm5(somaBrutaVerde);

  if (
    !houveAlteracao &&
    partida.timeAzul.pontuacaoTotal === totalGeralAzul &&
    partida.timeVerde.pontuacaoTotal === totalGeralVerde
  ) {
    return partida;
  }

  return {
    ...partida,
    rodadas: rodadasAtualizadas,
    timeAzul: { ...partida.timeAzul, pontuacaoTotal: totalGeralAzul },
    timeVerde: { ...partida.timeVerde, pontuacaoTotal: totalGeralVerde },
  };
};
