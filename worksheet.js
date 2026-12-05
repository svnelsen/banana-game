"use strict";

window.bananaWorksheet = (() => {
  const key="meridian-banana-worksheet-v1";
  const addWords={cap:"cape",kit:"kite",mad:"made",pin:"pine"};
  const sortWords={cap:"sleep",cake:"awake",kite:"awake",bit:"sleep",mad:"sleep",pine:"awake",tape:"awake",fin:"sleep"};
  const pictures={kite:"Воздушный змей",bike:"Велосипед",cake:"Торт",snake:"Змея"};
  const sentences=["I can make a cake.","He can ride a bike.","She has a white kite.","We can swim in the lake."];
  function shape(c,fill,path,stroke="#254237"){
    c.beginPath();path(c);c.fillStyle=fill;c.fill();
    c.strokeStyle=stroke;c.lineWidth=3;c.lineJoin="round";c.lineCap="round";c.stroke();
  }
  function ellipse(c,x,y,rx,ry,fill){
    shape(c,fill,p=>p.ellipse(x,y,rx,ry,0,0,2*Math.PI));
  }
  function line(c,color,width,paint){
    c.beginPath();paint(c);c.lineWidth=width;c.lineCap="round";c.lineJoin="round";c.strokeStyle=color;c.stroke();
  }
  function picture(c,name,x,y,size){
    c.save();c.translate(x,y);c.scale(size/100,size/100);
    if(name==="kite"){
      shape(c,"#ad82ee",p=>{p.moveTo(51,9);p.lineTo(82,34);p.lineTo(48,64);p.lineTo(21,34);p.closePath();});
      shape(c,"#ffd969",p=>{p.moveTo(51,9);p.lineTo(82,34);p.lineTo(49,39);p.lineTo(21,34);p.closePath();});
      line(c,"#67459b",3,p=>{p.moveTo(48,64);p.bezierCurveTo(45,76,78,67,62,92);});
    }
    if(name==="bike"){
      for(const wx of [22,77])ellipse(c,wx,65,16,16,"#e9fff0");
      line(c,"#744aaf",5,p=>{p.moveTo(22,65);p.lineTo(42,40);p.lineTo(60,65);p.lineTo(22,65);p.moveTo(42,40);p.lineTo(68,39);p.lineTo(77,65);p.moveTo(60,65);p.lineTo(68,39);p.lineTo(63,27);p.lineTo(78,26);p.moveTo(32,38);p.lineTo(46,38);});
    }
    if(name==="cake"){
      ellipse(c,50,78,42,9,"#a8e7d3");
      shape(c,"#fbd08a",p=>p.rect(20,40,60,34));
      shape(c,"#f1a9c2",p=>{p.moveTo(20,39);p.lineTo(80,39);p.lineTo(80,53);p.quadraticCurveTo(70,62,61,53);p.quadraticCurveTo(52,65,43,53);p.quadraticCurveTo(32,61,20,53);p.closePath();});
      line(c,"#7951ab",5,p=>{p.moveTo(50,39);p.lineTo(50,25);});
      ellipse(c,50,19,4,7,"#ffcf41");
    }
    if(name==="snake"){
      line(c,"#2b6555",15,p=>{p.moveTo(13,72);p.bezierCurveTo(27,39,39,92,55,66);p.bezierCurveTo(63,52,55,28,77,32);});
      line(c,"#87ce57",10,p=>{p.moveTo(13,72);p.bezierCurveTo(27,39,39,92,55,66);p.bezierCurveTo(63,52,55,28,77,32);});
      ellipse(c,77,31,13,9,"#a7d95f");
      ellipse(c,81,28,2.1,2.2,"#253b2d");
      line(c,"#b84b65",2,p=>{p.moveTo(90,31);p.lineTo(97,32);});
    }
    c.restore();
  }

  function mount(api, ui){
    const {body,say,context,run,play}=api;
    const {make,button,english}=ui;
    const draft={name:"",added:{},sorted:{},matched:{},read:{},order:context.shuffle(Object.keys(pictures)),checked:false};
    try {
      const old=JSON.parse(localStorage.getItem(key)||"null");
      if(old)Object.assign(draft,old);
    } catch {}
    let sortPick="", matchPick="";
    const wrapper=make("div","","worksheet");
    const nav=make("div","","choices");
    body.replaceChildren(wrapper,nav);
    let connectionObserver, exportUrl;
    api.onDispose(()=>{
      connectionObserver?.disconnect();
      if(exportUrl) URL.revokeObjectURL(exportUrl);
    });
    function save(){
      try{localStorage.setItem(key,JSON.stringify(draft));}catch{}
    }
    function grades(){
      return [
        Object.keys(addWords).filter(w=>draft.added[w]).length,
        Object.keys(sortWords).filter(w=>draft.sorted[w]===sortWords[w]).length,
        Object.keys(pictures).filter(w=>draft.matched[w]===w).length
      ];
    }
    function edit(){
      draft.checked=false;
      save();
      draw();
    }
    function group(title){
      const section=make("section","","paper-section");
      section.append(make("h2",title));
      wrapper.append(section);
      return section;
    }
    function speaker(label, clip){
      const control=button("🔊",()=>run(()=>play(clip)),"sheet-speaker");
      control.setAttribute("aria-label","Послушать "+label);
      return control;
    }

    function sortChip(w){
      const chosen=draft.sorted[w];
      const tile=english(button(w,()=>run(async()=>{
        sortPick=w;
        wrapper.querySelectorAll(".sort-word").forEach(node=>{
          node.classList.toggle("selected",node.dataset.word===w);
        });
        await play(w);
      }),"answer-chip sort-word"+(sortPick===w?" selected":"")+(draft.checked&&chosen===sortWords[w]?" checked":"")));
      tile.dataset.word=w;
      return tile;
    }

    function assignHouse(id){
      if(!sortPick){say("Сначала выбери слово.");return;}
      const w=sortPick;
      const old=wrapper.querySelector('.sort-word[data-word="'+w+'"]');
      const before=old.getBoundingClientRect();
      draft.sorted[w]=id;
      sortPick="";
      edit();
      const next=wrapper.querySelector('.sort-word[data-word="'+w+'"]');
      const after=next.getBoundingClientRect();
      if(!context.reduced()){
        next.animate([{translate:(before.left-after.left)+"px "+(before.top-after.top)+"px",scale:".91"},
          {translate:"0 0",scale:"1"}],{duration:320,easing:"cubic-bezier(.15,.55,.3,1.04)"});
      }
      if(document.activeElement===document.body)next.focus({preventScroll:true});
    }

    function addLinks(board,names,scenes){
      const canvas=make("canvas","","match-lines");
      canvas.setAttribute("aria-hidden","true");
      board.append(canvas);
      const colors=["#8250b1","#248079","#ac6232","#4a69ad"];
      function render(){
        const area=board.getBoundingClientRect();
        if(!area.width)return;
        const ratio=Math.min(2,window.devicePixelRatio||1);
        canvas.width=Math.round(area.width*ratio);canvas.height=Math.round(area.height*ratio);
        const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);
        for(const [i,w] of Object.keys(pictures).entries()){
          const picked=draft.matched[w];
          if(!picked)continue;
          const a=names.children[i].getBoundingClientRect();
          const b=scenes.children[draft.order.indexOf(picked)].getBoundingClientRect();
          const x=a.left+a.width/2-area.left, y=a.bottom-area.top;
          const xx=b.left+b.width/2-area.left, yy=b.top-area.top;
          line(ctx,colors[i],3,p=>{p.moveTo(x,y);p.bezierCurveTo(x,y+(yy-y)*.54,xx,yy-(yy-y)*.54,xx,yy);});
        }
      }
      connectionObserver=new ResizeObserver(render);
      connectionObserver.observe(board);
      render();
    }

    function draw(){
      connectionObserver?.disconnect();
      wrapper.replaceChildren();
      const name=make("label","Имя ребёнка ");
      const input=make("input");
      input.type="text";
      input.maxLength=46;
      input.value=draft.name;
      input.oninput=()=>{draft.name=input.value;save();};
      name.append(input);
      wrapper.append(name);
      const add=group("1. Добавь волшебную E и прочитай новые слова.");
      const row=make("div","","sheet-items");
      for(const w of Object.keys(addWords)){
        const active=!!draft.added[w];
        const pair=make("div","","sheet-word-tools");
        const control=english(button(active?addWords[w]:w+" + e",()=>run(async()=>{
          draft.added[w]=!draft.added[w];
          edit();
          const next=wrapper.querySelector('[data-transform="'+w+'"]');
          if(!context.reduced())next.animate([{scale:".91"},{scale:"1.09"},{scale:"1"}],{duration:320});
          if(!active)await play(addWords[w]);
        }),"answer-chip"+(active?" checked":"")));
        control.dataset.transform=w;
        control.setAttribute("aria-label",active?"Убрать E из "+addWords[w]:"Добавить E к "+w);
        pair.append(speaker("исходное слово "+w,w),control);
        if(active)pair.append(speaker("новое слово "+addWords[w],addWords[w]));
        row.append(pair);
      }
      add.append(row);

      const sort=group("2. Кликни сначала на слово, а потом выбери тип гласной в нём: спящая или проснувшаяся.");
      const tokens=make("div","","sheet-items sort-tray");
      for(const w of Object.keys(sortWords)){
        if(!draft.sorted[w])tokens.append(sortChip(w));
      }
      const houses=make("div","","sort-houses");
      for(const [id,title] of [["sleep","Спящие"],["awake","Проснувшиеся"]]){
        const house=make("div","","sort-house "+id);
        const place=button(title,()=>assignHouse(id),"house "+id);
        const face=make("span",id==="sleep"?"— —  Zzz":"• •  ✦","house-face");
        face.setAttribute("aria-hidden","true");
        const interior=make("div","","house-interior");
        for(const w of Object.keys(sortWords))if(draft.sorted[w]===id)interior.append(sortChip(w));
        house.append(face,place,interior);
        house.addEventListener("click",event=>{if(!event.target.closest("button"))assignHouse(id);});
        houses.append(house);
      }
      sort.append(tokens,houses);

      const match=group("3. Прочитай слова и соедини с картинками.");
      const board=make("div","","match-board");
      const names=make("div","","match-row");
      const scenes=make("div","","match-row");
      const order=draft.order;
      for(const w of Object.keys(pictures)){
        names.append(english(button(w,()=>run(async()=>{
          matchPick=w;
          draw();
          await play(w);
        }),"answer-chip"+(matchPick===w?" selected":"")+(draft.checked&&draft.matched[w]===w?" checked":""))));
      }
      for(const [i,w] of order.entries()){
        const ctl=button("",()=>{
          if(!matchPick){
            if(draft.checked||draft.matched[w]===w)void run(()=>play(w));
            else say("Сначала выбери слово и найди его картинку.");
            return;
          }
          for(const claimed of Object.keys(draft.matched)) if(draft.matched[claimed]===w) delete draft.matched[claimed];
          draft.matched[matchPick]=w;
          matchPick="";
          edit();
        },"choice-art");
        ctl.setAttribute("aria-label","Картинка "+(i+1)+": "+pictures[w]);
        const canvas=make("canvas");
        canvas.width=100;canvas.height=100;
        canvas.setAttribute("aria-hidden","true");
        picture(canvas.getContext("2d"),w,0,0,100);
        ctl.append(canvas);
        scenes.append(ctl);
      }
      board.append(names,scenes);
      match.append(board);
      addLinks(board,names,scenes);

      const read=group("4. Прочитай предложения самостоятельно. Послушай, как они звучат, и отметь прочитанные предложения галочкой.");
      for(const [i,sentence] of sentences.entries()){
        const row=make("div","","sheet-sentence");
        const label=make("label","","sheet-check");
        const box=make("input");
        box.type="checkbox";
        box.checked=!!draft.read[i];
        box.onchange=()=>{draft.read[i]=box.checked;save();};
        label.append(box,english(make("span",sentence)));
        row.append(label,speaker("предложение "+(i+1),["pyramid-01","pyramid-02","pyramid-04","pyramid-05"][i]));
        read.append(row);
      }
      if(draft.checked){
        const score=grades();
        wrapper.append(make("p","Проверено: "+score[0]+"/4 · "+score[1]+"/8 · "+score[2]+"/4","affirm"));
      }
    }

    function exportSheet(){
      const canvas=document.createElement("canvas");
      canvas.width=1600;
      canvas.height=1840;
      const c=canvas.getContext("2d");
      c.fillStyle="#fff7db";c.fillRect(0,0,1600,1840);
      c.fillStyle="#154635";c.fillRect(0,0,1600,190);
      function print(text,x,y,size,color="#173c32",weight=700,maxWidth=1470){
        c.fillStyle=color;c.font=weight+" "+size+"px system-ui";c.fillText(text,x,y,maxWidth);
      }
      function panel(y,h,title){
        c.fillStyle="#fffdf1";c.fillRect(65,y,1470,h);
        print(title,97,y+64,37,"#633f99",750);
      }
      const score=grades();
      print("MERIDIAN READING",90,70,37,"#ffdf67");
      print("Magic E: A & I",90,144,61,"#fff9e4");
      print("Имя: "+(draft.name.trim()||"—"),84,259,42);
      panel(300,215,"1. Добавь волшебную E");
      Object.keys(addWords).forEach((w,i)=>print(w+" → "+(draft.added[w]?addWords[w]:"—"),102+i*338,431,42));
      print("Результат: "+score[0]+" / 4",100,484,30);
      panel(540,335,"2. Где живёт слово?");
      for(const [index,id] of ["sleep","awake"].entries()){
        const x=102+index*695;
        c.fillStyle=id==="sleep"?"#ffc78d":"#ffe580";
        c.fillRect(x,650,650,112);
        print(id==="sleep"?"Домик «Спящие»":"Домик «Проснувшиеся»",x+18,688,31);
        const placed=Object.keys(sortWords).filter(w=>draft.sorted[w]===id);
        print(placed.join(" · ")||"—",x+18,741,31,"#173c32",700,612);
      }
      const unsorted=Object.keys(sortWords).filter(w=>!draft.sorted[w]);
      if(unsorted.length) print("Без домика: "+unsorted.join(" · "),100,808,25);
      print("Результат: "+score[1]+" / 8",100,841,30);
      panel(900,382,"3. Соедини слова с картинками");
      draft.order.forEach((w,i)=>{
        picture(c,w,105+i*340,963,126);
      });
      Object.keys(pictures).forEach((w,i)=>{
        const pick=draft.order.indexOf(draft.matched[w]);
        const x=163+i*340,xx=163+pick*340;
        if(pick>=0)line(c,["#8250b1","#248079","#ac6232","#4a69ad"][i],6,p=>{p.moveTo(x,1162);p.bezierCurveTo(x,1118,xx,1136,xx,1093);});
        print(w,112+i*340,1204,38);
      });
      print("Результат: "+score[2]+" / 4",100,1252,30);
      panel(1310,390,"4. Отметки самостоятельного чтения");
      sentences.forEach((sentence,i)=>print((draft.read[i]?"✓":"□")+"  "+sentence,110,1444+i*62,42));
      print("Meridian School · Reading Marathon",85,1780,31,"#633f99");
      canvas.toBlob(blob=>{
        if(!blob || !api.alive())return;
        const url=URL.createObjectURL(blob);
        const link=make("a");
        link.href=url;
        link.download="Meridian-Magic-E.png";
        link.textContent="Открыть PNG";
        link.target="_blank";
        link.rel="noopener";
        link.className="quiet";
        const previous=nav.querySelector("a");
        if(previous){URL.revokeObjectURL(previous.href);previous.remove();}
        nav.append(link);
        link.click();
      },"image/png");
    }
    nav.append(button("Проверить задания",()=>{
      draft.checked=true;
      save();
      draw();
      if(grades().reduce((a,b)=>a+b,0)===16)context.complete();
      say("Отметки чтения — твой собственный отчёт.");
    }),button("Сохранить PNG",exportSheet,"action"));
    draw();
  }
  return {mount, key};
})();
