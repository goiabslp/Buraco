import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { CompartilharPartida, LeituraPartida, EntrarPartida } from './pages/LeituraPartida';
import { ConfigPage } from './pages/ConfigPage';
import { PartidaPage } from './pages/PartidaPage';
import { HISTORICO_JOGOS } from './data/historicoJogos';
import { arredondarTerminadoEm5, normalizarPartidaEmAndamento, somarRodadasBruto } from './utils/pontuacao';
import { carteadorDaRodada, ordemParaRodadas, preservarCarteadores } from './utils/ordem';

export interface Jogador {
  nome: string;
}

export interface Equipe {
  jogadores: Jogador[];
  pontuacaoTotal: number;
}

export interface Rodada {
  numero: number;
  pontosAzul: number;
  pontosVerde: number;
  acumuladoAzul: number;
  acumuladoVerde: number;
  lancamentosAzul?: number[];
  lancamentosVerde?: number[];
  carteador?: JogadorOrdem;
  maoAzul?: number;
  maoVerde?: number;
  mortoAzul?: boolean;
  mortoVerde?: boolean;
}

const LOCAL_STORAGE_KEY = 'buraco_score_app_state';

const normalizarPontosTemp = (val: unknown): number[] => {
  if (Array.isArray(val)) {
    return val.filter((x): x is number => typeof x === 'number');
  }
  if (typeof val === 'number') {
    return [val];
  }
  return [];
};

export interface JogadorOrdem {
  nome: string;
  time: 'azul' | 'verde';
  numero: number;
}

const ESTADO_INICIAL: JogoEstado = {
  timeAzul: { jogadores: [], pontuacaoTotal: 0 },
  timeVerde: { jogadores: [], pontuacaoTotal: 0 },
  rodadas: [],
  metaPontos: 3000,
  pontosVulnerabilidade: 1500,
  status: 'config',
  vencedor: null,
  pontosTemporariosAzul: [],
  pontosTemporariosVerde: [],
  pagarMaoAzul: 0,
  pagarMaoVerde: 0,
  pagarMortoAzul: false,
  pagarMortoVerde: false,
  ordemLancamentos: [],
  ordemJogadores: [],
  ordemDefinida: false,
};

export interface PartidaSalva {
  id: string;
  data: string;
  timeAzul: Equipe;
  timeVerde: Equipe;
  rodadas: Rodada[];
  metaPontos: number;
  pontosVulnerabilidade: number;
  status: 'jogando' | 'finalizado';
  vencedor: 'azul' | 'verde' | null;
  ordemJogadores?: JogadorOrdem[];
}

interface JogoEstado {
  id?: string;
  timeAzul: Equipe;
  timeVerde: Equipe;
  rodadas: Rodada[];
  metaPontos: number;
  pontosVulnerabilidade: number;
  status: 'config' | 'jogando' | 'finalizado';
  vencedor: 'azul' | 'verde' | null;
  pontosTemporariosAzul: number[];
  pontosTemporariosVerde: number[];
  pagarMaoAzul?: number;
  pagarMaoVerde?: number;
  pagarMortoAzul?: boolean;
  pagarMortoVerde?: boolean;
  ordemLancamentos?: Array<'azul' | 'verde'>;
  ordemJogadores?: JogadorOrdem[];
  ordemDefinida?: boolean;
}

