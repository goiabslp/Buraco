import type { Equipe, Rodada } from '../App';

// Arredonda +5 pts quando o resultado termina em 5 (ex: 255 -> 260) para terminar sempre com 0
export const arredondarTerminadoEm5 = (valor: number): number => {
  return Math.abs(valor) % 10 === 5 ? valor + 5 : valor;
};

interface PartidaNormalizavel {
  status: string;
  timeAzul: Equipe;
  timeVerde: Equipe;
  rodadas: Rodada[];
}

/**
 * Corrige partidas em andamento que possuam pontuações terminadas em 5,
 * arredondando +5 pontos por rodada afetada e recalculando os acumulados
 * sem perder nenhum dado da partida.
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

  let acumuladoAzul = 0;
  let acumuladoVerde = 0;
  let houveAlteracao = false;

  const rodadasCorrigidas: Rodada[] = rodadas.map((r) => {
    const pontosAzul = arredondarTerminadoEm5(r.pontosAzul);
    const pontosVerde = arredondarTerminadoEm5(r.pontosVerde);
    acumuladoAzul += pontosAzul;
    acumuladoVerde += pontosVerde;

    if (
      pontosAzul !== r.pontosAzul ||
      pontosVerde !== r.pontosVerde ||
      acumuladoAzul !== r.acumuladoAzul ||
      acumuladoVerde !== r.acumuladoVerde
    ) {
      houveAlteracao = true;
    }

    return {
      ...r,
      pontosAzul,
      pontosVerde,
      acumuladoAzul,
      acumuladoVerde,
    };
  });

  if (
    !houveAlteracao &&
    partida.timeAzul.pontuacaoTotal === acumuladoAzul &&
    partida.timeVerde.pontuacaoTotal === acumuladoVerde
  ) {
    return partida;
  }

  return {
    ...partida,
    rodadas: rodadasCorrigidas,
    timeAzul: { ...partida.timeAzul, pontuacaoTotal: acumuladoAzul },
    timeVerde: { ...partida.timeVerde, pontuacaoTotal: acumuladoVerde },
  };
};
