import { randomBytes, createHash, randomInt } from 'node:crypto';
const hash = t => createHash('sha256').update(t).digest('hex');
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const code = () => Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join('');
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  const url=process.env.BURACO_SUPABASE_URL, key=process.env.BURACO_SUPABASE_SECRET;
  if (!url || !key) return res.status(503).json({error:'Sincronização não configurada'});
  const request = (query,method='GET',body) => fetch(url.replace(/\/$/,'')+'/rest/v1/buraco_salas'+query,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{})});
  try {
    if(req.method==='GET'){
      const c=String(req.query.codigo||'').toUpperCase();
      if(!/^[A-Z0-9]{4}$/.test(c)) return res.status(400).json({error:'Código inválido'});
      const r=await request('?codigo=eq.'+c+'&select=placar');
      if(!r.ok) throw Error('read');
      const rows=await r.json(); return rows.length?res.status(200).json(rows[0]):res.status(404).json({error:'Partida não encontrada'});
    }
    if(!['POST','PUT'].includes(req.method)) return res.status(405).end();
    const {placar,codigo,token}=req.body||{};
    if(!placar||typeof placar.id!=='string'||!Array.isArray(placar.rodadas)||!Array.isArray(placar.ordemJogadores)||!placar.timeAzul||!placar.timeVerde||JSON.stringify(placar).length>100000) return res.status(400).json({error:'Placar inválido'});
    if(req.method==='POST'){
      const secret=randomBytes(32).toString('hex');
      for(let i=0;i<10;i++){
        const c=code(); const r=await request('','POST',{codigo:c,token_hash:hash(secret),placar});
        if(r.ok) return res.status(201).json({codigo:c,token:secret});
        if(r.status!==409) throw Error('create');
      }
      return res.status(503).json({error:'Sem código disponível'});
    }
    if(typeof codigo!=='string'||!/^[A-Z0-9]{4}$/.test(codigo)||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)) return res.status(403).end();
    const r=await request('?codigo=eq.'+codigo+'&token_hash=eq.'+hash(token),'PATCH',{placar,atualizado_em:new Date().toISOString()});
    if(!r.ok) throw Error('update');
    const rows=await r.json(); return rows.length?res.status(200).json({ok:true}):res.status(403).end();
  } catch { return res.status(503).json({error:'Sincronização indisponível'}); }
}
