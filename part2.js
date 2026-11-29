(() => {
  'use strict';

  const STORAGE_KEY = 'secretMonsterPart2State';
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
    const state = loadState();
    saveState(state);
    homeVideo?.pause();
    showOnly(menuScreen);
    globalHomeButton?.classList.remove('hidden');
    menuScreen.querySelector('h2')?.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent('secretmonster:part2-open', { detail: { storageKey: STORAGE_KEY } }));
  };

  const returnHome = () => {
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

  window.MonsterWordQuest = Object.freeze({
    storageKey: STORAGE_KEY,
    vocabulary: Object.freeze(['head', 'eyes', 'ears', 'nose', 'mouth', 'arms', 'hands', 'legs', 'feet', 'tummy']),
    openMenu,
    returnHome,
    loadState
  });
})();
