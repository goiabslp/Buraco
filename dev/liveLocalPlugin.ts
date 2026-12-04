import type { Plugin } from 'vite';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

type Registro = { tokenHash: string; placar: Record<string, unknown> };
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const gerarCodigo = () => Array.from({length: 4}, () => alphabet[randomInt(alphabet.length)]).join('');

export function liveLocalPlugin(): Plugin {
  const arquivo = resolve(process.cwd(), '.buraco-salas-local.json');
  let salas: Record<string, Registro> = Object.create(null);
  try { salas = Object.assign(Object.create(null), JSON.parse(readFileSync(arquivo, 'utf8'))); } catch { /* primeira execução */ }
  const salvar = () => { writeFileSync(arquivo+'.tmp', JSON.stringify(salas), { mode: 0o600 }); renameSync(arquivo+'.tmp', arquivo); };
  return {
    name: 'buraco-live-local',
    configureServer(server) {
      server.middlewares.use('/api/partida-ao-vivo', async (req, res) => {
        const responder = (status: number, data: unknown) => { res.statusCode=status; res.setHeader('Content-Type','application/json; charset=utf-8'); res.setHeader('Cache-Control','no-store'); res.end(JSON.stringify(data)); };
        try {
          if (req.method === 'GET') {
            const c = new URL(req.url || '/', 'http://localhost').searchParams.get('codigo')?.toUpperCase() || '';
            if (!/^[A-Z0-9]{4}$/.test(c)) return responder(400,{error:'Código inválido.'});
            return salas[c] ? responder(200,{placar:salas[c].placar}) : responder(404,{error:'Partida não encontrada.'});
          }
          if (req.method !== 'POST' && req.method !== 'PUT') return responder(405,{error:'Método inválido.'});
          let raw='';
          for await (const chunk of req) { raw += chunk.toString(); if (Buffer.byteLength(raw)>120000) return responder(413,{error:'Placar muito grande.'}); }
          let body;
          try { body = JSON.parse(raw); } catch { return responder(400,{error:'Dados inválidos.'}); }
          const {placar,codigo,token}=body || {};
          if (!placar || typeof placar.id !== 'string' || !Array.isArray(placar.rodadas) || !Array.isArray(placar.ordemJogadores) || !placar.timeAzul || !placar.timeVerde) return responder(400,{error:'Placar inválido.'});
          if (req.method === 'POST') {
            let c = gerarCodigo();
            for(let i=0; salas[c] && i<20; i++) c=gerarCodigo();
            if(salas[c]) return responder(503,{error:'Sem código disponível.'});
            const segredo=randomBytes(32).toString('hex');
            salas[c]={tokenHash:hash(segredo),placar}; salvar();
            const lan=Object.values(networkInterfaces()).flat().find(n=>n && n.family==='IPv4' && !n.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(n.address));
            const porta=server.httpServer?.address();
            const origem=lan && porta && typeof porta==='object' ? 'http://'+lan.address+':'+porta.port : undefined;
            return responder(201,{codigo:c,token:segredo,origem});
          }
          if (typeof codigo!=='string' || !/^[A-Z0-9]{4}$/.test(codigo) || typeof token!=='string' || !salas[codigo] || salas[codigo].tokenHash!==hash(token)) return responder(403,{error:'Sem permissão para alterar esta partida.'});
          salas[codigo].placar=placar; salvar(); return responder(200,{ok:true});
        } catch { return responder(500,{error:'Não foi possível sincronizar a partida.'}); }
      });
    }
  };
}
