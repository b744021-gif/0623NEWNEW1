'use strict';

const App = (() => {
  let state = {
    puzzle: [],
    solution: [],
    board: [],      // current player board (0 = empty)
    given: [],      // boolean: is this cell given?
    notes: [],      // notes[r][c] = Set of digits
    selected: null, // { r, c }
    mistakes: 0,
    maxMistakes: 3,
    hintsLeft: 3,
    difficulty: 'easy',
    filled: 0,
    timerInterval: null,
    seconds: 0,
    gameOver: false,
    noteMode: false,
  };

  // DOM refs
  const boardEl = document.getElementById('board');
  const timerEl = document.getElementById('timer');
  const mistakesEl = document.getElementById('mistakes');
  const overlay = document.getElementById('overlay');
  const overlayIcon = document.getElementById('overlayIcon');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayMsg = document.getElementById('overlayMsg');
  const progressBar = document.getElementById('progressBar');
  const progressLabel = document.getElementById('progressLabel');
  const hintCount = document.getElementById('hintCount');

  // Init
  function init() {
    bindControls();
    newGame();
  }

  function bindControls() {
    // Difficulty
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.difficulty = btn.dataset.level;
      });
    });

    // New game
    document.getElementById('newGame').addEventListener('click', newGame);
    document.getElementById('playAgain').addEventListener('click', newGame);

    // Numpad
    document.querySelectorAll('.num-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const n = parseInt(btn.dataset.num);
        inputNumber(n);
      });
    });

    // Hint
    document.getElementById('hintBtn').addEventListener('click', useHint);

    // Keyboard
    document.addEventListener('keydown', onKeyDown);
  }

  function newGame() {
    clearInterval(state.timerInterval);
    const { puzzle, solution } = SudokuEngine.createPuzzle(state.difficulty);

    state.puzzle = puzzle;
    state.solution = solution;
    state.board = puzzle.map(r => [...r]);
    state.given = puzzle.map(r => r.map(v => v !== 0));
    state.notes = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, () => new Set())
    );
    state.selected = null;
    state.mistakes = 0;
    state.hintsLeft = 3;
    state.seconds = 0;
    state.gameOver = false;
    state.noteMode = false;
    state.filled = puzzle.flat().filter(v => v !== 0).length;

    overlay.classList.add('hidden');
    updateMistakes();
    updateHintCount();
    updateProgress();
    renderBoard();
    startTimer();
  }

  // Render
  function renderBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('tabindex', r === 0 && c === 0 ? '0' : '-1');

        if (state.given[r][c]) cell.classList.add('given');

        cell.addEventListener('click', () => selectCell(r, c));
        boardEl.appendChild(cell);
        updateCell(r, c);
      }
    }
    updateNumpadState();
  }

  function updateCell(r, c) {
    const cell = getCellEl(r, c);
    if (!cell) return;

    cell.innerHTML = '';
    cell.className = 'cell';
    cell.dataset.row = r;
    cell.dataset.col = c;

    if (state.given[r][c]) {
      cell.classList.add('given');
    } else {
      cell.classList.add('user-input');
    }

    const val = state.board[r][c];
    const notesSet = state.notes[r][c];

    if (val !== 0) {
      cell.textContent = val;
    } else if (notesSet.size > 0) {
      const grid = document.createElement('div');
      grid.className = 'cell-notes';
      for (let n = 1; n <= 9; n++) {
        const nd = document.createElement('div');
        nd.className = 'note-digit';
        nd.textContent = notesSet.has(n) ? n : '';
        grid.appendChild(nd);
      }
      cell.appendChild(grid);
    }

    applyHighlights();
  }

  function applyHighlights() {
    const { selected, board } = state;
    const selVal = selected ? board[selected.r][selected.c] : 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = getCellEl(r, c);
        if (!cell) continue;

        cell.classList.remove('selected', 'highlighted', 'same-number', 'error');

        if (selected && r === selected.r && c === selected.c) {
          cell.classList.add('selected');
        } else if (selected && (
          r === selected.r || c === selected.c ||
          (Math.floor(r/3) === Math.floor(selected.r/3) && Math.floor(c/3) === Math.floor(selected.c/3))
        )) {
          cell.classList.add('highlighted');
        }

        if (selVal !== 0 && board[r][c] === selVal &&
            !(selected && r === selected.r && c === selected.c)) {
          cell.classList.add('same-number');
        }
      }
    }
  }

  function getCellEl(r, c) {
    return boardEl.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
  }

  // Selection
  function selectCell(r, c) {
    if (state.gameOver) return;
    state.selected = { r, c };
    applyHighlights();
    updateNumpadState();
  }

  // Input
  function inputNumber(num) {
    if (state.gameOver) return;
    const { selected, given, board, notes, solution } = state;
    if (!selected) return;
    const { r, c } = selected;
    if (given[r][c]) return;

    if (state.noteMode && num !== 0) {
      // Toggle note
      const ns = notes[r][c];
      if (board[r][c] !== 0) return;
      if (ns.has(num)) ns.delete(num); else ns.add(num);
      updateCell(r, c);
      return;
    }

    if (num === 0) {
      // Erase
      if (board[r][c] !== 0) {
        board[r][c] = 0;
        if (!state.given[r][c]) state.filled--;
      }
      notes[r][c].clear();
      updateCell(r, c);
      updateProgress();
      updateNumpadState();
      return;
    }

    if (board[r][c] === num) return; // already placed

    // Clear notes in row/col/box
    clearRelatedNotes(r, c, num);

    if (num !== solution[r][c]) {
      state.mistakes++;
      updateMistakes();
      board[r][c] = num;
      const cell = getCellEl(r, c);
      cell.classList.add('error');
      cell.textContent = num;
      setTimeout(() => {
        board[r][c] = 0;
        updateCell(r, c);
      }, 600);
      if (state.mistakes >= state.maxMistakes) {
        endGame(false);
      }
      return;
    }

    const wasEmpty = board[r][c] === 0;
    board[r][c] = num;
    if (wasEmpty) state.filled++;

    updateCell(r, c);

    const cell = getCellEl(r, c);
    cell.classList.add('correct-flash');
    setTimeout(() => cell.classList.remove('correct-flash'), 400);

    updateProgress();
    updateNumpadState();

    if (state.filled === 81) {
      setTimeout(() => endGame(true), 300);
    }
  }

  function clearRelatedNotes(r, c, num) {
    for (let i = 0; i < 9; i++) {
      state.notes[r][i].delete(num);
      state.notes[i][c].delete(num);
    }
    const br = Math.floor(r/3)*3, bc = Math.floor(c/3)*3;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        state.notes[br+dr][bc+dc].delete(num);
      }
    }
  }

  function useHint() {
    if (state.gameOver || state.hintsLeft <= 0) return;
    const { selected, given, board, solution } = state;
    if (!selected) return;
    const { r, c } = selected;
    if (given[r][c] || board[r][c] === solution[r][c]) return;

    state.hintsLeft--;
    updateHintCount();
    state.notes[r][c].clear();

    const wasEmpty = board[r][c] === 0;
    board[r][c] = solution[r][c];
    if (wasEmpty) {
      state.filled++;
      state.given[r][c] = true; // treat as given after hint
      getCellEl(r, c).classList.add('given');
    }
    clearRelatedNotes(r, c, solution[r][c]);
    updateCell(r, c);
    updateProgress();
    updateNumpadState();

    if (state.filled === 81) setTimeout(() => endGame(true), 300);
  }

  // Keyboard
  function onKeyDown(e) {
    if (state.gameOver) return;
    const { selected } = state;

    const arrowMap = {
      ArrowUp:    [-1, 0], ArrowDown:  [1, 0],
      ArrowLeft:  [0, -1], ArrowRight: [0, 1],
    };

    if (e.key in arrowMap) {
      e.preventDefault();
      const [dr, dc] = arrowMap[e.key];
      const nr = selected ? Math.max(0, Math.min(8, selected.r + dr)) : 0;
      const nc = selected ? Math.max(0, Math.min(8, selected.c + dc)) : 0;
      selectCell(nr, nc);
      return;
    }

    if (e.key === 'n' || e.key === 'N') {
      state.noteMode = !state.noteMode;
      return;
    }

    if (e.key === 'Backspace' || e.key === 'Delete') {
      inputNumber(0);
      return;
    }

    const n = parseInt(e.key);
    if (n >= 1 && n <= 9) inputNumber(n);
  }

  // Timer
  function startTimer() {
    timerEl.textContent = '00:00';
    state.timerInterval = setInterval(() => {
      state.seconds++;
      timerEl.textContent = formatTime(state.seconds);
    }, 1000);
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  }

  // End game
  function endGame(won) {
    clearInterval(state.timerInterval);
    state.gameOver = true;

    if (won) {
      overlayIcon.textContent = '🎉';
      overlayTitle.textContent = '恭喜完成！';
      overlayMsg.textContent = `用時 ${formatTime(state.seconds)}，錯誤 ${state.mistakes} 次`;
    } else {
      overlayIcon.textContent = '😔';
      overlayTitle.textContent = '遊戲結束';
      overlayMsg.textContent = `錯誤次數達到上限（${state.maxMistakes} 次）`;
    }

    overlay.classList.remove('hidden');
  }

  // UI updates
  function updateMistakes() {
    mistakesEl.textContent = `${state.mistakes} / ${state.maxMistakes}`;
    if (state.mistakes >= state.maxMistakes) {
      mistakesEl.style.color = 'var(--error-text)';
    }
  }

  function updateHintCount() {
    hintCount.textContent = state.hintsLeft;
    const btn = document.getElementById('hintBtn');
    if (state.hintsLeft === 0) btn.classList.add('disabled');
    else btn.classList.remove('disabled');
  }

  function updateProgress() {
    const pct = (state.filled / 81) * 100;
    progressBar.style.width = pct + '%';
    progressLabel.textContent = `${state.filled} / 81`;
  }

  function updateNumpadState() {
    // Dim numbers that are fully placed (all 9 instances)
    const counts = Array(10).fill(0);
    state.board.flat().forEach(v => { if (v) counts[v]++; });
    document.querySelectorAll('.num-btn[data-num]').forEach(btn => {
      const n = parseInt(btn.dataset.num);
      if (n >= 1 && n <= 9) {
        if (counts[n] >= 9) btn.classList.add('disabled');
        else btn.classList.remove('disabled');
      }
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
