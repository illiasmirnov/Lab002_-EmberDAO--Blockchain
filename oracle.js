const {load,wait,modelVersion}=require('./common');
(async()=>{const {book,oracle}=await load();const id=BigInt(process.env.PROPOSAL_ID||'1');const p=await book.get(id);await wait(book.connect(oracle).recordModel(id,8200,modelVersion(),p.evidence));console.log('Stub result stored for',id.toString());})().catch(e=>{console.error(e);process.exitCode=1});
