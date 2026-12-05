// Lesson checkpoints are separate from the kitchen's pointer-state machine.
Object.assign(dictionary,{
 lesson:['Recipe card','菜谱卡','菜譜卡','càipǔ kǎ'],
 course:['Lesson activities','课堂练习','課堂練習','kètáng liànxí'],
 assignment:['Teacher settings','教师设置','教師設置','jiàoshī shèzhì'],
 traceTask:['Copy in the grid','田字格描红','田字格描紅','tiánzìgé miáohóng'],
 findTask:['Find and colour','找字涂色','找字塗色','zhǎo zì túsè'],
 pixelTask:['Word pixel colouring','字词像素涂色','字詞像素塗色','zìcí xiàngsù túsè'],
 activeWord:['Assigned writing character','指定书写字','指定書寫字','zhǐdìng shūxiězì'],
 startLesson:['Start lesson','开始上课','開始上課','kāishǐ shàngkè'],
 kitchen:['Back to cooking','返回厨房','返回廚房','fǎnhuí chúfáng'],
 ready:['Observe the picture. Choose the matching word.','看图，|选出对应的词。','看圖，|選出對應的詞。','kàn tú|xuǎn chū duìyìng de cí'],
 nextWord:['Continue','继续','繼續','jìxù'],
 tryWord:['Look again and try another word.','再看看图，|换一个词。','再看看圖，|換一個詞。','zài kànkan tú|huàn yí ge cí'],
 reviewHint:['Choose a matching tile to reveal part of the dish.','看图找词，|点亮一格。','看圖找詞，|點亮一格。','kàn tú zhǎo cí|diǎnliàng yì gé'],
 traceHint:['Trace the outline in the grid.','沿着范字描红。','沿著範字描紅。','yánzhe fànzì miáohóng'],
 coveredHint:['Trace the character to lift the cover.','完成描红，|再揭开餐盖。','完成描紅，|再揭開餐蓋。','wánchéng miáohóng|zài jiēkāi cāngài'],
 uncover:['Lift the cover','揭开餐盖','揭開餐蓋','jiēkāi cāngài'],
 checkTrace:['Check writing','检查书写','檢查書寫','jiǎnchá shūxiě'],
 traceRetry:['Follow more of the model inside the grid.','对照范字，|补全笔画。','對照範字，|補全筆畫。','duìzhào fànzì|bǔquán bǐhuà'],
 erase:['Clear grid','清空方格','清空方格','qīngkōng fānggé'],
 results:['Lesson results','课堂小结','課堂小結','kètáng xiǎojié'],
 recog:['First-try recognition','首次认读正确','首次認讀正確','shǒucì rèndú zhèngquè'],
 cooked:['Cooking steps completed','料理步骤完成','料理步驟完成','liàolǐ bùzhòu wánchéng'],
 sample:['Sample words for this playtest','本次示例词汇','本次示例詞彙','běn cì shìlì cíhuì'],
 capHint:['Slice below the green stem. Leave the thin cap on the board.','沿线切下|带蒂薄片，|留在案板上。','沿線切下|帶蒂薄片，|留在案板上。','yán xiàn qiē xià|dài dì báo piàn|liú zài ànbǎn shàng'],
 lift:['Pick up the piece and carry it over the rim.','拿起番茄块，|越过碗沿。','拿起番茄塊，|越過碗沿。','ná qǐ fānqié kuài|yuè guò wǎnyán'],
 rimOnly:['Lift the egg a little and touch the blue rim.','抬高一点，|轻碰蓝色碗沿。','抬高一點，|輕碰藍色碗沿。','tái gāo yìdiǎn|qīng pèng lánsè wǎnyán'],
 wTom:['Tomato','番茄','番茄','fānqié'],wEgg:['Egg','鸡蛋','雞蛋','jīdàn'],wCut:['Cut','切','切','qiē'],wCrack:['Knock','磕','磕','kē'],wFry:['Stir-fry','炒','炒','chǎo'],
 charFan:['Fan','番','番','fān'],charQie:['Qie','茄','茄','qié'],charJi:['Ji','鸡','雞','jī'],charDan:['Dan','蛋','蛋','dàn'],
 lessonHelp:['Practise five cooking words while making the dish.','边做菜，|边练五个词。','邊做菜，|邊練五個詞。','biān zuò cài|biān liàn wǔ ge cí'],
 spoonCue:['A spatula turns food in the wok.','铲子翻动食材。','鏟子翻動食材。','chǎnzi fāndòng shícái'],
 knifeCue:['A blade divides the fruit.','刀把果实分开。','刀把果實分開。','dāo bǎ guǒshí fēnkāi'],
 ingredientCue:['A food with a green stem.','带绿蒂的食材。','帶綠蒂的食材。','dài lǜ dì de shícái'],
 shellCue:['A food with a shell and a yolk.','有壳和蛋黄。','有殼和蛋黃。','yǒu ké hé dànhuáng'],
 rimCue:['The shell touches the rim.','外壳碰到碗沿。','外殼碰到碗沿。','wàiké pèng dào wǎnyán']
});
const Lesson=(()=>{
 const words=['wTom','wEgg','wCut','wCrack','wFry'];
 const chars=['wCut','wCrack','wFry','charFan','charQie','charJi','charDan'];
 const checkpoints={board:0,cut:2,crack:1,open:3,plate:4};
 const cues=['ingredientCue','shellCue','knifeCue','rimCue','spoonCue'];
 const cols=5,rows=4;
 let assigned='wCut';
 let view='',started=false,active=0,feedback='',records=[],tiles=[],ink={},doneStages=new Set(),pixelErrors=0,teacherOpen=false,revealed=false;
 let pixelPrompts=[];
 const box=()=>document.getElementById('lessonPanel'),button=(act,label,attrs='')=>'<button type="button" data-lesson="'+act+'" '+attrs+'>'+label+'</button>';
 const wi=i=>rubyWord(words[i],script);
 const cue=i=>'<div class="food-cue state-'+[0,3,1,2,4][i]+'" role="img" aria-label="'+dictionary[cues[i]][lang==='en'?0:lang==='hans'?1:2].replaceAll('|','')+'">'+(i===2?'<i>🔪</i>':i===4?'<i>🥢</i>':'')+'</div>';
 function shuffled(values){
   const result=values.slice();
   for(let i=result.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [result[i],result[j]]=[result[j],result[i]];
   }
   return result;
 }
 function resetPixelReview(){
   const vocabulary=words.map((_,i)=>i);
   pixelPrompts=[];
   while(pixelPrompts.length<cols*rows){
     const round=shuffled(vocabulary);
     if(round[0]===pixelPrompts[pixelPrompts.length-1]){
       [round[0],round[1]]=[round[1],round[0]];
     }
     pixelPrompts.push(...round.slice(0,cols*rows-pixelPrompts.length));
   }
   const layout=shuffled(pixelPrompts);
   // Even a coincidental match of the first row must not reward a left-to-right sweep.
   if(layout.slice(0,cols).every((word,i)=>word===pixelPrompts[i])){
     [layout[0],layout[1]]=[layout[1],layout[0]];
   }
   tiles=layout.map(word=>({word,wrong:0,on:false}));
   pixelErrors=0;
 }
 function reset(){resetPixelReview();view='';started=false;active=0;feedback='';revealed=false;doneStages=new Set();records=words.map(()=>({wrong:0,coloured:false}));ink={};teacherOpen=false}
 function open(type){endGrab();view=type;feedback='';render()}
 function gate(){
   if(!started){open('card');return}
   if(stage==='done'){open(revealed?'':'trace');return}
   if(Object.hasOwn(checkpoints,stage)&&!records[checkpoints[stage]].coloured){
     active=checkpoints[stage];open('find');return;
   }
   render();
 }
 function controls(){
   return '<details id="teacherConfig" '+(teacherOpen?'open':'')+'><summary>'+key('assignment')+'</summary>'+
     '<p>'+key('activeWord')+'</p><div class="choices">'+chars.map(k=>button('assign',rubyWord(k,script),
       'data-char="'+k+'" aria-pressed="'+(assigned===k)+'"')).join('')+'</div></details>';
 }
 function card(){
   return '<h2>'+key('lesson')+'</h2><p>'+key('lessonHelp')+'</p><div class="work-row">'+cue(0)+
     '<div><small>'+key('sample')+'</small><p class="vocab">'+words.map((_,i)=>wi(i)).join(' · ')+'</p>'+
     '<ol>'+['findTask','traceTask','pixelTask'].map(task=>'<li>'+key(task)+'</li>').join('')+'</ol>'+
     (!started?controls():'')+'</div></div>'+button('go',key(started?'kitchen':'startLesson'));
 }
 function find(){const rec=records[active];const choices=[active,(active+1)%5,(active+3)%5].sort((a,b)=>(a*3+active)%5-(b*3+active)%5);
   return '<h2>'+key('findTask')+'</h2><div class="work-row">'+cue(active)+'<div><p>'+key('ready')+'</p><div class="choices">'+choices.map(i=>button('word',wi(i),'data-word="'+i+'" '+(rec.coloured?'disabled':'')+(rec.coloured&&i===active?' class="paint-'+active+'"':''))).join('')+'</div>'+(rec.coloured?button('back',key('nextWord')):'')+'</div></div>'}
 function pixel(){
   const completed=tiles.length-pixelPrompts.length;
   const grid=tiles.map((tile,i)=>{
     const x=(i%cols)*100/(cols-1),y=Math.floor(i/cols)*100/(rows-1);
     const state=tile.on?'disabled class="lit" aria-label="'+(i+1)+'"':'';
     return button('tile',tile.on?'':wi(tile.word),'data-tile="'+i+'" '+state+' style="--x:'+x+'%;--y:'+y+'%"');
   }).join('');
   return '<h2>'+key('pixelTask')+' <small>'+completed+' / '+tiles.length+'</small></h2><div class="work-row">'+
     cue(pixelPrompts[0])+'<div><p>'+key('reviewHint')+'</p><div class="mosaic">'+grid+'</div></div></div>';
 }
 function character(){return dictionary[assigned][script==='hans'?1:2]}
 function sheet(){return ink[character()]??={lines:[],complete:false}}
 function tracing(){
   return '<h2>'+key('traceTask')+'</h2><p>'+key('traceHint')+' '+key('coveredHint')+'</p><div class="model">'+rubyWord(assigned,script)+'</div>'+
     '<div class="ink-wrap"><canvas width="240" height="240" id="inkGuide" aria-hidden="true"></canvas>'+
     '<canvas width="240" height="240" id="inkGrid" aria-label="'+keyText('traceTask')+'"></canvas></div>'+
     ((sheet().complete?'':button('erase',key('erase'))+button('check',key('checkTrace')))+button('reveal',key('uncover'),sheet().complete?'':'disabled'));
 }
 function keyText(k){return dictionary[k][lang==='en'?0:lang==='hans'?1:2].replaceAll('|','')}
 function results(){
   const attempted=[...records.filter(r=>r.coloured||r.wrong),...tiles.filter(t=>t.on||t.wrong)];
   const written=revealed||sheet().complete;
   const correct=attempted.filter(r=>(r.on||r.coloured)&&!r.wrong).length;
   const row=(k,val)=>'<div><span>'+key(k)+'</span><b>'+val+'</b></div>';
   return '<h2>'+key('results')+'</h2><div class="scores">'+
     row('recog',correct+' / '+attempted.length)+row('findTask',records.filter(r=>r.coloured).length+' / '+words.length)+
     row('pixelTask',tiles.filter(t=>t.on).length+' / '+tiles.length)+row('traceTask',(written?'1':'0')+' / 1')+
     row('cooked',doneStages.size+' / '+(cookingStages.length-1))+'</div>'+button('back',key('kitchen'));
 }
 function render(){
   const serve=document.getElementById('servedReview'),recipeCard=document.getElementById('lessonBtn');
   serve.hidden=stage!=='done'||!revealed||!!view;
   serve.disabled=!!servingCover?.visible;
   serve.innerHTML=key(pixelPrompts.length?'pixelTask':'results');
   recipeCard.hidden=stage==='done'||!!view;
   recipeCard.innerHTML=key('lesson');
   document.body.classList.toggle('lesson-open',!!view);
   box().hidden=!view;
   if(box().hidden)return;
   const body={card,find,pixel,trace:tracing,results}[view]();
   box().innerHTML=body+'<p role="status">'+(feedback?key(feedback):'')+'</p>';
   if(view==='trace')bindInk();
   const d=document.getElementById('teacherConfig');if(d)d.ontoggle=()=>teacherOpen=d.open;
 }
 function drawModel(context,colour){
   context.fillStyle=colour;context.font='180px "PingFang SC","PingFang TC",sans-serif';
   context.textAlign='center';context.textBaseline='middle';context.fillText(character(),120,125);
 }
 function bindInk(){
   const c=document.getElementById('inkGrid'),g=c.getContext('2d'),s=sheet();let live=null,id=null;
   drawModel(document.getElementById('inkGuide').getContext('2d'),'#cc887f55');
   const pos=e=>{const b=c.getBoundingClientRect();return [(e.clientX-b.left)*240/b.width,(e.clientY-b.top)*240/b.height]};
   function draw(){g.clearRect(0,0,240,240);g.lineWidth=8;g.lineCap=g.lineJoin='round';g.strokeStyle='#994433';
     for(const pts of s.lines){g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.stroke()}}
   c.onpointerdown=e=>{if(id!==null||s.complete)return;id=e.pointerId;c.setPointerCapture(id);live=[pos(e)];s.lines.push(live);draw()};
   c.onpointermove=e=>{if(e.pointerId!==id||!live)return;live.push(pos(e));draw()};
   c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
     if(e.pointerId!==id)return;
     if(e.type==='pointerup'&&live)live.push(pos(e));
     live=null;id=null;draw();
   };
   draw();
 }
 function checkInk(){
   const s=sheet(),size=240,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');drawModel(g,'#000');
   const mask=g.getImageData(0,0,size,size).data,lines=document.getElementById('inkGrid').getContext('2d').getImageData(0,0,size,size).data;
   function near(data,x,y){for(let dy=-10;dy<=10;dy+=3)for(let dx=-10;dx<=10;dx+=3){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<size&&b<size&&data[4*(b*size+a)+3]>70)return true}return false}
   let glyph=0,hit=0,drawn=0,on=0;for(let y=0;y<size;y+=3)for(let x=0;x<size;x+=3){const a=4*(y*size+x)+3;if(mask[a]>70){glyph++;if(near(lines,x,y))hit++}if(lines[a]>70){drawn++;if(near(mask,x,y))on++}}
   s.complete=drawn>15&&hit/glyph>.58&&on/drawn>.66;feedback=s.complete?'complete':'traceRetry';render();
 }
 document.addEventListener('click',e=>{
   if(e.target.closest('#servedReview')&&revealed){open(pixelPrompts.length?'pixel':'results');return}
   if(e.target.closest('#lessonBtn')&&!view&&stage!=='done'){open('card');return}
   const b=e.target.closest('[data-lesson]');if(!b)return;const a=b.dataset.lesson;feedback='';
   if(a==='assign'&&!started&&chars.includes(b.dataset.char)){assigned=b.dataset.char;teacherOpen=true}
   if(a==='go'){started=true;view=''}
   if(a==='back')view='';
   if(a==='word'&&view==='find'){
     const rec=records[active];
     if(rec.coloured)return;
     if(+b.dataset.word===active){rec.coloured=true;feedback='complete'}
     else{rec.wrong++;feedback='tryWord'}
   }
   if(a==='tile'&&view==='pixel'){
     const tile=tiles[Number(b.dataset.tile)];
     if(!revealed||!tile||tile.on||!pixelPrompts.length)return;
     if(tile.word===pixelPrompts[0]){
       tile.on=true;
       tile.wrong=pixelErrors;
       pixelErrors=0;
       pixelPrompts.shift();
       if(!pixelPrompts.length)view='results';
     }else{
       pixelErrors++;
       feedback='tryWord';
     }
   }
   if(a==='reveal'&&view==='trace'&&sheet().complete){revealed=true;view='';uncoverDish()}
   if(a==='erase'){sheet().lines=[];sheet().complete=false}
   if(a==='check'){checkInk();return}
   render()
 });
 reset();return {gate,render,reset,record:stage=>doneStages.add(stage),blocked:()=>!!view};
})();
