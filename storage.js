const {DatabaseSync}=require('node:sqlite');const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const folder=path.join(__dirname,'..','data');fs.mkdirSync(folder,{recursive:true});const db=new DatabaseSync(path.join(folder,'evidence.sqlite'));db.exec('CREATE TABLE IF NOT EXISTS evidence(hash TEXT PRIMARY KEY, name TEXT NOT NULL, bytes BLOB NOT NULL)');
function digest(bytes){return '0x'+crypto.createHash('sha256').update(bytes).digest('hex');}
function put(name,bytes){const hash=digest(bytes);db.prepare('INSERT OR IGNORE INTO evidence VALUES(?,?,?)').run(hash,name,bytes);return hash;}
function get(hash){return db.prepare('SELECT * FROM evidence WHERE hash=?').get(hash);}
module.exports={put,get,digest};
