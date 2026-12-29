import type { JogadorOrdem, Rodada } from '../App';

const indiceDaRodada = (numero: number, quantidade: number) => ((numero - 1) % quantidade + quantidade) % quantidade;

export const carteadorDaRodada = (ordem: JogadorOrdem[] | undefined, numero: number): JogadorOrdem | undefined => {
  if (!ordem?.length) return undefined;
  return ordem[indiceDaRodada(numero, ordem.length)];
};

// Exibe o rodízio na ordem real de distribuição: rodada atual, próxima, etc.
export const ordemAPartirDaRodada = (ordem: JogadorOrdem[], numero: number): JogadorOrdem[] => {
  if (!ordem.length) return [];
  const inicio = indiceDaRodada(numero, ordem.length);
  return ordem.map((_, i) => ({ ...ordem[(inicio + i) % ordem.length], numero: i + 1 }));
};

// A ordem armazenada continua baseada na rodada 1 para manter a compatibilidade
// com o placar local, o histórico salvo e a leitura ao vivo.
export const ordemParaRodadas = (sequencia: JogadorOrdem[], numero: number): JogadorOrdem[] => {
  if (!sequencia.length) return [];
  const inicio = indiceDaRodada(numero, sequencia.length);
  return sequencia.map((_, i) => ({ ...sequencia[(i - inicio + sequencia.length) % sequencia.length], numero: i + 1 }));
};

// Registra a indicação anterior antes de editar a sequência, inclusive nas
// rodadas legadas que até então eram exibidas com base na ordem da partida.
export const preservarCarteadores = (rodadas: Rodada[], ordem: JogadorOrdem[] | undefined): Rodada[] =>
  rodadas.map(rodada => {
    if (rodada.carteador) return rodada;
    const carteador = carteadorDaRodada(ordem, rodada.numero);
    return carteador ? { ...rodada, carteador: { ...carteador } } : rodada;
  });
