import type { PartidaSalva } from '../App';

// Histórico de jogos salvo diretamente no código da aplicação
export const HISTORICO_JOGOS: PartidaSalva[] = [
  {
    id: '1731697200000',
    data: '15/11/2026, 18:50',
    timeAzul: {
      jogadores: [{ nome: 'ERNANI' }, { nome: 'GUILHERME' }],
      pontuacaoTotal: 3000,
    },
    timeVerde: {
      jogadores: [{ nome: 'OPONENTE 1' }, { nome: 'OPONENTE 2' }],
      pontuacaoTotal: 1850,
    },
    rodadas: [
      {
        numero: 1,
        pontosAzul: 750,
        pontosVerde: 450,
        acumuladoAzul: 750,
        acumuladoVerde: 450,
      },
      {
        numero: 2,
        pontosAzul: 800,
        pontosVerde: 500,
        acumuladoAzul: 1550,
        acumuladoVerde: 950,
      },
      {
        numero: 3,
        pontosAzul: 650,
        pontosVerde: 400,
        acumuladoAzul: 2200,
        acumuladoVerde: 1350,
      },
      {
        numero: 4,
        pontosAzul: 800,
        pontosVerde: 500,
        acumuladoAzul: 3000,
        acumuladoVerde: 1850,
      },
    ],
    metaPontos: 3000,
    pontosVulnerabilidade: 1500,
    status: 'finalizado',
    vencedor: 'azul',
  },
];

