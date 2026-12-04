export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  const base='https://jmqyfjjhokxgqrsponrp.supabase.co/functions/v1/buraco-live';
  if(!['GET','POST','PUT'].includes(req.method)) return res.status(405).json({error:'Método inválido'});
  const params=new URLSearchParams();
  if(req.query.codigo) params.set('codigo',String(req.query.codigo));
  if(req.query.historico==='1') params.set('historico','1');
  try {
    const response=await fetch(base+'?'+params.toString(),{method:req.method,headers:{'Content-Type':'application/json'},...(req.method==='GET'?{}:{body:JSON.stringify(req.body)})});
    const result=await response.json();
    return res.status(response.status).json(result);
  } catch { return res.status(503).json({error:'Serviço de compartilhamento indisponível'}); }
}
