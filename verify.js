const {hre,load}=require('./common');
(async()=>{const {d}=await load();for(const [address,args] of [[d.hub,[d.oracle]],[d.registry,[d.hub]],[d.book,[d.hub,d.registry]]])await hre.run('verify:verify',{address,constructorArguments:args});})().catch(e=>{console.error(e);process.exitCode=1});
