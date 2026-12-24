const {load,wait}=require('./common'),store=require('./storage');
(async()=>{const {hub,member,registry}=await load();if(!await hub.members(member.address))await wait(hub.setMember(member.address,true));
const bytes=Buffer.from('{"proposal":"Community game development","budget":100}');const hash=store.put('demo.json',bytes);
if(await registry.owners(hash)==='0x0000000000000000000000000000000000000000')await wait(registry.connect(member).register(hash));
console.log('Evidence:',hash,'Original valid:',store.digest(store.get(hash).bytes)===hash,'Tampered valid:',store.digest(Buffer.concat([bytes,Buffer.from('!')]))===hash);
})().catch(e=>{console.error(e);process.exitCode=1});
