const assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs"),os=require("node:os"),cp=require("node:child_process");
const root=path.resolve(__dirname,"../..");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"kf-studio-"));
try {
  cp.execFileSync(process.execPath,[path.join(root,"node_modules/typescript/bin/tsc"),"--target","es2022","--module","commonjs","--skipLibCheck","--strict","--outDir",temp,path.join(root,"src/lib/practice/studio/types.ts"),path.join(root,"src/lib/practice/studio/engine.ts")],{cwd:root,stdio:"inherit"});
  const {validateBankPayload,isReady,KINDS}=require(path.join(temp,"types.js"));
  const {chooseRound,grade,summarize,adaptAfterMistake}=require(path.join(temp,"engine.js"));
  const choice={prompt:"انتخاب کن",options:[{id:"a",label:"학교"},{id:"b",label:"집"}],answer:"a",explanation:"학교 به معنی مدرسه است."};
  const payloads={
    build:{prompt:"هجا را بساز",tokens:[{id:"k",label:"ㄱ"},{id:"a",label:"ㅏ"},{id:"m",label:"ㅁ"}],answer:["k","a"],layout:"vertical",explanation:"ㄱ و ㅏ می‌شوند 가."},
    trace:{prompt:"بنویس",ko:"ㅏ"},
    vocab:choice,match:{prompt:"وصل کن",pairs:[{left:"학교",right:"مدرسه"},{left:"집",right:"خانه"}],answer:["مدرسه","خانه"],explanation:"معنی واژه‌ها"},
    listen:{...choice,audioText:"학교"},
    grammar:choice,order:{prompt:"مرتب کن",tokens:[{id:"a",label:"저는"},{id:"b",label:"가요"}],answer:["a","b"],explanation:"فعل در انتهاست."},
    type:{prompt:"یادآوری",answer:["학교","학교."],explanation:"학교"},
    read:{...choice,ko:"학교에 가요."},
    dialogue:choice,shadow:{prompt:"تکرار کن",audioText:"안녕하세요"},topik:choice
  };
  for(const kind of KINDS)assert.ok(validateBankPayload(kind,payloads[kind]),kind);
  assert.equal(validateBankPayload("listen",choice),null);
  assert.equal(validateBankPayload("vocab",{...choice,answer:"invisible"}),null);
  assert.equal(validateBankPayload("vocab",{...choice,options:[{id:"a",label:"same"},{id:"a",label:"same"}]}),null);
  assert.equal(validateBankPayload("listen",{...choice,audioText:"학교",audioUrl:"https://bad.example/audio.mp3"}),null);
  assert.equal(validateBankPayload("match",{...payloads.match,answer:["خانه","مدرسه"]}),null);
  const items=[];
  for(const stage of [1,2,3])for(let i=0;i<12;i++){
    const kind=KINDS[i],p=validateBankPayload(kind,{...payloads[kind],prompt:payloads[kind].prompt+" "+stage+"-"+i});
    items.push({id:`${stage}-${i}`,course_id:"c",lesson_id:"l",concept:"concept-"+i,stage,skill:i%2?"reading":"hangul",kind,payload:p,status:"approved",source:"approved source"});
  }
  assert.equal(isReady(items,[8,10,12]),true);assert.equal(isReady(items.filter(x=>x.stage!==2),[8,10,12]),false);
  assert.equal(isReady(Array(36).fill(items[0]),[8,8,8]),false);
  for(let n=0;n<40;n++)for(const stage of [1,2,3]){
    const count=[8,10,12][stage-1],round=chooseRound(items,stage,count,new Set(["concept-2"]));
    assert.equal(round.length,count);
    assert.equal(new Set(round.map(q=>q.private.id)).size,count);
    for(const q of round){
      assert.ok(!("answer" in q.public.payload)&&!("explanation" in q.public.payload));
      const {kind,payload}=q.private;
      const response=kind==="trace"||kind==="shadow"?"done":kind==="type"?payload.answer[0]:payload.answer;
      const correct=grade(q.private,response,true);
      assert.equal(correct,kind==="trace"||kind==="shadow"?null:true);
      if(kind==="trace"||kind==="shadow")assert.equal(grade(q.private,"done",false),undefined);
    }
    const marks=round.map(q=>({questionId:q.private.id,correct:["trace","shadow"].includes(q.private.kind)?null:true}));
    const full=summarize(round,marks,stage,70);assert.equal(full.score,100);assert.equal(full.passed,true);
    const wrong=summarize(round,marks.map(m=>({...m,correct:m.correct===null?null:false})),stage,70);
    assert.equal(wrong.score,0);assert.equal(wrong.passed,false);assert.ok(wrong.mistakes.length);
    assert.equal(summarize(round,marks.slice(0,1),stage,70).passed,false);
  }
  const round=chooseRound(items,1,8,new Set());
  const first=round[0].private;const replacement={...round[3].private,id:"extra-variant",concept:first.concept,kind:first.kind==="vocab"?"grammar":"vocab",payload:validateBankPayload(first.kind==="vocab"?"grammar":"vocab",{...choice,prompt:"سؤال متفاوت"}),status:"approved"};
  if(round[3].private.kind!=="trace"&&round[3].private.kind!=="shadow"){
    const adapted=adaptAfterMistake(round,0,[replacement],1);
    assert.equal(adapted[0].private.id,round[0].private.id);assert.equal(adapted[1].private.id,round[1].private.id);assert.equal(adapted[2].private.id,round[2].private.id);assert.equal(adapted[3].private.concept,first.concept);
  }
  assert.equal(adaptAfterMistake(round,0,[replacement],3),round);
  console.log("PASS 120 rounds; twelve patterns, private answer keys, grading, invalid payloads, stage thresholds.");
} finally{fs.rmSync(temp,{recursive:true,force:true});}
