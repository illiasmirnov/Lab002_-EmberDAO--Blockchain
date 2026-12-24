const {deploy}=require('./common');
deploy().then(({d})=>console.log(d)).catch(e=>{console.error(e);process.exitCode=1});
