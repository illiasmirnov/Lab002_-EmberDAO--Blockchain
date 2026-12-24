const {expect}=require('chai');const {ethers}=require('hardhat');
describe('Deterministic fuzzing and invariants',()=>{
  it('32 inputs preserve evidence, one assessment and terminal-state invariants',async()=>{
    const [admin,member,oracle]=await ethers.getSigners();
    const hub=await ethers.deployContract('AccessHub',[oracle.address]);const reg=await ethers.deployContract('EvidenceRegistry',[await hub.getAddress()]);const book=await ethers.deployContract('ProposalBook',[await hub.getAddress(),await reg.getAddress()]);
    await hub.setMember(member.address,true);
    let seed=517;
    for(let i=1;i<=32;i++){
      seed=(seed*48271)%2147483647;const score=seed%10001;
      const h=ethers.sha256(ethers.toUtf8Bytes('fuzz-'+seed));const v=ethers.encodeBytes32String('fuzz-v1');
      await reg.connect(member).register(h);
      const t=(await ethers.provider.getBlock('latest')).timestamp;
      await book.connect(member).create(h,t+86400);
      await book.connect(oracle).recordModel(i,score,v,h);
      const p=await book.get(i);
      expect(p.evidence).eq(h);expect(p.inputHash).eq(h);expect(await reg.owners(h)).eq(member.address);
      expect(p.score).eq(score);expect(p.modelVersion).eq(v);
      await expect(book.connect(oracle).recordModel(i,score,v,h)).revertedWithCustomError(book,'InvalidState');
      const accept=score%2===0;await book.decide(i,accept);
      if(accept)await book.execute(i);
      const terminal=await book.get(i);expect(terminal.state).eq(accept?5:3);
      await expect(book.decide(i,true)).revertedWithCustomError(book,'InvalidState');
      await expect(book.execute(i)).revertedWithCustomError(book,'InvalidState');
    }
    expect(await book.count()).eq(32);
  });
});
