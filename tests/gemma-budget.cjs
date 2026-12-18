const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const src=fs.readFileSync(__dirname+'/../brain-lite.js','utf8');
for(const profile of ['normal','safe']){
  const ctx=vm.createContext({URL,console,self:{location:{href:'https://example.test/brain-lite.js?level=gemma&profile='+profile}},Date});
  vm.runInContext(src,ctx);
  // A deliberately demanding fake tokenization: one token per character.
  // Tests the algorithmic context limit without downloading or initializing a GPU model.
  vm.runInContext(`let disposeCount=0; const tokenizer=Object.assign((text)=>({input_ids:{dims:[1,text.length],dispose(){disposeCount++}}}),{
    encode:t=>[...t].map(c=>c.charCodeAt(0)),decode:ids=>String.fromCharCode(...ids),
    apply_chat_template:msgs=>msgs.map(m=>'<'+m.role+'>'+m.content+'</end>').join('')+'<model>'
  });pipe={tokenizer};`,ctx);
  for(const compact of [false,true]){
    const r=vm.runInContext(`inputsFor("A very long and complex question "+"a".repeat(450)+" end of question?",[{role:"system",content:"You are Mochi. Real facts: "+"z".repeat(1500)},{role:"user",content:"previous "+"b".repeat(300)},{role:"assistant",content:"previous answer "+"c".repeat(350)},{role:"user",content:"A very long and complex question "+"a".repeat(450)+" end of question?"}],${compact})`,ctx);
    assert.ok(r.input_ids.dims[1]<=(profile==='safe'||compact?256:416),r.input_ids.dims[1]);
    const q=vm.runInContext(`trimTokens("First words of the question "+"x".repeat(180)+" end of question?",100,true)`,ctx);
    assert.match(q,/First words/);assert.match(q,/end of question/);
  }
  console.log('PASS '+profile+' Gemma token budget and preserves the beginning/end of long questions');
}
