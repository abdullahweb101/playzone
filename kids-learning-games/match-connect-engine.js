
/*
  PlayZone Kids Learning Games
  Shared Match & Connect Engine
  File: kids-learning-games/match-connect-engine.js

  Used by:
  - match-fruits-names.html
  - match-vehicles-names.html
  - match-animals-names.html
  - match-everyday-things.html

  Requirements:
  1. Each HTML page defines window.MATCH_GAME_CONFIG before loading this file.
  2. The page includes the HTML elements referenced below.
  3. No external libraries or paid APIs are required.
*/

(() => {
  "use strict";

  const CONFIG = window.MATCH_GAME_CONFIG || {};

  const SETTINGS = {
    levels: {
      easy: 4,
      medium: 6,
      hard: 8
    },
    roundsPerLevel: 3,
    pointsPerMatch: 10,
    hintPenalty: 2,
    speechRate: 0.82,
    speechPitch: 1,
    speechVolume: 1
  };

  const $ = (selector, parent = document) =>
    parent.querySelector(selector);

  const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];

  const elements = {
    board: $("#matching-board"),
    words: $("#word-column"),
    pictures: $("#picture-column"),
    lines: $("#connection-lines"),
    score: $("#game-score"),
    round: $("#game-round"),
    level: $("#game-level"),
    progress: $("#game-progress"),
    progressText: $("#progress-text"),
    feedback: $("#game-feedback"),
    hint: $("#hint-button"),
    shuffle: $("#shuffle-button"),
    restart: $("#restart-button"),
    next: $("#next-round-button"),
    voice: $("#voice-select"),
    accent: $("#accent-select"),
    testVoice: $("#test-voice-button"),
    soundStatus: $("#voice-status"),
    stars: $("#game-stars"),
    streak: $("#game-streak"),
    completion: $("#completion-panel")
  };

  const state = {
    level: "easy",
    round: 1,
    score: 0,
    streak: 0,
    bestStreak: 0,
    matched: new Set(),
    selectedWord: null,
    activeWord: null,
    pointerId: null,
    dragging: false,
    dragPoint: null,
    currentPairs: [],
    usedIds: new Set(),
    hintCount: 0,
    voiceList: [],
    selectedVoice: null,
    accent: "en-US",
    completed: false,
    roundHistory: [],
    lastAnnouncement: ""
  };

  const data = Array.isArray(CONFIG.items) ? CONFIG.items : [];
  const gameName = CONFIG.title || "Matching Game";

  function announce(message, type = "info") {
    if (!elements.feedback) return;

    elements.feedback.textContent = message;
    elements.feedback.dataset.type = type;
    elements.feedback.setAttribute("role", "status");
    elements.feedback.setAttribute("aria-live", "polite");
  }

  function shuffleArray(items) {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  function getRequiredPairs() {
    return SETTINGS.levels[state.level] || 4;
  }

  function getItemPhrase(item) {
    return item.speech || item.phrase || item.name || item.word;
  }

  function getItemId(item) {
    return String(item.id || item.name || item.word).toLowerCase();
  }

  function validateData() {
    if (data.length < 8) {
      console.error(
        `${gameName}: At least 8 matching items are required.`
      );
      announce(
        "This game needs more matching items. Please check its game data.",
        "error"
      );
      return false;
    }

    const ids = new Set();

    for (const item of data) {
      if (
        !item ||
        !item.name ||
        !item.emoji ||
        !item.id
      ) {
        console.error("Invalid matching item:", item);
        return false;
      }

      const id = getItemId(item);

      if (ids.has(id)) {
        console.error("Duplicate matching item ID:", id);
        return false;
      }

      ids.add(id);
    }

    return true;
  }

  function createRoundItems() {
    const required = getRequiredPairs();

    let available = data.filter(
      item => !state.usedIds.has(getItemId(item))
    );

    if (available.length < required) {
      state.usedIds.clear();
      available = [...data];
    }

    const selected = shuffleArray(available).slice(0, required);

    selected.forEach(item => {
      state.usedIds.add(getItemId(item));
    });

    state.currentPairs = selected;
    state.matched.clear();
    state.selectedWord = null;
    state.activeWord = null;
    state.dragging = false;
    state.completed = false;
    state.hintCount = 0;

    return selected;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
  }

  function renderBoard() {
    if (!elements.words || !elements.pictures) {
      console.error(
        "Matching board is missing #word-column or #picture-column."
      );
      return;
    }

    elements.words.innerHTML = "";
    elements.pictures.innerHTML = "";

    const words = shuffleArray(state.currentPairs);
    const pictures = shuffleArray(state.currentPairs);

    words.forEach(item => {
      const card = createElement("button", "match-word-card");
      card.type = "button";
      card.dataset.matchId = getItemId(item);
      card.textContent = item.name;
      card.setAttribute(
        "aria-label",
        `Connect the word ${item.name} to its matching picture`
      );
      card.setAttribute("aria-pressed", "false");

      card.addEventListener("pointerdown", event => {
        beginDrag(event, card);
      });

      card.addEventListener("click", () => {
        if (!state.dragging) selectWord(item, card);
      });

      card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectWord(item, card);
        }
      });

      elements.words.appendChild(card);
    });

    pictures.forEach(item => {
      const card = createElement("button", "match-picture-card");
      card.type = "button";
      card.dataset.matchId = getItemId(item);

      const emoji = createElement("span", "match-picture-emoji", item.emoji);
      emoji.setAttribute("aria-hidden", "true");

      const caption = createElement(
        "span",
        "match-picture-caption",
        item.pictureLabel || "Picture"
      );

      card.append(emoji, caption);

      card.setAttribute(
        "aria-label",
        `Picture of ${item.name}`
      );

      card.addEventListener("click", () => {
        choosePicture(item, card);
      });

      elements.pictures.appendChild(card);
    });

    clearLines();
    updateInterface();
    requestAnimationFrame(drawSavedLines);
  }

  function selectWord(item, card) {
    if (state.completed || state.matched.has(getItemId(item))) return;

    $$(".match-word-card", elements.words).forEach(button => {
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
    });

    state.selectedWord = item;
    card.classList.add("is-selected");
    card.setAttribute("aria-pressed", "true");

    announce(`Now select the picture of ${item.name}.`);
  }

  function choosePicture(item, card) {
    if (state.completed || state.matched.has(getItemId(item))) return;

    if (!state.selectedWord) {
      announce("First choose a word from the left column.", "warning");
      return;
    }

    checkMatch(state.selectedWord, item);
  }

  function checkMatch(wordItem, pictureItem) {
    const wordId = getItemId(wordItem);
    const pictureId = getItemId(pictureItem);

    if (state.matched.has(wordId)) return;

    if (wordId === pictureId) {
      state.matched.add(wordId);
      state.score += SETTINGS.pointsPerMatch;
      state.streak += 1;
      state.bestStreak = Math.max(
        state.bestStreak,
        state.streak
      );

      const wordCard = $(
        `[data-match-id="${CSS.escape(wordId)}"]`,
        elements.words
      );

      const pictureCard = $(
        `[data-match-id="${CSS.escape(pictureId)}"]`,
        elements.pictures
      );

      if (wordCard) {
        wordCard.classList.add("is-matched");
        wordCard.disabled = true;
        wordCard.setAttribute("aria-pressed", "true");
      }

      if (pictureCard) {
        pictureCard.classList.add("is-matched");
        pictureCard.disabled = true;
      }

      state.selectedWord = null;
      state.activeWord = null;

      announce(`Great job! ${wordItem.name} is correct!`, "success");
      speakItem(wordItem);
      drawSavedLines();
      updateInterface();

      if (state.matched.size === state.currentPairs.length) {
        finishRound();
      }
    } else {
      state.streak = 0;
      state.selectedWord = null;

      $$(".match-word-card", elements.words).forEach(button => {
        button.classList.remove("is-selected");
        button.setAttribute("aria-pressed", "false");
      });

      announce("Not quite! Try another picture.", "warning");
      updateInterface();
    }
  }

  function getCardCenter(card, container) {
    if (!card || !container) return null;

    const cardRect = card.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    return {
      x: cardRect.left + cardRect.width / 2 - containerRect.left,
      y: cardRect.top + cardRect.height / 2 - containerRect.top
    };
  }

  function clearLines() {
    if (!elements.lines) return;
    elements.lines.innerHTML = "";
  }

  function drawLine(start, end, temporary = false) {
    if (!elements.lines || !start || !end) return;

    const line = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "line"
    );

    line.setAttribute("x1", start.x);
    line.setAttribute("y1", start.y);
    line.setAttribute("x2", end.x);
    line.setAttribute("y2", end.y);
    line.setAttribute("class", temporary ? "connection-line is-temporary" : "connection-line");

    elements.lines.appendChild(line);
  }

  function drawSavedLines() {
    if (!elements.board || !elements.lines) return;

    clearLines();

    const boardRect = elements.board.getBoundingClientRect();

    elements.lines.setAttribute("width", boardRect.width);
    elements.lines.setAttribute("height", boardRect.height);
    elements.lines.setAttribute(
      "viewBox",
      `0 0 ${boardRect.width} ${boardRect.height}`
    );

    state.currentPairs.forEach(item => {
      const id = getItemId(item);
      if (!state.matched.has(id)) return;

      const wordCard = $(
        `.match-word-card[data-match-id="${CSS.escape(id)}"]`,
        elements.words
      );

      const pictureCard = $(
        `.match-picture-card[data-match-id="${CSS.escape(id)}"]`,
        elements.pictures
      );

      const start = getCardCenter(wordCard, elements.board);
      const end = getCardCenter(pictureCard, elements.board);

      drawLine(start, end);
    });
  }

  function getPointerPosition(event) {
    const rect = elements.board.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function beginDrag(event, card) {
    if (
      state.completed ||
      card.disabled ||
      state.matched.has(card.dataset.matchId)
    ) return;

    event.preventDefault();

    state.dragging = true;
    state.pointerId = event.pointerId;
    state.activeWord = state.currentPairs.find(
      item => getItemId(item) === card.dataset.matchId
    );

    state.selectedWord = state.activeWord;
    state.dragPoint = getPointerPosition(event);

    card.classList.add("is-dragging");

    try {
      card.setPointerCapture(event.pointerId);
    } catch (_) {
      // Pointer capture may be unavailable on some older browsers.
    }

    drawDragLine();

    card.addEventListener("pointermove", moveDrag);
    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", cancelDrag);
  }

  function moveDrag(event) {
    if (!state.dragging || event.pointerId !== state.pointerId) return;

    state.dragPoint = getPointerPosition(event);
    drawDragLine();
  }

  function drawDragLine() {
    if (!state.activeWord || !elements.lines) return;

    drawSavedLines();

    const wordCard = $(
      `.match-word-card[data-match-id="${CSS.escape(getItemId(state.activeWord))}"]`,
      elements.words
    );

    const start = getCardCenter(wordCard, elements.board);

    if (start && state.dragPoint) {
      drawLine(start, state.dragPoint, true);
    }
  }

  function endDrag(event) {
    if (!state.dragging || event.pointerId !== state.pointerId) return;

    const target = document.elementFromPoint(
      event.clientX,
      event.clientY
    );

    const pictureCard = target
      ? target.closest(".match-picture-card")
      : null;

    const word = state.activeWord;

    resetDrag();

    if (!word) return;

    if (pictureCard) {
      const picture = state.currentPairs.find(
        item => getItemId(item) === pictureCard.dataset.matchId
      );

      if (picture) checkMatch(word, picture);
      return;
    }

    selectWord(
      word,
      $(
        `.match-word-card[data-match-id="${CSS.escape(getItemId(word))}"]`,
        elements.words
      )
    );

    announce(`Selected ${word.name}. Now tap its matching picture.`);
  }

  function cancelDrag() {
    resetDrag();
  }

  function resetDrag() {
    const draggingCard = $(".is-dragging", elements.words);

    if (draggingCard) {
      draggingCard.classList.remove("is-dragging");

      draggingCard.removeEventListener("pointermove", moveDrag);
      draggingCard.removeEventListener("pointerup", endDrag);
      draggingCard.removeEventListener("pointercancel", cancelDrag);
    }

    state.dragging = false;
    state.pointerId = null;
    state.activeWord = null;
    state.dragPoint = null;

    drawSavedLines();
  }

  function useHint() {
    if (state.completed) return;

    const unmatched = state.currentPairs.filter(
      item => !state.matched.has(getItemId(item))
    );

    if (!unmatched.length) return;

    const item = unmatched[0];

    state.hintCount += 1;
    state.score = Math.max(
      0,
      state.score - SETTINGS.hintPenalty
    );

    const wordCard = $(
      `.match-word-card[data-match-id="${CSS.escape(getItemId(item))}"]`,
      elements.words
    );

    const pictureCard = $(
      `.match-picture-card[data-match-id="${CSS.escape(getItemId(item))}"]`,
      elements.pictures
    );

    if (wordCard && pictureCard) {
      wordCard.classList.add("hint-highlight");
      pictureCard.classList.add("hint-highlight");

      window.setTimeout(() => {
        wordCard.classList.remove("hint-highlight");
        pictureCard.classList.remove("hint-highlight");
      }, 1500);
    }

    announce(`Hint: Find the picture that matches ${item.name}.`);
    updateInterface();
  }

  function shuffleRound() {
    if (state.completed) return;

    state.selectedWord = null;
    state.activeWord = null;
    state.dragging = false;

    renderBoard();
    announce("The cards have been shuffled. Try again!");
  }

  function updateInterface() {
    if (elements.score) {
      elements.score.textContent = String(state.score);
    }

    if (elements.round) {
      elements.round.textContent =
        `${state.round} / ${SETTINGS.roundsPerLevel}`;
    }

    if (elements.level) {
      elements.level.textContent =
        state.level.charAt(0).toUpperCase() + state.level.slice(1);
    }

    if (elements.streak) {
      elements.streak.textContent = String(state.streak);
    }

    if (elements.progress) {
      const total = state.currentPairs.length || 1;
      const percent = (state.matched.size / total) * 100;
      elements.progress.style.width = `${percent}%`;
      elements.progress.setAttribute("aria-valuenow", String(Math.round(percent)));
    }

    if (elements.progressText) {
      elements.progressText.textContent =
        `${state.matched.size} of ${state.currentPairs.length} pairs matched`;
    }

    if (elements.stars) {
      const count = Math.min(3, Math.floor(state.score / 40));
      elements.stars.textContent = "★".repeat(count) + "☆".repeat(3 - count);
    }

    if (elements.next) {
      elements.next.hidden = !state.completed;
    }
  }

  function finishRound() {
    state.completed = true;

    const roundScore = state.score;
    state.roundHistory.push({
      level: state.level,
      round: state.round,
      score: roundScore,
      hints: state.hintCount
    });

    announce(
      "Amazing work! You matched every pair in this round!",
      "success"
    );

    if (elements.next) {
      elements.next.hidden = false;
      elements.next.textContent =
        state.round < SETTINGS.roundsPerLevel
          ? "Start Next Round"
          : "Continue";
    }

    if (elements.completion) {
      elements.completion.hidden = false;
    }

    updateInterface();
  }

  function nextRound() {
    if (!state.completed) return;

    if (state.round < SETTINGS.roundsPerLevel) {
      state.round += 1;
      createRoundItems();
      renderBoard();
      announce(`Round ${state.round}. Let's match the pictures!`);
      return;
    }

    const levels = ["easy", "medium", "hard"];
    const currentIndex = levels.indexOf(state.level);

    if (currentIndex < levels.length - 1) {
      state.level = levels[currentIndex + 1];
      state.round = 1;
      state.usedIds.clear();
      createRoundItems();
      renderBoard();
      announce(
        `Great! You unlocked ${state.level}. Get ready for a new challenge!`,
        "success"
      );
    } else {
      announce(
        `Fantastic! You completed all levels of ${gameName}.`,
        "success"
      );

      if (elements.completion) {
        elements.completion.hidden = false;
      }

      if (elements.next) {
        elements.next.textContent = "Play Again";
        elements.next.hidden = false;
      }

      state.round = 1;
      state.level = "easy";
    }
  }

  function restartGame() {
    state.level = "easy";
    state.round = 1;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.matched.clear();
    state.usedIds.clear();
    state.roundHistory = [];
    state.hintCount = 0;
    state.completed = false;
    state.selectedWord = null;

    if (elements.completion) {
      elements.completion.hidden = true;
    }

    createRoundItems();
    renderBoard();
    announce("New game started. Match each word to its picture!");
  }

  function getVoices() {
    if (!("speechSynthesis" in window)) {
      state.voiceList = [];
      updateVoiceStatus("Speech is not supported by this browser.");
      return;
    }

    state.voiceList = window.speechSynthesis.getVoices();
    renderVoiceOptions();
  }

  function voiceScore(voice) {
    const name = `${voice.name} ${voice.voiceURI}`.toLowerCase();
    const lang = (voice.lang || "").toLowerCase();

    let score = 0;

    if (lang.startsWith(state.accent.toLowerCase())) score += 30;
    else if (lang.startsWith("en-")) score += 15;

    if (/natural|neural|enhanced|premium/.test(name)) score += 25;
    if (/google|microsoft|samantha|ava|alex|daniel/.test(name)) score += 15;
    if (/compact|basic/.test(name)) score -= 10;

    return score;
  }

  function chooseBestVoice() {
    const englishVoices = state.voiceList.filter(
      voice => (voice.lang || "").toLowerCase().startsWith("en")
    );

    const candidates = englishVoices.length
      ? englishVoices
      : state.voiceList;

    candidates.sort((a, b) => voiceScore(b) - voiceScore(a));

    state.selectedVoice = candidates[0] || null;

    if (elements.voice && state.selectedVoice) {
      elements.voice.value = state.selectedVoice.voiceURI;
    }

    updateVoiceStatus(
      state.selectedVoice
        ? `Selected voice: ${state.selectedVoice.name}`
        : "No installed speech voice was found."
    );
  }

  function renderVoiceOptions() {
    if (!elements.voice) return;

    elements.voice.innerHTML = "";

    if (!state.voiceList.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Loading available voices...";
      elements.voice.appendChild(option);
      return;
    }

    state.voiceList.forEach(voice => {
      const option = document.createElement("option");
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      elements.voice.appendChild(option);
    });

    chooseBestVoice();
  }

  function updateVoiceStatus(message) {
    if (elements.soundStatus) {
      elements.soundStatus.textContent = message;
    }
  }

  function setAccent(accent) {
    state.accent = accent || "en-US";
    chooseBestVoice();
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      updateVoiceStatus("Voice is unavailable in this browser.");
      return;
    }

    if (!text) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.rate = SETTINGS.speechRate;
    utterance.pitch = SETTINGS.speechPitch;
    utterance.volume = SETTINGS.speechVolume;
    utterance.lang = state.accent;

    if (state.selectedVoice) {
      utterance.voice = state.selectedVoice;
    }

    utterance.onstart = () => {
      updateVoiceStatus("Speaking...");
    };

    utterance.onend = () => {
      updateVoiceStatus(
        state.selectedVoice
          ? `Voice ready: ${state.selectedVoice.name}`
          : "Voice ready"
      );
    };

    utterance.onerror = () => {
      updateVoiceStatus("Voice playback failed. Try another voice.");
    };

    window.speechSynthesis.speak(utterance);
  }

  function speakItem(item) {
    const phrase = getItemPhrase(item);

    if (!phrase) return;

    const prefix = item.speechPrefix || CONFIG.speechPrefix || "";
    const sentence = prefix
      ? `${prefix} ${phrase}`
      : phrase;

    state.lastAnnouncement = sentence;
    speak(sentence);
  }

  function testVoice() {
    const example = CONFIG.voiceTestText ||
      `Hello! Welcome to ${gameName}. Let's learn together!`;

    speak(example);
  }

  function bindControls() {
    if (elements.hint) {
      elements.hint.addEventListener("click", useHint);
    }

    if (elements.shuffle) {
      elements.shuffle.addEventListener("click", shuffleRound);
    }

    if (elements.restart) {
      elements.restart.addEventListener("click", restartGame);
    }

    if (elements.next) {
      elements.next.addEventListener("click", () => {
        if (state.round === SETTINGS.roundsPerLevel &&
            state.level === "hard" &&
            state.completed) {
          restartGame();
        } else {
          nextRound();
        }
      });
    }

    if (elements.voice) {
      elements.voice.addEventListener("change", () => {
        const selected = state.voiceList.find(
          voice => voice.voiceURI === elements.voice.value
        );

        if (selected) {
          state.selectedVoice = selected;
          updateVoiceStatus(`Selected voice: ${selected.name}`);
        }
      });
    }

    if (elements.accent) {
      elements.accent.addEventListener("change", () => {
        setAccent(elements.accent.value);
      });
    }

    if (elements.testVoice) {
      elements.testVoice.addEventListener("click", testVoice);
    }

    window.addEventListener("resize", () => {
      if (state.matched.size) {
        requestAnimationFrame(drawSavedLines);
      }
    });
  }

  function setInitialAccent() {
    const requested = CONFIG.defaultAccent || "en-US";
    state.accent = requested;

    if (elements.accent) {
      elements.accent.value = requested;
    }
  }

  function init() {
    if (!validateData()) return;

    setInitialAccent();
    bindControls();

    if ("speechSynthesis" in window) {
      getVoices();

      window.speechSynthesis.addEventListener?.(
        "voiceschanged",
        getVoices
      );

      // Some browsers populate voices shortly after page load.
      window.setTimeout(getVoices, 500);
    } else {
      updateVoiceStatus("Speech synthesis is not supported.");
    }

    createRoundItems();
    renderBoard();

    announce(
      `Welcome to ${gameName}! Choose a word and connect it to the correct picture.`
    );
  }

  window.MatchConnectGame = {
    restart: restartGame,
    shuffle: shuffleRound,
    hint: useHint,
    speak,
    speakItem,
    getState: () => ({
      level: state.level,
      round: state.round,
      score: state.score,
      streak: state.streak,
      bestStreak: state.bestStreak,
      matched: state.matched.size,
      total: state.currentPairs.length
    })
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
