import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { pwaPlugin } from './dev/pwaPlugin.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function historicoPlugin(): Plugin {
  return {
    name: 'historico-buraco-plugin',
    configureServer(server) {
      server.middlewares.use('/api/salvar-historico', (req, res) => {
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const novaPartida = JSON.parse(body);
              const filePath = path.resolve(__dirname, 'src/data/historicoJogos.ts');

              let listaExistente: any[] = [];
              if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf-8');
                const match = content.match(/export const HISTORICO_JOGOS: PartidaSalva\[\] = (\[[\s\S]*?\]);/);
                if (match) {
                  listaExistente = JSON.parse(match[1]);
                }
              }

              const idx = listaExistente.findIndex((p: any) => p.id === novaPartida.id);
              if (idx !== -1) {
                listaExistente[idx] = novaPartida;
              } else {
                listaExistente.unshift(novaPartida);
              }

              const novoArquivo = `import type { PartidaSalva } from '../App';\n\n// Histórico de jogos salvo diretamente no código da aplicação\nexport const HISTORICO_JOGOS: PartidaSalva[] = ${JSON.stringify(listaExistente, null, 2)};\n`;
              fs.writeFileSync(filePath, novoArquivo, 'utf-8');

              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, count: listaExistente.length }));
            } catch (err: any) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
        } else {
          res.statusCode = 405;
          res.end('Method Not Allowed');
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), historicoPlugin(), pwaPlugin()],
  server: { host: true, proxy: { '/api/partida-ao-vivo': { target: 'https://jmqyfjjhokxgqrsponrp.supabase.co', changeOrigin: true, rewrite: p => p.replace(/^\/api\/partida-ao-vivo/, '/functions/v1/buraco-live') } } },
});
