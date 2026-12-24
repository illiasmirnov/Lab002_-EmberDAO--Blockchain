const {load,wait,ethers,modelVersion}=require('./common'),store=require('./storage');
(async()=>{const {hub,member,registry,book,oracle}=await load();if(!await hub.members(member.address))await wait(hub.setMember(member.address,true));
const hash=store.put('scenario.json',Buffer.from(JSON.stringify({proposal:'Open source game toolkit',demo:Date.now()})));await wait(registry.connect(member).register(hash));
const now=(await ethers.provider.getBlock('latest')).timestamp;await wait(book.connect(member).create(hash,now+3600));const id=await book.count();
await wait(book.connect(oracle).recordModel(id,8200,modelVersion(),hash));await wait(book.decide(id,true));await wait(book.execute(id));console.log('Executed proposal',id.toString(),await book.get(id));
})().catch(e=>{console.error(e);process.exitCode=1});
