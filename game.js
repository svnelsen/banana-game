"use strict";

(() => {
  const {rounds} = window.bananaCurriculum;
  let roundId = 2;
  let decks = rounds[roundId].fields;
  let lesson = null;
  const palette = [
    ["#ffc956", "#db8529"], ["#bba0ff", "#8156bf"], ["#8ee4d9", "#409f94"],
    ["#ffacbb", "#d2627b"], ["#bde87d", "#75a443"], ["#ffc084", "#ca803e"],
    ["#8ccefb", "#548fc8"], ["#ffdd72", "#d3a137"], ["#d9b0f4", "#a872c6"]
  ];
  const $ = id => document.getElementById(id);
  const art = window.bananaArt;
  const victory = window.MonkeyVictory.create();
  const audio = $("voice");
  const effectsAudio = $("effect-audio");
  const storageKey = "meridian-banana-hunt-v1";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const winEffect = window.roundAudio.effectWin;
  const climbSounds = {
    jump: "audio/effects/climb-jump.wav", slide: "audio/effects/climb-slide.wav",
    summit: "audio/effects/climb-summit.wav", land: window.roundAudio["effect-pop"]
  };
  const warmClimbSounds = Object.fromEntries(Object.entries(climbSounds).map(([name, src]) => {
    const clip = new Audio(src);
    clip.preload = "auto";
    return [name, clip];
  }));
  const climb = window.MonkeyClimb.create({
    panel: $("climb"), monkey: $("monkey"), rungs: $("rungs"), steps: $("steps"),
    sparks: $("climb-sparks"), pose: art.pose, reducedMotion: motion,
    effect: name => playEffect(warmClimbSounds[name].src, .35)
  });

  let progress = 0;
  let completed = {};
  let effects = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    progress = Number.isInteger(saved.completed) ? Math.min(3, Math.max(0, saved.completed)) : 0;
    completed = saved.rounds && typeof saved.rounds === "object" ? {...saved.rounds} : {};
    if (progress && !Object.hasOwn(completed, 2)) completed[2] = progress;
    effects = saved.effects !== false;
  } catch {}

  let round = null;
  let phase = "menu";
  let cancelVoice;
  let voiceClips = new Map();

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({completed: Number(completed[2]) || 0, rounds: completed, effects})); } catch {}
  }

  function paintEffects() {
    $("effects").setAttribute("aria-pressed", String(effects));
    $("effects").querySelector("span").textContent = effects ? "✓" : "×";
  }

  function playEffect(src, volume = 1) {
    if (!src || !effects || !audio.paused) return Promise.resolve();
    return new Promise(resolve => {
      const events = ["ended", "error", "pause"];
      const finish = () => {
        clearTimeout(timer);
        for (const event of events) effectsAudio.removeEventListener(event, finish);
        resolve();
      };
      const timer = setTimeout(finish, 2000);
      for (const event of events) effectsAudio.addEventListener(event, finish);
      lessonEffect(src, volume)?.catch(finish);
    });
  }

  function lessonEffect(src, volume = 1) {
    if (!src || !effects || !audio.paused) return;
    effectsAudio.src = src;
    effectsAudio.volume = volume;
    const playing = effectsAudio.play();
    void playing.catch(() => {});
    return playing;
  }

  function stopVoice() {
    MeridianBlend.cancel();
    cancelVoice?.();
    audio.pause();
  }

  function warm(keys) {
    voiceClips = new Map();
    for (const key of keys) {
      const clip = new Audio(window.roundAudio[key]);
      clip.preload = "auto";
      voiceClips.set(key, clip);
    }
  }

  function speak(key, onPlaying) {
    stopVoice();
    effectsAudio.pause();
    const src = voiceClips.get(key)?.src || window.roundAudio[key];
    if (!src) return Promise.resolve(false);
    return new Promise(resolve => {
      let timer;
      const done = success => {
        if (cancelVoice !== cancel) return;
        clearTimeout(timer);
        audio.removeEventListener("ended", onEnd);
        audio.removeEventListener("error", onError);
        if (onPlaying) audio.removeEventListener("playing", onPlaying);
        cancelVoice = null;
        if (!success) audio.pause();
        resolve(success);
      };
      const cancel = () => done(false), onEnd = () => done(true), onError = cancel;
      cancelVoice = cancel;
      audio.src = src;
      audio.addEventListener("ended", onEnd);
      audio.addEventListener("error", onError);
      if (onPlaying) audio.addEventListener("playing", onPlaying, {once:true});
      timer = setTimeout(cancel, 6000);
      audio.play().catch(cancel);
    });
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function setPhase(value) {
    phase = value;
    $("listen").disabled = value !== "ready";
    $("listen").setAttribute("aria-busy", String(value === "prompt"));
    for (const block of $("board").children) {
      const available = value === "ready" && !block.classList.contains("gone");
      block.setAttribute("aria-disabled", String(!available));
      block.tabIndex = available ? 0 : -1;
    }
  }

  function view(name) {
    for (const id of ["home", "lobby", "game", "lesson-view", "finish"]) $(id).hidden = id !== name;
    $("menu").hidden = name === "home" || name === "lobby";
    $("climb-label").hidden = name !== "game";
    $("rungs").hidden = name !== "game";
    $("climb").hidden = name === "lesson-view" || name === "lobby";
    $("layout").classList.toggle("single", $("climb").hidden);
  }

  function menu() {
    round = null;
    lesson?.dispose();
    lesson = null;
    stopVoice();
    effectsAudio.pause();
    victory.close();
    $("reaction").hidden = true;
    $("combo").hidden = true;
    $("sound-cameo").hidden = true;
    setPhase("menu");
    view("lobby");
    climb.reset(null);
    paintLobby();
    $("round-list").querySelector("button")?.focus({preventScroll:true});
  }

  function buildBoard(words) {
    const board = $("board");
    board.style.setProperty("--columns", words.length === 4 ? "2" : "3");
    const colors = shuffle(palette);
    board.replaceChildren(...words.map((word, i) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "word";
      tile.lang = "en";
      tile.dataset.word = word;
      tile.textContent = word;
      tile.style.setProperty("--tile", colors[i][0]);
      tile.style.setProperty("--edge", colors[i][1]);
      return tile;
    }));
  }

  function trail(level) {
    $("trail").replaceChildren(...decks.map((_, i) => {
      const dot = document.createElement("span");
      dot.className = i === level ? "current" : i < progress ? "won" : "";
      dot.textContent = i < progress && i !== level ? "✓" : i + 1;
      dot.setAttribute("aria-label", "Поле " + (i + 1) + (i < progress ? ", пройдено" : ""));
      if (i === level) dot.setAttribute("aria-current", "step");
      return dot;
    }));
  }

  async function prompt(state, moveFocus = false) {
    if (round !== state) return;
    setPhase("prompt");
    $("status").textContent = "Слушай слово…";
    const played = await speak(state.sound || state.target);
    if (round !== state) return;
    $("status").textContent = played ? (state.rescue ? "Ещё несколько шагов до бананов!" : state.sound ? "Найди слово с этим звуком." : "Какое слово ты услышал?") : "Звук не запустился. Нажми «Слушать».";
    setPhase("ready");
    if (played && state.rescue && state.rescueMistakes >= 2) hint(state);
    if (!played || moveFocus) $("listen").focus({preventScroll:true});
  }

  function chooseNext(state) {
    state.target = state.pending.shift();
    state.errors = 0;
    clearHint();
  }

  async function startField(level, intro = false) {
    if (phase !== "menu" && phase !== "reward" && phase !== "finished") return;
    const words = decks[level];
    const config = rounds[roundId];
    const sound = config.sounds?.[level];
    const targets = config.targets?.[level] || words;
    const state = {
      level, goal: targets.length, height: 0, pending: shuffle(targets), sound,
      streak: 0, errors: 0, target: "", rescue: false, rescueMistakes: 0
    };
    round = state;
    warm([...words, ...(sound ? [sound] : []), "yes", "no", "listen-and-find", "find-all-the-words-with-this-sound", "fantastic-take-1"]);
    view("game");
    $("round-title").textContent = config.title;
    $("hunt-theme").textContent = roundId === 2 ? "A_E" : roundId === 4 ? "I_E" : "A_E · I_E";
    $("instruction").textContent = sound ? "Найди все слова с этим звуком" : "Послушай и найди слово";
    trail(level);
    buildBoard(words);
    climb.reset(state);
    chooseNext(state);
    setPhase("prompt");
    if (intro) await speak(sound ? "find-all-the-words-with-this-sound" : "listen-and-find");
    if (round !== state) return;
    if (sound) {
      const cameo = $("sound-cameo");
      cameo.textContent = sound[0].toUpperCase() + (sound.endsWith("short") ? " ᶻᶻ" : " ✦");
      cameo.classList.toggle("awake", sound.endsWith("long"));
      cameo.hidden = false;
      await delay(610);
      if (round !== state) return;
      cameo.hidden = true;
    }
    void prompt(state);
  }

  function clearHint() {
    for (const tile of $("board").querySelectorAll(".hint, .guided-away")) {
      tile.classList.remove("hint", "guided-away");
      tile.textContent = tile.dataset.word;
    }
  }

  function hint(state) {
    clearHint();
    const tile = [...$("board").children].find(item => item.dataset.word === state.target);
    if (!tile) return;
    tile.classList.add("hint");
    tile.replaceChildren();
    [...state.target].forEach((letter, i) => {
      if (letter === "a" || letter === "i" || (letter === "e" && i === state.target.length - 1)) {
        const underline = document.createElement("u");
        underline.textContent = letter;
        tile.append(underline);
      } else tile.append(document.createTextNode(letter));
    });
    if (state.rescue && state.rescueMistakes >= 2) {
      for (const other of $("board").children) {
        if (other !== tile) {
          other.classList.add("guided-away");
          other.setAttribute("aria-disabled", "true");
          other.tabIndex = -1;
        }
      }
      $("status").textContent = "Попробуй выделенное слово.";
      return;
    }
    $("status").textContent = "Посмотри на гласную и на конец слова.";
    const target = state.target;
    setTimeout(() => {
      if (round === state && target === state.target && phase === "ready") clearHint();
    }, 1400);
  }

  function sparks(container, count, distance, center = false) {
    container.replaceChildren();
    if (!effects || motion.matches) return;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement("i");
      const angle = (i / count) * Math.PI * 2 + .12;
      spark.textContent = i % 3 ? "✦" : "★";
      const r = (distance * (.63 + (i % 5) * .075));
      spark.style.setProperty("--dx", Math.round(Math.cos(angle) * r) + "px");
      spark.style.setProperty("--dy", Math.round(Math.sin(angle) * r) + "px");
      if (center) spark.style.left = spark.style.top = "0";
      container.append(spark);
    }
  }

  function flash(kind, label) {
    const panel = $("reaction");
    panel.className = "reaction " + kind;
    panel.style.setProperty("--burst-width", kind === "no" ? "70vw" : "78vw");
    panel.querySelector("strong").textContent = label;
    art.drawBurst(panel.querySelector("canvas"), kind);
    sparks(panel.querySelector(".sparks"), kind === "no" ? 0 : 13, Math.min(365, innerWidth * .42), true);
    panel.hidden = false;
  }

  function popTile(tile) {
    const board = $("board");
    const particles = document.createElement("div");
    particles.className = "tile-sparks";
    particles.style.left = (tile.offsetLeft + tile.offsetWidth / 2) + "px";
    particles.style.top = (tile.offsetTop + tile.offsetHeight / 2) + "px";
    particles.setAttribute("aria-hidden", "true");
    board.append(particles);
    sparks(particles, 8, Math.min(93, tile.offsetWidth / 2), true);
    tile.classList.add("correct");
    tile.setAttribute("aria-hidden", "true");
    tile.tabIndex = -1;
    tile.addEventListener("animationend", () => tile.classList.add("gone"), {once:true});
    setTimeout(() => {
      tile.classList.add("gone");
      particles.remove();
    }, 440);
  }

  function rescue(state) {
    state.rescue = true;
    const pool = shuffle(decks[state.level]);
    const allowed = rounds[roundId].targets?.[state.level] || pool;
    const target = shuffle(allowed).find(word => word !== state.target) || allowed[0];
    const distractors = pool.filter(word => word !== target && (!state.sound || !allowed.includes(word))).slice(0, 3);
    buildBoard(shuffle([target, ...distractors]));
    state.pending = [target];
    $("instruction").textContent = "Ещё немного — найди слово";
  }

  async function reward(state) {
    if (round !== state || phase === "reward") return;
    setPhase("reward");
    $("combo").hidden = true;
    progress = Math.max(progress, state.level + 1);
    completed[roundId] = progress;
    save();
    const last = state.level === decks.length - 1;
    const golden = last && rounds[roundId].golden;
    art.pose(golden ? "gold" : "win");
    const finished = await victory.show({
      golden, last,
      audio: async () => {
        await playEffect(winEffect);
        if (round === state) await speak(golden ? "fantastic-take-1" : "well-done");
      }
    });
    if (!finished || round !== state) return;
    await delay(185);
    if (round !== state) return;
    if (state.level < decks.length - 1) {
      void startField(state.level + 1);
    } else {
      setPhase("finished");
      $("hunt-result").textContent = golden ? "Золотой банан у макаки!" : "Все поля пройдены. Бананы у макаки!";
      view("finish");
      $("replay").focus({preventScroll:true});
    }
  }

  async function answer(tile, keyboard = false) {
    const state = round;
    if (!state || phase !== "ready" || !tile || tile.getAttribute("aria-disabled") === "true") return;
    const word = tile.dataset.word;
    const correct = state.sound ? (state.rescue ? word === state.target : [state.target, ...state.pending].includes(word)) : word === state.target;
    clearHint();
    tile.classList.add("pressed");
    setPhase("answer");
    $("status").textContent = "Послушай выбранное слово…";
    await speak(word);
    if (round !== state) return;
    tile.classList.remove("pressed");
    if (correct) {
      if (state.sound && word !== state.target) {
        state.pending = [state.target, ...state.pending.filter(candidate => candidate !== word)];
      }
      state.height++;
      state.streak++;
    } else {
      state.height = Math.max(0, state.height - 1);
      state.streak = 0;
      state.errors++;
      if (state.rescue) state.rescueMistakes++;
      tile.classList.add("wrong");
      setTimeout(() => tile.classList.remove("wrong"), 360);
    }
    const combo = correct && state.streak % 3 === 0;
    const summit = correct && state.height === state.goal;
    const movement = climb.move(state.height, summit ? "win" : combo ? "combo" : correct ? "yes" : "no", summit);
    $("status").textContent = correct ? (combo ? "Три подряд! Отлично!" : "Верно! Макака выше.") : "Попробуй ещё раз.";
    if (combo) $("combo").hidden = false;
    const feedbackVoice = movement.then(() => {
      if (round !== state) return;
      flash(correct ? "yes" : "no", correct ? "YES!" : "NO!");
      return speak(correct ? "yes" : "no");
    });
    await Promise.all([delay(correct ? 1290 : 850), feedbackVoice]);
    if (round !== state) return;
    $("reaction").hidden = true;
    if (correct) popTile(tile);
    if (summit) {
      if (state.sound) for (const block of $("board").querySelectorAll(".word:not(.gone):not(.correct)")) popTile(block);
      if (round === state) void reward(state);
      return;
    }
    $("combo").hidden = true;
    await delay(185);
    if (round !== state) return;
    if (correct) {
      if (state.pending.length === 0) {
        if (state.sound) for (const block of $("board").querySelectorAll(".word:not(.gone):not(.correct)")) popTile(block);
        if (state.sound) {
          await delay(350);
          if (round !== state) return;
        }
        rescue(state);
      }
      chooseNext(state);
    }
    art.pose("idle");
    await prompt(state, keyboard);
    if (round === state && !correct && state.errors >= 2) hint(state);
  }

  art.init();
  paintEffects();
  view("home");
  setPhase("menu");
  function paintLobby() {
    const total = rounds.slice(1).filter((config, index) =>
      config.fields && ["hunt","sound"].includes(config.type) ? completed[index + 1] === config.fields.length : completed[index + 1] === true
    ).length;
    $("overall").textContent = "Пройдено " + total + " из 10 раундов";
    $("round-list").replaceChildren(...rounds.slice(1).map((config, index) => {
      const id = index + 1;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "round-choice";
      button.dataset.round = id;
      const n = document.createElement("span");
      n.textContent = id;
      const label = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = config.title;
      const note = document.createElement("small");
      const value = completed[id];
      note.textContent = value === true || (config.fields && value === config.fields.length) ? "Пройдено" : typeof value === "number" && value > 0 ? config.note + " · " + value + "/" + config.fields.length : config.note;
      label.append(title, note);
      button.append(n, label);
      button.onclick = () => openRound(id);
      return button;
    }));
  }

  function openRound(id) {
    roundId = id;
    const config = rounds[id];
    if (config.type === "hunt" || config.type === "sound") {
      decks = config.fields;
      progress = Number(completed[id]) || 0;
      void startField(progress < decks.length ? progress : 0, true);
      return;
    }
    view("lesson-view");
    const context = {
      speak, stopVoice, shuffle, menu,
      effect: key => lessonEffect(window.roundAudio["effect-" + key]),
      stopEffect: () => effectsAudio.pause(),
      complete() { completed[id] = true; save(); },
      reduced: () => motion.matches
    };
    lesson = window.bananaLessons.mount($("lesson-view"), id, config, context);
  }

  window.addEventListener("banana-replay", event => openRound(event.detail));
  $("start").onclick = menu;
  $("replay").onclick = () => void startField(0, true);
  $("menu").onclick = menu;
  $("effects").onclick = () => {
    effects = !effects;
    if (!effects) effectsAudio.pause();
    paintEffects();
    save();
  };
  $("listen").onclick = () => {
    if (round && phase === "ready") {
      const state = round;
      void prompt(state).then(() => { if (round === state && state.errors >= 2) hint(state); });
    }
  };
  $("board").onclick = event => void answer(event.target.closest("button[data-word]"), event.detail === 0);
  $("reset").onclick = $("home-reset").onclick = $("lobby-reset").onclick = () => $("reset-dialog").showModal();
  $("reset-dialog").addEventListener("close", event => {
    if (event.target.returnValue !== "reset") return;
    progress = 0;
    completed = {};
    try { localStorage.removeItem(window.bananaWorksheet.key); } catch {}
    save();
    menu();
  });
})();
