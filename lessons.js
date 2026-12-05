"use strict";

window.bananaLessons = (() => {
  const {words} = window.bananaCurriculum;
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const button = (text, action, cls = "quiet") => {
    const node = make("button", text, cls);
    node.type = "button";
    node.onclick = action;
    return node;
  };
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const english = node => { node.lang = "en"; return node; };
  const vowelIndex = word => word.search(/[ai]/);
  const phoneme = (letter, longness) => "ai".includes(letter) ? letter + (longness ? "-long" : "-short") : letter === "c" ? "k" : letter;
  function mount(root, id, config, context) {
    let alive = true;
    let busy = false;
    const header = make("header");
    const count = make("p", "Раунд " + id + " · Magic E", "lesson");
    const heading = make("h1", id === 10 ? "Meridian Reading — Magic E: A & I" : config.title);
    header.append(count, heading);
    const body = make("div", "", "lesson-body");
    const message = make("p", "", "lesson-message");
    message.role = "status";
    message.setAttribute("aria-live","polite");
    root.replaceChildren(header, body, message);

    function say(text) {
      if (alive) message.textContent = text;
    }
    function run(action) {
      if (!alive || busy) return;
      busy = true;
      return Promise.resolve().then(action).catch(() => say("Не удалось выполнить действие. Попробуй ещё раз.")).finally(() => {busy = false;});
    }
    async function play(key, onPlaying) {
      if (!alive) return false;
      if (!window.roundAudio[key]) {
        say("Отдельной записи «" + key + "» пока нет. Можно прочитать слово самому или послушать предложение.");
        return false;
      }
      const result = await context.speak(key,onPlaying);
      if (!result && alive) say("Звук не запустился. Попробуй нажать ещё раз.");
      return result;
    }
    function result(text) {
      if (!alive) return;
      context.complete();
      const surround = make("div", "", "lesson-center");
      surround.append(make("h2", text, "affirm"),
        button("К раундам", context.menu, "action"),
        button("Пройти ещё раз", () => {dispose(); window.dispatchEvent(new CustomEvent("banana-replay",{detail:id}));}));
      body.replaceChildren(surround);
      say("");
    }
    let wizard;
    const cleanup=[];
    function dispose() { alive = false; context.stopVoice(); context.stopEffect(); wizard?.dispose(); cleanup.forEach(fn=>fn()); }
    const api = {body, say, run, play, result, context, alive:()=>alive, busy:()=>busy,
      onDispose: fn=>cleanup.push(fn),
      wizard(holder) {
        wizard=window.meridianWizard.create();
        holder.append(wizard.element);
        return wizard;
      }};
    if (config.type === "transform") transformation(api, config);
    if (config.type === "catch") catchE(api, config);
    if (config.type === "read") reading(api, config);
    if (config.type === "pyramids") pyramids(api, config);
    if (config.type === "sheet") window.bananaWorksheet.mount(api, {make, button, english});
    return {dispose};
  }

  function buildLetters(row, word, {neutral=false, shush=false} = {}) {
    const vowel = vowelIndex(word);
    const longness = word.endsWith("e");
    const nodes = [...word].map((letter,i) => {
      const cls = i === vowel && !neutral ? (longness ? "awake" : "sleep zz") :
        i === word.length-1 && longness ? "magic" : "";
      const node = english(make("span",letter,"letter-tile " + cls));
      if (i === vowel && !neutral) {
        node.append(make("small", longness ? "✦" : "Zzz"));
        const face=make("i","","vowel-face");
        face.setAttribute("aria-hidden","true");
        node.append(face);
      }
      if (cls === "magic" && shush) {
        const finger = make("small","☝");
        node.append(finger);
        node.setAttribute("aria-label","Magic E молчит");
      }
      return node;
    });
    row.replaceChildren(...nodes);
    return nodes;
  }

  function dock(row, control, label) {
    const holder = make("div","","magic-dock");
    const icon = make("span","✦","magic-hat");
    icon.setAttribute("aria-hidden","true");
    control.setAttribute("aria-label",label);
    holder.append(icon, control, make("span",label));
    const dropZone = label.startsWith("Убрать") ? holder : row;
    row.ondragover = row.ondrop = null;
    dropZone.ondragover = event => event.preventDefault();
    dropZone.ondrop = event => {
      event.preventDefault();
      if (event.dataTransfer.getData("text/plain") === "magic-e") control.click();
    };
    control.draggable = true;
    control.ondragstart = event => event.dataTransfer.setData("text/plain","magic-e");
    return holder;
  }

  async function fly(api, stage, source, target, type) {
    if (!api.alive() || api.context.reduced()) return;
    const area=stage.getBoundingClientRect();
    const glyph=make("span", type==="letter"?"e":"✦", type==="letter"?"letter-tile magic flying-e":"spell-ray");
    glyph.setAttribute("aria-hidden","true");
    const x=source.x+source.width*(type==="letter"?.5:.88);
    const y=source.y+source.height*(type==="letter"?.5:.42);
    const dx=target.x+target.width*.5-x,dy=target.y+target.height*.48-y;
    glyph.style.left=(x-area.x)+"px";glyph.style.top=(y-area.y)+"px";
    stage.append(glyph);
    const transform=(px,py,angle,scale)=>"translate(-50%,-50%) translate("+px+"px,"+py+"px) rotate("+angle+"deg) scale("+scale+")";
    await glyph.animate([
      {transform:transform(0,0,-12,.64)},
      {transform:transform(dx*.55,dy*.48-24,9,.93)},
      {transform:transform(dx,dy,0,1)}
    ],{duration:type==="letter"?320:310,easing:"ease-out"}).finished.catch(()=>{});
    glyph.remove();
  }

  function transformation(api, config) {
    const {body, say, run, play, result, alive} = api;
    const frame = make("div","","lesson-center");
    const explain = make("p","В этих словах Magic E будит гласную. Гласная говорит своё имя, а конечная E молчит.");
    const counter = make("p","","lesson");
    const stage = make("div","","letter-stage");
    const row = make("div","","letter-row");
    const tools = make("div","","compare");
    const costume = make("div","","witch-stand");
    stage.append(costume,row,tools);
    const wizard=api.wizard(costume);
    frame.append(counter,explain,stage);
    body.replaceChildren(frame);
    let at = 0;

    async function sequence(word, nodes, reveal = false) {
      const longness = word.endsWith("e");
      const units = [...word].slice(0,longness ? -1 : undefined);
      if (reveal) nodes.forEach(node => {node.style.visibility="hidden";});
      for (let i=0;i<units.length;i++) {
        if (!alive()) return;
        const node=nodes[i];
        node.style.visibility="";
        await play(phoneme(units[i],longness),()=>node.classList.add("lit"));
        node.classList.remove("lit");
      }
      if (!alive()) return;
      await play(word,()=>nodes.forEach(node=>node.classList.add("lit")));
      nodes.forEach(node=>node.classList.remove("lit"));
    }

    async function wake(before, after, origin = wizard.element.getBoundingClientRect()) {
      if (!alive()) return;
      tools.replaceChildren();
      const nodes=buildLetters(row,after,{shush:true});
      wizard.set("prepare");
      const e=nodes.at(-1);
      e.style.visibility="hidden";
      const a=nodes[vowelIndex(after)];
      const stateBadge=a.querySelector("small");
      a.classList.replace("awake","sleep");
      stateBadge.textContent="Zzz";
      if(!api.context.reduced())await delay(85);
      if(!alive())return;
      api.context.effect("swoosh");
      wizard.set("swing");
      await fly(api,stage,origin,e.getBoundingClientRect(),"letter");
      if(!alive())return;
      e.style.visibility="";
      wizard.set("spark");
      await fly(api,stage,wizard.element.getBoundingClientRect(),a.getBoundingClientRect(),"spark");
      if(!alive())return;
      a.classList.replace("sleep","awake");
      stateBadge.textContent="✦";
      wizard.set("joy");
      if(api.context.effect("pop")) await delay(190);
      if(!alive())return;
      const spark=make("small","✦","wand");
      a.append(spark);
      say("Magic E разбудила гласную. Конечная E молчит.");
      await play(phoneme(config.vowel,true),()=>a.classList.add("lit"));
      a.classList.remove("lit");
      spark.remove();
      if(!alive())return;
      wizard.set("shush");
      await sequence(after,nodes);
      if (!alive()) return;
      tools.replaceChildren(
        english(button(before,()=>run(()=>play(before)))),
        english(button(after,()=>run(()=>play(after)))),
        button(at === config.pairs.length-1 ? "Завершить" : "Сравнил", () => run(async()=>{
          say("");
          if(++at===config.pairs.length)result("Magic E разбудила все гласные!");
          else await present();
        }),"action")
      );
    }

    async function present() {
      const [before,after]=config.pairs[at];
      counter.textContent=(at+1)+" / "+config.pairs.length;
      tools.replaceChildren();
      wizard.set("idle");
      const nodes=buildLetters(row,before);
      await sequence(before,nodes,true);
      if (!alive()) return;
      if(at<2) {
        say("Смотри, как Magic E будит букву.");
        await delay(310);
        await wake(before,after);
      } else {
        const predict=at>=4;
        say(predict ? "Прочитай новое слово про себя, затем проверь." : "Добавь Magic E нажатием или перетаскиванием.");
        const add=button(predict ? "Проверить" : "e",()=>run(()=>wake(before,after,add.getBoundingClientRect())),predict ? "action" : "letter-tile magic");
        tools.replaceChildren(predict ? add : dock(row,add,"Добавить Magic E"));
        if(predict) row.append(english(make("span","e","letter-tile magic")));
      }
    }

    const start=button("Начать",()=>run(present),"action");
    tools.append(start);
    say("Посмотри первые два превращения.");
  }

  function catchE(api, config) {
    const {body,say,run,play,result,alive,context}=api;
    const items=context.shuffle(config.items);
    const frame=make("div","","lesson-center");
    const counter=make("p","","lesson");
    const row=make("div","","letter-row");
    const tools=make("div","","compare");
    const costume=make("div","","catch-witch");
    frame.append(counter,costume,row,tools);
    const wizard=api.wizard(costume);
    body.replaceChildren(frame);
    let at=0,display=items[0][0],stars=0;
    const base=()=>items[at][0].replace(/e$/,"");
    const target=()=>items[at][1];

    async function toggle() {
      const awake=!display.endsWith("e");
      const source=awake ? tools.querySelector(".magic-dock button") : row.lastElementChild;
      const origin=source.getBoundingClientRect();
      wizard.set("prepare");
      if(!context.reduced())await delay(85);
      if(!alive())return;
      display=base()+(awake?"e":"");
      const nodes=draw();
      const vowel=nodes[vowelIndex(display)];
      const destination=awake?row.lastElementChild:tools.querySelector(".magic-dock button");
      destination.style.visibility="hidden";
      if(awake){
        vowel.classList.replace("awake","sleep");
        vowel.querySelector("small").textContent="Zzz";
      }else{
        vowel.classList.replace("sleep","awake");
        vowel.querySelector("small").textContent="✦";
      }
      wizard.set(awake?"swing":"sleepy");
      context.effect("swoosh");
      await fly(api,frame,origin,destination.getBoundingClientRect(),"letter");
      if(!alive())return;
      destination.style.visibility="";
      if(awake){
        wizard.set("spark");
        await fly(api,frame,wizard.element.getBoundingClientRect(),vowel.getBoundingClientRect(),"spark");
        if(!alive())return;
      }
      vowel.classList.toggle("awake",awake);
      vowel.classList.toggle("sleep",!awake);
      vowel.querySelector("small").textContent=awake?"✦":"Zzz";
      wizard.set(awake?"joy":"sleepy");
      say(awake?"Гласная проснулась.":"Гласная снова уснула.");
      if(context.effect("pop"))await delay(190);
      if(!alive())return;
      await play(phoneme(display[vowelIndex(display)],awake),()=>vowel.classList.add("lit"));
      vowel.classList.remove("lit");
      if(alive()&&awake)wizard.set("shush");
    }

    function draw() {
      const awake=display.endsWith("e");
      const nodes=buildLetters(row,display,{shush:awake});
      counter.textContent=(at+1)+" / "+items.length+" · ★ "+stars;
      const change=button(awake ? "Убрать E" : "e",()=>run(toggle),awake?"quiet":"letter-tile magic");
      if(awake) {
        const tile=row.lastElementChild;
        tile.replaceWith(button("e",()=>run(toggle),"letter-tile magic"));
        row.lastElementChild.draggable=true;
        row.lastElementChild.ondragstart=e=>e.dataTransfer.setData("text/plain","magic-e");
      }
      tools.replaceChildren(button("Слушать слово",()=>run(()=>play(target())),"listen"),
        dock(row,change,awake?"Убрать Magic E":"Добавить Magic E"),
        english(button("Check",()=>run(check),"action")));
      return nodes;
    }

    async function check() {
      if (display===target()) {
        await play(display);
        if (!alive()) return;
        stars++;
        say("★ Верно!");
        await delay(370);
        if (!alive()) return;
        if(++at===items.length) {result("Ты поймал Magic E! ★ "+stars+" / "+items.length);return;}
        display=items[at][0];
        wizard.set("idle");
        draw();
        await play(target());
        if (alive()) say("Добавь, убери или оставь E. Затем нажми Check.");
      } else {
        say("Попробуй ещё раз и послушай цель.");
        await play(target());
      }
    }

    draw();
    say("Сначала послушай, затем измени или оставь слово.");
    void run(()=>play(target()));
  }

  function reading(api, config) {
    const {body,say,run,play,result,alive,context}=api;
    const grid=make("div","","read-grid");
    const step=make("p","","lesson");
    const tools=make("div","","choices");
    body.replaceChildren(step,grid,tools);
    let field=0, listened=new Set();

    function draw() {
      const items=config.fields[field];
      step.textContent="Поле "+(field+1)+" / "+config.fields.length;
      grid.classList.remove("party");
      grid.replaceChildren(...items.map(word=>{
        const tile=english(button("",()=>run(async()=>{
          tile.classList.remove("bounce");
          void tile.offsetWidth;
          tile.classList.add("bounce");
          tile.addEventListener("animationend",()=>tile.classList.remove("bounce"),{once:true});
          if(await play(word)&&alive()){
            if(!listened.has(word)){
              listened.add(word);
              tile.classList.add("done");
              context.effect("ping");
              if(listened.size===items.length){
                grid.classList.add("party");
                say("Все шесть слов прослушаны! Можно послушать их снова.");
                await delay(context.reduced()?0:650);
                if(alive()){
                  grid.classList.remove("party");
                  advanceButton.hidden=false;
                }
              }
            }
          }
        }),"read-card"));
        tile.setAttribute("aria-label",word);
        const mark=make("span","★","read-star");
        mark.setAttribute("aria-hidden","true");
        const coin=make("img","","emcoin");
        coin.src="assets/meridian-emcoin.png";
        coin.alt="";
        tile.append(make("span",word,"read-word"),mark,coin);
        return tile;
      }));
      const advanceButton=button(field===config.fields.length-1?"Завершить":"Следующее поле",()=>{
        if(field===config.fields.length-1)result("Все слова можно прочитать ещё раз!");
        else {field++;listened=new Set();draw();}
      },"action");
      advanceButton.hidden=true;
      tools.replaceChildren(advanceButton);
      say("Сначала прочитай слово сам, потом нажми на него.");
    }
    draw();
  }

  function pyramids(api, config) {
    const {body,say,run,play,result,alive,context}=api;
    let at=0, expression=false, marks=false;
    const seen=new Set();
    const tabs=make("div","","tabs");
    const grid=make("div","","pyramid");
    const nav=make("div","","compare");
    body.replaceChildren(tabs,grid,nav);
    const highlight=button("Выделить Magic E",()=>{
      marks=!marks;
      draw();
    });
    const check=button("Read & Check",()=>{expression=false;context.stopVoice();draw();});
    const fluency=button("Прочесть с выражением",()=>{expression=true;context.stopVoice();draw();});
    tabs.append(check,fluency,highlight);

    function draw() {
      check.setAttribute("aria-pressed",String(!expression));
      fluency.setAttribute("aria-pressed",String(expression));
      highlight.setAttribute("aria-pressed",String(marks));
      const rows=config.lines[at].map(line=>{
        const row=english(make("div","","pyramid-row"));
        for(const token of words(line)){
          const key=token.toLowerCase().replace(/[^a-z]/g,"");
          const mark=marks&&/^[a-z]*[ai][b-df-hj-np-tv-z]e$/.test(key);
          const cls="reading-word"+(mark?" magic-mark":"")+(!window.roundAudio[key]&&!expression?" unavailable":"");
          if(expression)row.append(make("span",token,cls));
          else row.append(button(token,()=>run(()=>play(key)),cls));
        }
        return row;
      });
      grid.replaceChildren(...rows);
      const back=button("←",()=>{at--;context.stopVoice();draw();});
      back.disabled=at===0;
      back.setAttribute("aria-label","Предыдущая пирамидка");
      const forward=button("→",()=>{at++;context.stopVoice();draw();});
      forward.disabled=at===config.lines.length-1;
      forward.setAttribute("aria-label","Следующая пирамидка");
      const listen=button("Слушать предложение",()=>run(async()=>{
        const line=rows.at(-1), current=at;
        line.style.outline="3px solid #8658c1";
        if(await play("pyramid-"+String(at+1).padStart(2,"0"))) seen.add(current);
        line.style.outline="";
        if(alive()&&current===at) draw();
      }),"action");
      const markRead=button(seen.has(at)?"Прочитано ✓":"Прочитал",()=>{seen.add(at);draw();});
      nav.replaceChildren(back,make("span",(at+1)+" / "+config.lines.length),forward,expression?listen:markRead);
      if(seen.size===config.lines.length)nav.append(button("Завершить",()=>result("Все пирамидки пройдены!"),"action"));
      say(expression?"Прочитай предложение с выражением, а затем послушай, как оно звучит.":"Прочитай пирамидку. Нажми на слово, чтобы проверить себя.");
    }
    draw();
  }
  return {mount};
})();
