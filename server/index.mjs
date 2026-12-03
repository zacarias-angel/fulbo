import express from 'express';
import path from 'node:path';
import fs from 'node:fs/promises';
const app=express();
app.disable('x-powered-by');
app.get('/api/config',async(_req,res)=>{
 try{
  const c=JSON.parse(await fs.readFile(new URL('./config.json',import.meta.url),'utf8'));
  if(!Number.isFinite(c.duration)||c.duration<1||c.duration>600||!Number.isInteger(c.maxEnergy)||c.maxEnergy<1||c.maxEnergy>10||!Number.isFinite(c.initialSpeed)||c.initialSpeed<1||!Number.isFinite(c.maxSpeed)||c.maxSpeed<c.initialSpeed||c.maxSpeed>40)throw new Error('Invalid config');
  res.set('Cache-Control','no-store').json(c);
 }catch{res.status(500).json({error:'Configuración inválida. Revisa server/config.json.'});}
});
app.use(express.static(path.resolve('dist')));
app.get('/{*path}',(_req,res)=>res.sendFile(path.resolve('dist/index.html')));
const port=Number(process.env.PORT||3000);
app.listen(port,'127.0.0.1',()=>console.log(`Football Rush: http://127.0.0.1:${port}`));
