"use strict";

window.MonkeyVictory = (() => {
  const minimumDuration = 2750;

  function create() {
    const dialog = document.createElement("dialog");
    dialog.className = "monkey-victory";
    dialog.setAttribute("aria-labelledby","monkey-victory-title");
    const content = document.createElement("div");
    content.className = "monkey-victory-content";
    const image = new Image(626,626);
    image.src = "assets/monkey_win.webp";
    image.alt = "Довольная макака обнимает банан";
    image.className = "monkey-victory-image";
    const title = document.createElement("h2");
    title.id = "monkey-victory-title";
    const particles = document.createElement("div");
    particles.className = "monkey-victory-particles";
    particles.setAttribute("aria-hidden","true");
    const colors = ["#ffdd55","#fff3b1","#82dbb5","#cea9ff","#ff8d97"];
    for(let i=0;i<38;i++){
      const piece = document.createElement("span");
      const angle = i * 2.399963;
      const radius = 30 + (i % 8) * 4;
      piece.textContent = i % 4 === 0 ? "★" : i % 4 === 1 ? "✦" : "";
      if(!piece.textContent) piece.classList.add("confetti");
      piece.style.setProperty("--x", Math.cos(angle) * radius + "vw");
      piece.style.setProperty("--y", Math.sin(angle) * radius * .62 + "vh");
      piece.style.setProperty("--rotation", (i * 41 - 180) + "deg");
      piece.style.setProperty("--delay", (i % 7) * 49 + "ms");
      piece.style.setProperty("--particle",colors[i % colors.length]);
      particles.append(piece);
    }
    content.append(image,title);
    dialog.append(content,particles);
    dialog.addEventListener("cancel",event=>event.preventDefault());
    document.body.append(dialog);

    let active;
    function close(){
      if(active){
        clearTimeout(active.timer);
        active.release();
        active = null;
      }
      if(dialog.open)dialog.close();
    }

    async function show({golden, last, audio}){
      if(active)return false;
      const scene = {};
      active = scene;
      dialog.classList.toggle("golden",golden);
      title.textContent = golden ? "Золотой банан!" : last ? "Ура! Бананы!" : "Бананы!";
      dialog.showModal();
      const visual = new Promise(resolve=>{
        scene.release = resolve;
        scene.timer = setTimeout(resolve, minimumDuration);
      });
      await Promise.all([visual,audio()]);
      if(active !== scene)return false;
      close();
      return true;
    }

    return {show,close};
  }

  return {create};
})();
