const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{ethers}=require('ethers'),store=require('./scripts/storage');
const root=path.join(__dirname,'public'),provider=new ethers.JsonRpcProvider('http://127.0.0.1:8545');
const states=['На розгляді','Оцінено','Схвалено','Відхилено','Прострочено','Виконано'];
const json=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj,(_,v)=>typeof v==='bigint'?v.toString():v));};
const read=async req=>{let n=0,parts=[];for await(const b of req){n+=b.length;if(n>1_500_000)throw Error('Файл завеликий');parts.push(b);}return JSON.parse(Buffer.concat(parts).toString()||'{}');};
async function connect(){const d=JSON.parse(fs.readFileSync(path.join(__dirname,'deployments/localhost.json')));if(Number((await provider.getNetwork()).chainId)!==d.chainId)throw Error('Невірна мережа');const [a,m,o]=await Promise.all([provider.getSigner(0),provider.getSigner(1),provider.getSigner(2)]);const c=(name,address)=>new ethers.Contract(address,JSON.parse(fs.readFileSync(path.join(__dirname,'artifacts/contracts',name+'.sol',name+'.json'))).abi,a);return {d,a,m,o,hub:c('AccessHub',d.hub),registry:c('EvidenceRegistry',d.registry),book:c('ProposalBook',d.book)};}
http.createServer(async(req,res)=>{try{
const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/api/')){
const names={'/':'index.html','/style.css':'style.css','/app.js':'app.js'};const f=names[url.pathname];if(!f){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':f.endsWith('.css')?'text/css':f.endsWith('.js')?'application/javascript':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(root,f)));}
if(req.headers.origin && req.headers.origin!=='http://127.0.0.1:3000')return json(res,403,{error:'Origin rejected'});
const {d,a,m,o,hub,registry,book}=await connect();
if(req.method==='GET'&&url.pathname==='/api/status'){
const total=Number(await book.count()),items=[];for(let id=Math.max(1,total-99);id<=total;id++){const p=await book.get(id);items.push({id,author:p.author,deadline:Number(p.deadline),state:Number(p.state),stateName:states[Number(p.state)],hash:p.evidence,version:p.modelVersion,score:Number(p.score),inputHash:p.inputHash});}
return json(res,200,{d,paused:await hub.paused(),oracle:await hub.oracle(),total,items:items.reverse()});}
if(req.method!=='POST')return json(res,405,{error:'Method not allowed'});
if(!String(req.headers['content-type']).startsWith('application/json'))return json(res,415,{error:'JSON required'});
const b=await read(req),action=url.pathname.split('/').pop();let tx,hash;
if(action==='create'){const bytes=Buffer.from(b.content||'','base64');if(!bytes.length||bytes.length>1000000)throw Error('Оберіть файл до 1 МБ');if(!Number.isInteger(b.minutes)||b.minutes<1||b.minutes>43200)throw Error('Некоректний дедлайн');hash=store.put(String(b.name||'evidence').slice(0,120),bytes);if(!await hub.members(m.address))await(await hub.setMember(m.address,true)).wait();const owner=await registry.owners(hash);if(owner===ethers.ZeroAddress)await(await registry.connect(m).register(hash)).wait();else if(owner.toLowerCase()!==m.address.toLowerCase())throw Error('Хеш належить іншому учаснику');const now=(await provider.getBlock('latest')).timestamp;tx=await book.connect(m).create(hash,now+b.minutes*60);}
else if(action==='integrity'){const p=await book.get(BigInt(b.id)),record=store.get(p.evidence);if(!record)throw Error('Файл не знайдено в SQLite');const bytes=b.tamper?Buffer.concat([record.bytes,Buffer.from('!')]):Buffer.from(record.bytes);hash=store.digest(bytes);return json(res,200,{expected:p.evidence,actual:hash,valid:hash===p.evidence});}
else if(action==='pause')tx=await hub.setPaused(Boolean(b.paused));
else {const id=BigInt(b.id),p=await book.get(id);if(action==='oracle'){const online=await hub.oracle();const signer=online.toLowerCase()===o.address.toLowerCase()?o:await provider.getSigner(online);tx=await book.connect(signer).recordModel(id,8200,ethers.encodeBytes32String('stub-v1'),p.evidence);}
else if(action==='approve'||action==='reject')tx=await book.decide(id,action==='approve');else if(action==='execute')tx=await book.execute(id);else if(action==='expire')tx=await book.expire(id);else return json(res,404,{error:'Невідома дія'});}
const receipt=await tx.wait();return json(res,200,{tx:receipt.hash,gas:receipt.gasUsed,hash});
}catch(e){json(res,400,{error:e.shortMessage||e.message});}}).listen(3000,'127.0.0.1',()=>console.log('Ember DAO: http://127.0.0.1:3000 (local demo only)'));
