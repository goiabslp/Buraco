# Placar compartilhado

O modo leitura fica em /leitura e /leitura/:codigo. A API consulta a cada 2 segundos e o controlador mantém o token de edição local, separado do código público. O QR utiliza QuickChart e envia somente o endereço público da sala.

## Configuração
Use um projeto Supabase dedicado, execute database/buraco_salas.sql e configure no projeto Vercel BURACO_SUPABASE_URL e BURACO_SUPABASE_SECRET (chave service_role legada, exclusivamente no servidor). Não use prefixo VITE_. Faça novo deploy. Para desenvolvimento da API, use vercel dev com essas variáveis. A rota de leitura usa fallback SPA.

O código público tem quatro caracteres e não é uma credencial privada. Não compartilhe dados sensíveis. As salas persistem até limpeza administrativa. Antes de exposição pública em escala, configure rate limiting para criação e consulta na Vercel.