function App() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<JogoEstado>(() => {
    const salvo = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (salvo) {
      try {
        const parsed = JSON.parse(salvo);
        const estadoBase: JogoEstado = {
          ...ESTADO_INICIAL,
          ...parsed,
          pontosTemporariosAzul: normalizarPontosTemp(parsed.pontosTemporariosAzul),
          pontosTemporariosVerde: normalizarPontosTemp(parsed.pontosTemporariosVerde),
          ordemLancamentos: Array.isArray(parsed.ordemLancamentos) ? parsed.ordemLancamentos : [],
        };
        return normalizarPartidaEmAndamento(estadoBase);
      } catch (e) {
        console.error('Erro ao ler estado do LocalStorage', e);
      }
    }
    return ESTADO_INICIAL;
  });

  // Salva no LocalStorage sempre que o estado muda
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(estado));
  }, [estado]);

  // Chave do LocalStorage para histórico de partidas
  const RECENTES_STORAGE_KEY = 'buraco_partidas_recentes';

  // Salva ou atualiza a partida atual no histórico de partidas e sincroniza com o código
  useEffect(() => {
    if (estado.status !== 'config' && estado.id) {
      const salvasRaw = localStorage.getItem(RECENTES_STORAGE_KEY);
      let salvas: PartidaSalva[] = [];
      if (salvasRaw) {
        try {
          salvas = JSON.parse(salvasRaw);
        } catch (e) {
          console.error('Erro ao ler partidas recentes', e);
        }
      }

      // Se salvas estiver vazio, inicializa com o histórico fixo do código
      if (salvas.length === 0 && HISTORICO_JOGOS.length > 0) {
        salvas = [...HISTORICO_JOGOS];
      }

      const index = salvas.findIndex((p) => p.id === estado.id);
      
      const partidaDados: PartidaSalva = {
        id: estado.id,
        data: salvas[index]?.data || new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        timeAzul: estado.timeAzul,
        timeVerde: estado.timeVerde,
        rodadas: estado.rodadas,
        metaPontos: estado.metaPontos,
        pontosVulnerabilidade: estado.pontosVulnerabilidade,
        status: estado.status,
        vencedor: estado.vencedor,
        ordemJogadores: estado.ordemJogadores,
      };

      if (index !== -1) {
        // Se a partida mudou de posição no array, remove e recoloca no topo
        salvas.splice(index, 1);
      }
      
      // Sempre coloca a partida mais recentemente atualizada no topo e normaliza partidas em andamento
      salvas.unshift(partidaDados);
      const salvasNormalizadas = salvas.map((p) => normalizarPartidaEmAndamento(p));

      localStorage.setItem(RECENTES_STORAGE_KEY, JSON.stringify(salvasNormalizadas));

      // Salva no próprio arquivo de código (src/data/historicoJogos.ts) via API do Vite
      if (estado.status === 'finalizado') {
        fetch('/api/salvar-historico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partidaDados),
        }).catch(() => {
          // Fallback se estiver rodando fora do servidor Vite
        });
      }
    }
  }, [estado]);

  // Carregar uma partida para continuar ou acessar
  const carregarPartida = (partida: PartidaSalva) => {
    let ordem = partida.ordemJogadores;
    if (!ordem || ordem.length === 0) {
      const az = partida.timeAzul.jogadores;
      const vd = partida.timeVerde.jogadores;
      ordem = [];
      if (az.length >= 2 && vd.length >= 2) {
        ordem.push({ nome: az[0].nome, time: 'azul', numero: 1 });
        ordem.push({ nome: vd[0].nome, time: 'verde', numero: 2 });
        ordem.push({ nome: az[1].nome, time: 'azul', numero: 3 });
        ordem.push({ nome: vd[1].nome, time: 'verde', numero: 4 });
      } else {
        ordem.push({ nome: az[0]?.nome || 'Jogador 1', time: 'azul', numero: 1 });
        ordem.push({ nome: vd[0]?.nome || 'Jogador 2', time: 'verde', numero: 2 });
      }
    }

    const partidaNormalizada = normalizarPartidaEmAndamento(partida);

    setEstado({
      id: partidaNormalizada.id,
      timeAzul: partidaNormalizada.timeAzul,
      timeVerde: partidaNormalizada.timeVerde,
      rodadas: partidaNormalizada.rodadas,
      metaPontos: partidaNormalizada.metaPontos,
      pontosVulnerabilidade: partidaNormalizada.pontosVulnerabilidade,
      status: partidaNormalizada.status,
      vencedor: partidaNormalizada.vencedor,
      pontosTemporariosAzul: [],
      pontosTemporariosVerde: [],
      pagarMaoAzul: 0,
      pagarMaoVerde: 0,
      pagarMortoAzul: false,
      pagarMortoVerde: false,
      ordemLancamentos: [],
      ordemJogadores: ordem,
      ordemDefinida: true,
    });
  };

  // Redirecionamento baseado no status do jogo (ao montar ou se o status mudar)
  useEffect(() => {
    if (window.location.hash.replace(/^#/, '').startsWith('/leitura')) return;
    if (estado.status === 'config') {
      navigate('/');
    } else {
      navigate('/partida');
    }
  }, [estado.status, navigate]);

  // Iniciar Partida
  const iniciarPartida = (jogadoresAzul: string[], jogadoresVerde: string[], meta: number, vulnerabilidade: number) => {
    const id = Date.now().toString();
    const timeAzul: Equipe = {
      jogadores: jogadoresAzul.map(nome => ({ nome })),
      pontuacaoTotal: 0,
    };
    const timeVerde: Equipe = {
      jogadores: jogadoresVerde.map(nome => ({ nome })),
      pontuacaoTotal: 0,
    };

    // Monta a ordem inicial dos jogadores (1 a 4)
    const ordemInicial: JogadorOrdem[] = [];
    if (jogadoresAzul.length >= 2 && jogadoresVerde.length >= 2) {
      ordemInicial.push({ nome: jogadoresAzul[0], time: 'azul', numero: 1 });
      ordemInicial.push({ nome: jogadoresVerde[0], time: 'verde', numero: 2 });
      ordemInicial.push({ nome: jogadoresAzul[1], time: 'azul', numero: 3 });
      ordemInicial.push({ nome: jogadoresVerde[1], time: 'verde', numero: 4 });
    } else {
      ordemInicial.push({ nome: jogadoresAzul[0] || 'Jogador 1', time: 'azul', numero: 1 });
      ordemInicial.push({ nome: jogadoresVerde[0] || 'Jogador 2', time: 'verde', numero: 2 });
    }

    setEstado({
      id,
      timeAzul,
      timeVerde,
      rodadas: [],
      metaPontos: meta,
      pontosVulnerabilidade: vulnerabilidade,
      status: 'jogando',
      vencedor: null,
      pontosTemporariosAzul: [],
      pontosTemporariosVerde: [],
      pagarMaoAzul: 0,
      pagarMaoVerde: 0,
      pagarMortoAzul: false,
      pagarMortoVerde: false,
      ordemLancamentos: [],
      ordemJogadores: ordemInicial,
      ordemDefinida: false, // Abre o modal no início da partida para organizar os jogadores de 1 a 4
    });
  };

  // Salva o rodízio a partir da rodada atual, preservando o histórico.
  const salvarOrdemJogadores = (novaOrdem: JogadorOrdem[]) => {
    setEstado((prev) => {
      if (prev.status !== 'jogando' || !novaOrdem.length || novaOrdem.length !== prev.ordemJogadores?.length) return prev;
      return {
        ...prev,
        rodadas: preservarCarteadores(prev.rodadas, prev.ordemJogadores),
        ordemJogadores: ordemParaRodadas(novaOrdem, prev.rodadas.length + 1),
        ordemDefinida: true,
      };
    });
  };

  // Lançar pontuação de um time (permite até 2 lançamentos por rodada para cada equipe, ou inserção única de -300)
  const lancarPontos = (time: 'azul' | 'verde', pontos: number) => {
    setEstado((prev) => {
      if (prev.status === 'finalizado') return prev;

      const atuais = time === 'azul' ? prev.pontosTemporariosAzul : prev.pontosTemporariosVerde;
      if (atuais.length >= 2) return prev;
      // Se já tinha lançamento único de -300, não permite segundo lançamento sem antes limpar
      if (atuais.length === 1 && atuais[0] === -300) return prev;

      const novos = [...atuais, pontos];

      return {
        ...prev,
        pontosTemporariosAzul: time === 'azul' ? novos : prev.pontosTemporariosAzul,
        pontosTemporariosVerde: time === 'verde' ? novos : prev.pontosTemporariosVerde,
        ordemLancamentos: [...(prev.ordemLancamentos || []), time],
      };
    });
  };

  // Atalho -300: Master — zera Mão e Morto e define inserção única de apenas -300
  const atalhoMenos300 = (time: 'azul' | 'verde') => {
    setEstado((prev) => {
      if (prev.status === 'finalizado') return prev;

      const novaOrdem = [...(prev.ordemLancamentos || []).filter(t => t !== time), time];

      return {
        ...prev,
        pontosTemporariosAzul: time === 'azul' ? [-300] : prev.pontosTemporariosAzul,
        pontosTemporariosVerde: time === 'verde' ? [-300] : prev.pontosTemporariosVerde,
        pagarMaoAzul: time === 'azul' ? 0 : prev.pagarMaoAzul,
        pagarMaoVerde: time === 'verde' ? 0 : prev.pagarMaoVerde,
        pagarMortoAzul: time === 'azul' ? false : prev.pagarMortoAzul,
        pagarMortoVerde: time === 'verde' ? false : prev.pagarMortoVerde,
        ordemLancamentos: novaOrdem,
      };
    });
  };

  // Define o valor de "Pagar Mão" da equipe na rodada atual (bloqueado se -300 estiver ativo)
  const definirPagarMao = (time: 'azul' | 'verde', valor: number) => {
    setEstado((prev) => {
      if (prev.status === 'finalizado') return prev;
      const atuais = time === 'azul' ? prev.pontosTemporariosAzul : prev.pontosTemporariosVerde;
      if (atuais.length === 1 && atuais[0] === -300) return prev;
      return {
        ...prev,
        pagarMaoAzul: time === 'azul' ? valor : prev.pagarMaoAzul,
        pagarMaoVerde: time === 'verde' ? valor : prev.pagarMaoVerde,
      };
    });
  };

  // Alterna o estado de "Pagar Morto" (-100 pontos) da equipe na rodada atual (bloqueado se -300 estiver ativo)
  const alternarPagarMorto = (time: 'azul' | 'verde') => {
    setEstado((prev) => {
      if (prev.status === 'finalizado') return prev;
      const atuais = time === 'azul' ? prev.pontosTemporariosAzul : prev.pontosTemporariosVerde;
      if (atuais.length === 1 && atuais[0] === -300) return prev;
      return {
        ...prev,
        pagarMortoAzul: time === 'azul' ? !prev.pagarMortoAzul : prev.pagarMortoAzul,
        pagarMortoVerde: time === 'verde' ? !prev.pagarMortoVerde : prev.pagarMortoVerde,
      };
    });
  };

  // Confirmar e computar a rodada finalizada (só avança quando cada equipe estiver completa)
  const confirmarRodada = () => {
    setEstado((prev) => {
      if (prev.status === 'finalizado') return prev;

      const azulMasterMenos300 =
        prev.pontosTemporariosAzul.length === 1 && prev.pontosTemporariosAzul[0] === -300;
      const verdeMasterMenos300 =
        prev.pontosTemporariosVerde.length === 1 && prev.pontosTemporariosVerde[0] === -300;

      const azulCompleto = prev.pontosTemporariosAzul.length === 2 || azulMasterMenos300;
      const verdeCompleto = prev.pontosTemporariosVerde.length === 2 || verdeMasterMenos300;

      if (!azulCompleto || !verdeCompleto) return prev;

      const maoAzul = azulMasterMenos300 ? 0 : (prev.pagarMaoAzul || 0);
      const maoVerde = verdeMasterMenos300 ? 0 : (prev.pagarMaoVerde || 0);
      const mortoAzul = azulMasterMenos300 ? false : Boolean(prev.pagarMortoAzul);
      const mortoVerde = verdeMasterMenos300 ? false : Boolean(prev.pagarMortoVerde);

      const somaAzulBase = prev.pontosTemporariosAzul.reduce((acc, val) => acc + val, 0);
      const somaVerdeBase = prev.pontosTemporariosVerde.reduce((acc, val) => acc + val, 0);

      // Nos lançamentos das rodadas, mantém exatamente como lançado (base - mão - morto)
      const somaAzul = somaAzulBase - maoAzul - (mortoAzul ? 100 : 0);
      const somaVerde = somaVerdeBase - maoVerde - (mortoVerde ? 100 : 0);

      // Apenas no resultado final GERAL aplica o arredondamento de +5 pts quando terminar em 5
      const somaGeralBrutaAzul = somarRodadasBruto(prev.rodadas, 'azul') + somaAzul;
      const somaGeralBrutaVerde = somarRodadasBruto(prev.rodadas, 'verde') + somaVerde;

      const acumuladoAzul = arredondarTerminadoEm5(somaGeralBrutaAzul);
      const acumuladoVerde = arredondarTerminadoEm5(somaGeralBrutaVerde);

      const carteador = carteadorDaRodada(prev.ordemJogadores, prev.rodadas.length + 1);
      const novaRodada: Rodada = {
        numero: prev.rodadas.length + 1,
        ...(carteador ? { carteador: { ...carteador } } : {}),
        pontosAzul: somaAzul,
        pontosVerde: somaVerde,
        acumuladoAzul,
        acumuladoVerde,
        lancamentosAzul: [...prev.pontosTemporariosAzul],
        lancamentosVerde: [...prev.pontosTemporariosVerde],
        ...(maoAzul > 0 ? { maoAzul } : {}),
        ...(maoVerde > 0 ? { maoVerde } : {}),
        ...(mortoAzul ? { mortoAzul: true } : {}),
        ...(mortoVerde ? { mortoVerde: true } : {}),
      };

      const novasRodadas = [...prev.rodadas, novaRodada];
      
      // Verifica se alguém atingiu a meta de pontos
      let status: 'jogando' | 'finalizado' = 'jogando';
      let vencedor: 'azul' | 'verde' | null = null;

      const azulAtingiu = acumuladoAzul >= prev.metaPontos;
      const verdeAtingiu = acumuladoVerde >= prev.metaPontos;

      if (azulAtingiu || verdeAtingiu) {
        if (azulAtingiu && verdeAtingiu) {
          // Em caso de empate acima da meta, ganha quem tiver mais pontos
          if (acumuladoAzul > acumuladoVerde) {
            vencedor = 'azul';
            status = 'finalizado';
          } else if (acumuladoVerde > acumuladoAzul) {
            vencedor = 'verde';
            status = 'finalizado';
          }
          // Se empatarem exatamente acima da meta, o jogo continua na próxima rodada
        } else if (azulAtingiu) {
          vencedor = 'azul';
          status = 'finalizado';
        } else {
          vencedor = 'verde';
          status = 'finalizado';
        }
      }

      return {
        ...prev,
        timeAzul: { ...prev.timeAzul, pontuacaoTotal: acumuladoAzul },
        timeVerde: { ...prev.timeVerde, pontuacaoTotal: acumuladoVerde },
        rodadas: novasRodadas,
        pontosTemporariosAzul: [],
        pontosTemporariosVerde: [],
        pagarMaoAzul: 0,
        pagarMaoVerde: 0,
        pagarMortoAzul: false,
        pagarMortoVerde: false,
        ordemLancamentos: [],
        status,
        vencedor,
      };
    });
  };

  // Desfazer última ação (desfaz o último lançamento temporário feito ou a última rodada finalizada)
  const desfazerUltimaAcao = () => {
    setEstado((prev) => {
      // 1. Se há lançamentos temporários na ordem, desfaz o mais recente
      const ordem = prev.ordemLancamentos || [];
      if (ordem.length > 0) {
        const ultimoTime = ordem[ordem.length - 1];
        const novaOrdem = ordem.slice(0, -1);

        return {
          ...prev,
          pontosTemporariosAzul: ultimoTime === 'azul' 
            ? prev.pontosTemporariosAzul.slice(0, -1) 
            : prev.pontosTemporariosAzul,
          pontosTemporariosVerde: ultimoTime === 'verde' 
            ? prev.pontosTemporariosVerde.slice(0, -1) 
            : prev.pontosTemporariosVerde,
          ordemLancamentos: novaOrdem,
        };
      }

      // 1.1 Se há pontos temporários ou débitos sem registro de ordem, limpa todos
      if (
        prev.pontosTemporariosAzul.length > 0 ||
        prev.pontosTemporariosVerde.length > 0 ||
        (prev.pagarMaoAzul || 0) > 0 ||
        (prev.pagarMaoVerde || 0) > 0 ||
        prev.pagarMortoAzul ||
        prev.pagarMortoVerde
      ) {
        return {
          ...prev,
          pontosTemporariosAzul: [],
          pontosTemporariosVerde: [],
          pagarMaoAzul: 0,
          pagarMaoVerde: 0,
          pagarMortoAzul: false,
          pagarMortoVerde: false,
          ordemLancamentos: [],
        };
      }

      // 2. Se não há lançamentos temporários, desfaz a última rodada finalizada
      if (prev.rodadas.length > 0) {
        const novasRodadas = prev.rodadas.slice(0, -1);

        const novoTotalAzul = arredondarTerminadoEm5(somarRodadasBruto(novasRodadas, 'azul'));
        const novoTotalVerde = arredondarTerminadoEm5(somarRodadasBruto(novasRodadas, 'verde'));

        return {
          ...prev,
          timeAzul: { ...prev.timeAzul, pontuacaoTotal: novoTotalAzul },
          timeVerde: { ...prev.timeVerde, pontuacaoTotal: novoTotalVerde },
          rodadas: novasRodadas,
          status: 'jogando', // Retorna ao jogo se estava finalizado
          vencedor: null,
          pontosTemporariosAzul: [],
          pontosTemporariosVerde: [],
          ordemLancamentos: [],
        };
      }

      return prev;
    });
  };

  // Reiniciar Partida do zero (ir para tela inicial com novos jogadores)
  const reiniciarPartida = () => {
    setEstado(ESTADO_INICIAL);
  };

  // Iniciar uma nova partida mantendo os mesmos jogadores
  const novaPartidaMesmosJogadores = () => {
    setEstado((prev) => {
      const id = Date.now().toString();
      const timeAzul: Equipe = {
        jogadores: prev.timeAzul.jogadores,
        pontuacaoTotal: 0,
      };
      const timeVerde: Equipe = {
        jogadores: prev.timeVerde.jogadores,
        pontuacaoTotal: 0,
      };

      return {
        id,
        timeAzul,
        timeVerde,
        rodadas: [],
        metaPontos: prev.metaPontos,
        pontosVulnerabilidade: prev.pontosVulnerabilidade,
        status: 'jogando',
        vencedor: null,
        pontosTemporariosAzul: [],
        pontosTemporariosVerde: [],
        pagarMaoAzul: 0,
        pagarMaoVerde: 0,
        pagarMortoAzul: false,
        pagarMortoVerde: false,
        ordemLancamentos: [],
        ordemJogadores: prev.ordemJogadores,
        ordemDefinida: false,
      };
    });
  };

  // Limpar lançamentos temporários (incluindo Mão e Morto) de um time específico
  const limparPontosTemporarios = (time: 'azul' | 'verde') => {
    setEstado((prev) => {
      const novaOrdem = (prev.ordemLancamentos || []).filter(t => t !== time);
      if (time === 'azul') {
        return {
          ...prev,
          pontosTemporariosAzul: [],
          pagarMaoAzul: 0,
          pagarMortoAzul: false,
          ordemLancamentos: novaOrdem,
        };
      } else {
        return {
          ...prev,
          pontosTemporariosVerde: [],
          pagarMaoVerde: 0,
          pagarMortoVerde: false,
          ordemLancamentos: novaOrdem,
        };
      }
    });
  };

  return (
    <>
      <div className="suit-background">
        <span className="suit-bg-item suit-spades">♠</span>
        <span className="suit-bg-item suit-hearts">♥</span>
        <span className="suit-bg-item suit-diamonds">♦</span>
        <span className="suit-bg-item suit-clubs">♣</span>
      </div>
      <Routes>
        <Route path="/leitura" element={<EntrarPartida />} />
        <Route path="/leitura/:codigo" element={<LeituraPartida />} />
        <Route 
          path="/" 
          element={<ConfigPage onIniciar={iniciarPartida} onCarregarPartida={carregarPartida} />} 
        />
        <Route 
          path="/partida" 
          element={
            estado.status !== 'config' ? (
              <PartidaPage
                compartilhamento={<CompartilharPartida key={estado.id} partida={{ id: estado.id || "", metaPontos: estado.metaPontos, pontosVulnerabilidade: estado.pontosVulnerabilidade, timeAzul: estado.timeAzul, timeVerde: estado.timeVerde, rodadas: estado.rodadas, ordemJogadores: estado.ordemJogadores || [], status: estado.status, vencedor: estado.vencedor, pontosTemporariosAzul: estado.pontosTemporariosAzul, pontosTemporariosVerde: estado.pontosTemporariosVerde, pagarMaoAzul: estado.pagarMaoAzul || 0, pagarMaoVerde: estado.pagarMaoVerde || 0, pagarMortoAzul: Boolean(estado.pagarMortoAzul), pagarMortoVerde: Boolean(estado.pagarMortoVerde) }} />}
                timeAzul={estado.timeAzul}
                timeVerde={estado.timeVerde}
                rodadas={estado.rodadas}
                metaPontos={estado.metaPontos}
                pontosVulnerabilidade={estado.pontosVulnerabilidade}
                status={estado.status}
                vencedor={estado.vencedor}
                pontosTemporariosAzul={estado.pontosTemporariosAzul}
                pontosTemporariosVerde={estado.pontosTemporariosVerde}
                pagarMaoAzul={estado.pagarMaoAzul || 0}
                pagarMaoVerde={estado.pagarMaoVerde || 0}
                pagarMortoAzul={Boolean(estado.pagarMortoAzul)}
                pagarMortoVerde={Boolean(estado.pagarMortoVerde)}
                ordemJogadores={estado.ordemJogadores || []}
                ordemDefinida={estado.ordemDefinida}
                onSalvarOrdem={salvarOrdemJogadores}
                onLancarPontos={lancarPontos}
                onAtalhoMenos300={atalhoMenos300}
                onDefinirPagarMao={definirPagarMao}
                onAlternarPagarMorto={alternarPagarMorto}
                onConfirmarRodada={confirmarRodada}
                onDesfazer={desfazerUltimaAcao}
                onReiniciar={reiniciarPartida}
                onNovaPartidaMesmosJogadores={novaPartidaMesmosJogadores}
                onLimparPontos={limparPontosTemporarios}
              />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
