const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hre=require('hardhat');
const {ethers}=hre;
const file=()=>path.join(__dirname,'..','deployments',hre.network.name+'.json');
const sha=b=>'0x'+crypto.createHash('sha256').update(b).digest('hex');
const modelVersion=()=>ethers.encodeBytes32String('stub-v1');
const wait=async p=>(await p).wait();
async function load(){const d=JSON.parse(fs.readFileSync(file()));const [admin,member,oracle]=await ethers.getSigners();return {d,admin,member:member||admin,oracle:oracle||admin,hub:await ethers.getContractAt('AccessHub',d.hub),registry:await ethers.getContractAt('EvidenceRegistry',d.registry),book:await ethers.getContractAt('ProposalBook',d.book)};}
async function deploy(){const [admin,member,oracle]=await ethers.getSigners();const o=oracle||admin;
const hub=await ethers.deployContract('AccessHub',[o.address]);await hub.waitForDeployment();
const registry=await ethers.deployContract('EvidenceRegistry',[await hub.getAddress()]);await registry.waitForDeployment();
const book=await ethers.deployContract('ProposalBook',[await hub.getAddress(),await registry.getAddress()]);await book.waitForDeployment();
const d={hub:await hub.getAddress(),registry:await registry.getAddress(),book:await book.getAddress(),admin:admin.address,member:(member||admin).address,oracle:o.address,chainId:Number((await ethers.provider.getNetwork()).chainId)};
fs.mkdirSync(path.dirname(file()),{recursive:true});fs.writeFileSync(file(),JSON.stringify(d,null,2));return {d,hub,registry,book,admin,member:member||admin,oracle:o};}
module.exports={hre,ethers,load,deploy,wait,sha,modelVersion};
