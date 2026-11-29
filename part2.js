(() => {
  'use strict';

  const STORAGE_KEY = 'secretMonsterPart2State';
  const vocabulary = Object.freeze(['head', 'eyes', 'ears', 'nose', 'mouth', 'arms', 'hands', 'legs', 'feet', 'tummy']);
  const games = {
    picture: { title: 'PICTURE MATCH', prompt: 'Choose a picture, then tap its word.' },
    listen: { title: 'LISTEN & MATCH', prompt: 'Listen, then choose the matching picture.' },
    memory: { title: 'MEMORY MATCH', prompt: 'Turn over two cards to find a picture and its word.' }
  };
  const defaultState = Object.freeze({
    version: 1,
    missions: {},
    lastMission: null
  });

  const entryButton = document.querySelector('#part2EntryButton');
  const menuScreen = document.querySelector('#part2MenuScreen');
  const homeScreen = document.querySelector('#homeScreen');
  const globalHomeButton = document.querySelector('#homeButton');
  const backButton = document.querySelector('#part2BackButton');
  const homeButton = document.querySelector('#part2HomeButton');
  const homeVideo = document.querySelector('#homeHeroVideo');
  const soundButton = document.querySelector('#soundButton');
  const playButton = document.querySelector('#playButton');
  const matchStart = document.querySelector('#monsterMatchStart');
  const matchScreen = document.querySelector('#monsterMatchScreen');
  const board = document.querySelector('#monsterMatchBoard');
  const feedback = document.querySelector('#monsterMatchFeedback');
  let session = null;
  let turnTimer;
  let clip;

  if (!entryButton || !menuScreen || !homeScreen) return;

  const loadState = () => {
    try {
      return { ...defaultState, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch {
      return { ...defaultState };
    }
  };

  const saveState = state => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The menu remains usable when browser storage is unavailable.
    }
  };

  const showOnly = screen => {
    document.querySelectorAll('.screen').forEach(item => item.classList.toggle('active', item === screen));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMenu = () => {
    stopMatch();
    const state = loadState();
    saveState(state);
    homeVideo?.pause();
    showOnly(menuScreen);
    globalHomeButton?.classList.remove('hidden');
    menuScreen.querySelector('h2')?.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent('secretmonster:part2-open', { detail: { storageKey: STORAGE_KEY } }));
  };

  const returnHome = () => {
    stopMatch();
    showOnly(homeScreen);
    globalHomeButton?.classList.add('hidden');
    homeVideo?.play().catch(() => {});
    entryButton.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent('secretmonster:part2-close'));
  };

  entryButton.addEventListener('click', openMenu);
  backButton?.addEventListener('click', returnHome);
  homeButton?.addEventListener('click', returnHome);

  globalHomeButton?.addEventListener('click', () => {
    if (menuScreen.classList.contains('active')) {
      homeVideo?.play().catch(() => {});
      window.dispatchEvent(new CustomEvent('secretmonster:part2-close'));
    }
  });

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function picture(word) {
    const file = ['head', 'feet', 'tummy'].includes(word) ? `monster_${word}_original` : word;
    return `<img src="assets/images/dictionary/${file}.png" alt="" draggable="false">`;
  }

  function stopClip() {
    clip?.pause();
    clip = null;
  }

  function stopMatch() {
    clearTimeout(turnTimer);
    stopClip();
    session = null;
  }

  function playWord(word, reportProblem = false) {
    stopClip();
    if (soundButton.getAttribute('aria-label') === 'Turn sound on') {
      if (reportProblem) feedback.textContent = 'Turn sound on, then tap HEAR AGAIN.';
      return;
    }
    const path = window.SECRET_MONSTER_AUDIO?.vocabulary[word];
    if (!path) {
      if (reportProblem) feedback.textContent = 'This recording is unavailable.';
      return;
    }
    const current = new Audio(path);
    clip = current;
    current.play().catch(() => {
      if (clip === current && reportProblem) feedback.textContent = 'The recording did not play. Tap HEAR AGAIN to retry.';
    });
  }

  function recordProgress() {
    const state = loadState();
    const missions = state.missions ?? {};
    const match = missions.monsterMatch ?? {};
    saveState({
      ...state,
      lastMission: 'monsterMatch',
      missions: {
        ...missions,
        monsterMatch: {
          ...match,
          [session.game]: Math.max(match[session.game] || 0, session.matched.length)
        }
      }
    });
  }

  function openMatch() {
    stopMatch();
    showOnly(matchScreen);
    const progress = loadState().missions?.monsterMatch ?? {};
    board.innerHTML = `<div class="match-mode-grid">${Object.entries(games).map(([id, game]) => {
      const count = Math.min(10, Math.max(0, Number(progress[id]) || 0));
      return `<article class="match-mode match-mode-${id}">
        <h3>${game.title}</h3><p>${game.prompt}</p>
        <p class="match-progress">${count === 10 ? 'Complete · 10 / 10' : `Best · ${count} / 10`}</p>
        <button data-start="${id}" aria-label="${count === 10 ? 'Replay' : 'Play'} ${game.title}">${count === 10 ? 'PLAY AGAIN' : 'PLAY'}</button>
      </article>`;
    }).join('')}</div>`;
    feedback.textContent = '';
    document.querySelector('#monsterMatchTitle').focus({ preventScroll: true });
  }

  function makeSet() {
    const words = session.words.slice(session.set * 5, session.set * 5 + 5);
    session.pictures = shuffle(words);
    session.labels = shuffle(words);
    session.deck = shuffle(words.flatMap(word => [{ word, kind: 'picture' }, { word, kind: 'word' }]));
    session.selected = null;
    session.flipped = [];
  }

  function makeQuestion() {
    const word = session.words[session.matched.length];
    session.choices = shuffle([word, ...shuffle(vocabulary.filter(other => other !== word)).slice(0, 3)]);
    session.answered = false;
  }

  function startGame(game) {
    stopMatch();
    session = { game, words: shuffle(vocabulary), matched: [], set: 0, locked: false };
    if (game === 'listen') makeQuestion();
    else makeSet();
    renderGame();
    board.querySelector('.match-prompt').focus();
    feedback.textContent = '';
    if (game === 'listen') playWord(session.words[0], true);
  }

  function renderGame(focusSelector) {
    const { game, matched, set } = session;
    const collection = [
      '<h4>YOUR MATCHES</h4>',
      ...matched.map(word => `<span>${picture(word)}${word}</span>`)
    ].join('');
    const complete = matched.length === vocabulary.length;
    const step = game === 'listen' ? `QUESTION ${Math.min(10, matched.length + (session.answered ? 0 : 1))} OF 10` : `SET ${set + 1} OF 2`;
    const prompt = complete ? 'ALL TEN MATCHES FOUND!' : games[game].prompt;
    const controllingNext = !complete && (game === 'listen' ? session.answered : set === 0 && matched.length === 5);
    board.innerHTML = `<section class="match-game match-mode-${game}" aria-label="${games[game].title}">
      <div class="match-game-heading">
        <h3>${games[game].title}</h3><span>${step} · ${matched.length} / 10 MATCHED</span>
      </div>
      <p class="match-prompt" tabindex="-1">${prompt}</p>
      ${complete ? '' : game === 'picture' ? pictureBoard() : game === 'listen' ? listenBoard() : memoryBoard()}
      ${complete ? `<button data-start="${game}">PLAY AGAIN</button>` : controllingNext ? `<button data-next>NEXT ${game === 'listen' ? 'QUESTION' : 'SET'}</button>` : ''}
      ${matched.length ? `<div class="match-collection">${collection}</div>` : ''}
    </section>`;
    if (focusSelector) board.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function pictureBoard() {
    const available = word => !session.matched.includes(word);
    return `<div class="match-tile-grid" aria-label="Pictures">${session.pictures.map((word, i) => `
      <button class="match-tile" data-picture="${i}" aria-label="Picture ${i + 1}" aria-pressed="${session.selected === word}" ${available(word) ? '' : 'disabled'}>${picture(word)}</button>`).join('')}</div>
      <div class="match-tile-grid" aria-label="Words">${session.labels.map((word, i) => `
      <button class="match-tile" data-label="${i}" ${available(word) ? '' : 'disabled'}>${word}</button>`).join('')}</div>`;
  }

  function listenBoard() {
    return `<button class="match-hear" data-hear ${session.answered ? 'disabled' : ''}>♪ HEAR AGAIN</button>
      <div class="match-tile-grid match-listen-grid" aria-label="Picture choices">${session.choices.map((word, i) => `
      <button class="match-tile" data-choice="${i}" aria-label="Picture ${i + 1}" ${session.answered ? 'disabled' : ''}>${picture(word)}</button>`).join('')}</div>`;
  }

  function memoryBoard() {
    return `<div class="match-tile-grid match-memory-grid" aria-label="Memory cards">${session.deck.map(({ word, kind }, i) => {
      const matched = session.matched.includes(word);
      const up = matched || session.flipped.includes(i);
      const label = up ? `Card ${i + 1}, ${kind === 'word' ? word : 'picture of ' + word}` : `Card ${i + 1}, face down`;
      const back = '<img src="assets/images/memory/memory_card_back.png" alt="" draggable="false">';
      return `<button class="match-tile ${up ? 'match-face-up' : 'match-card-back'}" data-card="${i}" aria-label="${label}" ${matched ? 'disabled' : ''}>${up ? (kind === 'picture' ? picture(word) : word) : back}</button>`;
    }).join('')}</div>`;
  }

  function correct(word, focusSelector = '[data-next], [data-start]') {
    session.matched.push(word);
    recordProgress();
    const finishedSet = session.matched.length === 5 && session.game !== 'listen';
    const finishedGame = session.matched.length === vocabulary.length;
    renderGame(finishedSet || finishedGame ? '[data-next], [data-start]' : focusSelector);
    feedback.textContent = `Great match! ${word.toUpperCase()}!`;
    if (session.game !== 'listen') playWord(word);
  }

  function retry(button, message) {
    feedback.textContent = message;
    button.classList.remove('match-wrong');
    void button.offsetWidth;
    button.classList.add('match-wrong');
  }

  function flipCard(index) {
    if (session.locked || session.flipped.includes(index)) return;
    session.flipped.push(index);
    const [first, second] = session.flipped.map(i => session.deck[i]);
    if (!second) {
      renderGame(`[data-card="${index}"]`);
      feedback.textContent = 'Now turn over another card.';
      return;
    }
    if (first.word === second.word && first.kind !== second.kind) {
      session.flipped = [];
      correct(first.word, '[data-card]:not(:disabled)');
      return;
    }
    session.locked = true;
    renderGame(`[data-card="${index}"]`);
    feedback.textContent = 'Those cards do not match. Try again!';
    turnTimer = setTimeout(() => {
      session.flipped = [];
      session.locked = false;
      renderGame(`[data-card="${index}"]`);
    }, 950);
  }

  board.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || session?.locked) return;
    const { start, next, hear, picture: pictureIndex, label, choice, card } = button.dataset;
    if (start) {
      startGame(start);
    } else if (next !== undefined) {
      if (session.game === 'listen') makeQuestion();
      else {
        session.set++;
        makeSet();
        stopClip();
      }
      renderGame('.match-prompt');
      feedback.textContent = '';
      if (session.game === 'listen') playWord(session.words[session.matched.length], true);
    } else if (hear !== undefined) {
      feedback.textContent = '';
      playWord(session.words[session.matched.length], true);
    } else if (pictureIndex !== undefined) {
      session.selected = session.pictures[pictureIndex];
      renderGame(`[data-picture="${pictureIndex}"]`);
      feedback.textContent = 'Now tap the matching word.';
    } else if (label !== undefined) {
      if (!session.selected) retry(button, 'Choose a picture first.');
      else if (session.selected !== session.labels[label]) retry(button, 'Try another word!');
      else {
        const word = session.selected;
        session.selected = null;
        correct(word, '[data-picture]:not(:disabled)');
      }
    } else if (choice !== undefined) {
      const word = session.words[session.matched.length];
      if (session.choices[choice] !== word) retry(button, 'Try another picture, or tap HEAR AGAIN.');
      else {
        session.answered = true;
        stopClip();
        correct(word);
      }
    } else if (card !== undefined) {
      flipCard(Number(card));
    }
  });

  matchStart.addEventListener('click', openMatch);
  document.querySelector('#monsterMatchBack').addEventListener('click', () => {
    if (session) openMatch();
    else {
      openMenu();
      matchStart.focus({ preventScroll: true });
    }
  });
  document.querySelector('#monsterMatchHome').addEventListener('click', returnHome);
  globalHomeButton.addEventListener('click', () => {
    if (matchScreen.classList.contains('active')) returnHome();
  }, { capture: true });
  soundButton.addEventListener('click', () => {
    if (soundButton.getAttribute('aria-label') === 'Turn sound on') stopClip();
  });
  // Let Part 1 finish its spoken welcome before switching to the new mission.
  const syncEntry = () => {
    entryButton.disabled = playButton.getAttribute('aria-label') === 'Skip introduction and continue';
  };
  new MutationObserver(syncEntry).observe(playButton, { attributes: true, attributeFilter: ['aria-label'] });
  syncEntry();

  window.MonsterWordQuest = Object.freeze({
    storageKey: STORAGE_KEY,
    vocabulary,
    openMenu,
    returnHome,
    loadState
  });
})();
