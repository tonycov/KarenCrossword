// Mobile-friendly crossword for Karen Coventry's 40th — words hardcoded.
// Redesigned: more intersections, balanced across/down (4 each), and the clues are
// laid out in two columns (across | down) so Down clues appear alongside Across.

(() => {
  // Grid size
  const ROWS = 9, COLS = 9;

  // Word definitions (hardcoded). Each word has:
  // id, answer, clue, row (0-based), col (0-based), dir: "across"|"down", number
  // The layout was chosen to increase intersections and make the puzzle denser.
  const WORDS = [
    { id: '1-across', number: 1, answer: 'COVENTRY', clue: "Karen's last name", row: 2, col: 0, dir: 'across' }, // row2 col0..7
    { id: '1-down',   number: 1, answer: 'CAKE',    clue: "Sweet centerpiece with candles", row: 2, col: 0, dir: 'down' }, // row2..5 col0
    { id: '2-down',   number: 2, answer: 'KAREN',   clue: "The birthday girl's first name", row: 0, col: 6, dir: 'down' }, // col6 row0..4
    { id: '3-across', number: 3, answer: 'BIRTHDAY',clue: "What we're celebrating", row: 5, col: 1, dir: 'across' }, // row5 col1..8
    { id: '4-across', number: 4, answer: 'FORTY',   clue: "The big milestone age", row: 6, col: 1, dir: 'across' }, // row6 col1..5
    { id: '5-down',   number: 5, answer: 'LOVE',    clue: "Feeling (and a common card sentiment)", row: 0, col: 2, dir: 'down' }, // col2 row0..3
    { id: '6-across', number: 6, answer: 'BALLOONS',clue: "Colorful helium decorations", row: 8, col: 0, dir: 'across' }, // row8 col0..7
    { id: '7-down',   number: 7, answer: 'DOWN',    clue: "Opposite of up", row: 5, col: 6, dir: 'down' }, // col6 row5..8
  ];

  // Create a map of used cells to their letter (solution)
  const grid = Array.from({length: ROWS}, () => Array.from({length: COLS}, () => null));
  const cellMeta = {}; // key "r,c" -> {cells part of which word ids...}

  function placeWords() {
    for (const w of WORDS) {
      const word = w.answer.toUpperCase();
      if (w.dir === 'across') {
        for (let i = 0; i < word.length; i++) {
          const r = w.row, c = w.col + i;
          grid[r][c] = word[i];
          const key = `${r},${c}`;
          cellMeta[key] = cellMeta[key] || { letters: [], words: [] };
          cellMeta[key].words.push(w.id);
        }
      } else {
        for (let i = 0; i < word.length; i++) {
          const r = w.row + i, c = w.col;
          grid[r][c] = word[i];
          const key = `${r},${c}`;
          cellMeta[key] = cellMeta[key] || { letters: [], words: [] };
          cellMeta[key].words.push(w.id);
        }
      }
    }
  }

  placeWords();

  // Build DOM
  const crosswordEl = document.getElementById('crossword');
  const acrossListEl = document.getElementById('acrossList');
  const downListEl = document.getElementById('downList');
  const orientationBtn = document.getElementById('orientationBtn');
  const checkBtn = document.getElementById('checkBtn');
  const revealBtn = document.getElementById('revealBtn');
  const keyboardEl = document.getElementById('keyboard');
  const messageEl = document.getElementById('message');

  // Build grid cells
  const cells = {}; // "r,c" -> input element or null if block
  for (let r = 0; r < ROWS; r++) {
    const rowFrag = document.createDocumentFragment();
    for (let c = 0; c < COLS; c++) {
      const container = document.createElement('div');
      container.className = 'cell';
      container.dataset.r = r;
      container.dataset.c = c;
      if (!grid[r][c]) {
        container.classList.add('block');
        container.setAttribute('aria-hidden','true');
      } else {
        // If the position has a number (start of a word), show it
        const starts = WORDS.filter(w => {
          if (w.dir === 'across') return w.row === r && w.col === c;
          return w.dir === 'down' && w.col === c && w.row === r;
        });
        if (starts.length) {
          const num = document.createElement('div');
          num.className = 'num';
          num.textContent = starts[0].number;
          container.appendChild(num);
        }

        const input = document.createElement('input');
        input.className = 'input';
        input.type = 'text';
        input.maxLength = 1;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.inputMode = 'none'; // we'll use on-screen keyboard
        input.setAttribute('aria-label', `Letter at row ${r+1} column ${c+1}`);
        container.appendChild(input);
        cells[`${r},${c}`] = input;
      }
      rowFrag.appendChild(container);
    }
    crosswordEl.appendChild(rowFrag);
  }

  // Populate clues
  function renderClues() {
    acrossListEl.innerHTML = '';
    downListEl.innerHTML = '';
    for (const w of WORDS) {
      const li = document.createElement('li');
      li.className = 'clue-item';
      li.tabIndex = 0;
      li.dataset.wordId = w.id;
      li.innerHTML = `<strong>${w.number}.</strong> ${w.clue} <span class="len">(${w.answer.length})</span>`;
      li.addEventListener('click', () => selectWord(w.id));
      li.addEventListener('keydown', e => { if (e.key === 'Enter') selectWord(w.id); });
      if (w.dir === 'across') acrossListEl.appendChild(li);
      else downListEl.appendChild(li);
    }
  }
  renderClues();

  // Utilities to get word cells
  function getWordCells(word) {
    const list = [];
    if (word.dir === 'across') {
      for (let i = 0; i < word.answer.length; i++) {
        list.push({ r: word.row, c: word.col + i });
      }
    } else {
      for (let i = 0; i < word.answer.length; i++) {
        list.push({ r: word.row + i, c: word.col });
      }
    }
    return list;
  }

  // Small on-screen keyboard (letters A-Z + backspace)
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  function buildKeyboard() {
    keyboardEl.innerHTML = '';
    letters.forEach(l => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = l;
      b.addEventListener('click', () => insertLetter(l));
      keyboardEl.appendChild(b);
    });
    const back = document.createElement('button');
    back.className = 'btn';
    back.textContent = '⌫';
    back.addEventListener('click', backspace);
    keyboardEl.appendChild(back);
  }
  buildKeyboard();

  // State
  let currentDirection = 'across'; // user toggle
  let selectedWordId = WORDS.find(w => w.dir === 'across').id; // default to first across
  let selectedCell = null;

  // Selection and highlighting
  function clearHighlights() {
    document.querySelectorAll('.cell').forEach(el => el.classList.remove('selected','highlight'));
    document.querySelectorAll('.clue-item').forEach(li => li.classList.remove('active'));
  }

  function selectWord(wordId) {
    clearHighlights();
    selectedWordId = wordId;
    const word = WORDS.find(w => w.id === wordId);
    // highlight clue
    document.querySelectorAll('.clue-item').forEach(li => {
      if (li.dataset.wordId === wordId) li.classList.add('active');
    });
    // highlight its cells
    const coords = getWordCells(word);
    coords.forEach(({r,c}, idx) => {
      const cell = document.querySelector(`.cell[data-r='${r}'][data-c='${c}']`);
      if (cell) {
        cell.classList.add('highlight');
        // mark first as selected
        if (idx === 0) {
          cell.classList.add('selected');
          const input = cells[`${r},${c}`];
          if (input) {
            input.focus();
            selectedCell = {r,c};
          }
        }
      }
    });
    // make direction reflect the word direction
    currentDirection = word.dir;
    orientationBtn.textContent = `Direction: ${capitalize(currentDirection)}`;
  }

  function capitalize(s){ return s.charAt(0).toUpperCase()+s.slice(1); }

  // initial selection
  selectWord(selectedWordId);

  // orientation toggle
  orientationBtn.addEventListener('click', () => {
    currentDirection = currentDirection === 'across' ? 'down' : 'across';
    orientationBtn.textContent = `Direction: ${capitalize(currentDirection)}`;
  });

  // clicking a cell selects the word in the current direction that includes the cell (if any)
  crosswordEl.addEventListener('click', (e) => {
    const cell = e.target.closest('.cell');
    if (!cell || cell.classList.contains('block')) return;
    const r = Number(cell.dataset.r), c = Number(cell.dataset.c);
    const key = `${r},${c}`;
    const meta = cellMeta[key];
    if (!meta || meta.words.length === 0) return;

    // Prefer a word with the currentDirection; fallback to first available
    let chosen = null;
    for (const wId of meta.words) {
      const w = WORDS.find(x => x.id === wId && x.dir === currentDirection);
      if (w) { chosen = w; break; }
    }
    if (!chosen) chosen = WORDS.find(x => x.id === meta.words[0]);

    if (chosen) selectWord(chosen.id);
  });

  // keyboard interactions
  function insertLetter(ch) {
    if (!selectedCell) return;
    const {r,c} = selectedCell;
    const input = cells[`${r},${c}`];
    if (!input) return;
    input.value = ch;
    moveNextInWord(1);
  }

  function backspace() {
    if (!selectedCell) return;
    const {r,c} = selectedCell;
    const input = cells[`${r},${c}`];
    if (!input) return;
    input.value = '';
    moveNextInWord(-1, true);
  }

  function moveNextInWord(delta, stayIfEmpty = false) {
    const word = WORDS.find(w => w.id === selectedWordId);
    if (!word) return;
    const coords = getWordCells(word);
    // find index of selectedCell in coords
    let idx = coords.findIndex(p => p.r === selectedCell.r && p.c === selectedCell.c);
    if (idx === -1) {
      idx = 0;
    } else {
      if (!stayIfEmpty && delta > 0) {
        // only advance if current cell has a letter
        const val = (cells[`${selectedCell.r},${selectedCell.c}`].value || '').trim();
        if (!val) return;
      }
      idx = idx + delta;
    }
    if (idx < 0) idx = 0;
    if (idx >= coords.length) idx = coords.length - 1;
    const next = coords[idx];
    selectedCell = {r: next.r, c: next.c};
    const nextCell = document.querySelector(`.cell[data-r='${next.r}'][data-c='${next.c}']`);
    if (nextCell) {
      clearHighlights();
      selectWord(word.id);
      // re-highlight selected cell (selectWord will highlight first cell; now focus the correct one)
      const cellEl = document.querySelector(`.cell[data-r='${next.r}'][data-c='${next.c}']`);
      if (cellEl) {
        cellEl.classList.add('selected');
        const input = cells[`${next.r},${next.c}`];
        if (input) input.focus();
      }
    }
  }

  // Allow typing into inputs via click (mobile OS keyboard suppressed via inputMode=none)
  Object.values(cells).forEach(input => {
    input.addEventListener('focus', () => {
      // update selectedCell to reflect this input focus
      const parent = input.parentElement;
      selectedCell = { r: Number(parent.dataset.r), c: Number(parent.dataset.c) };
    });
    // prevent OS keyboard from showing on mobile: keep inputMode none — still allow paste? We'll ignore paste
    input.addEventListener('input', (e) => {
      // sanitize to first alpha char uppercase
      const v = (input.value || '').toUpperCase().replace(/[^A-Z]/g,'').slice(0,1);
      input.value = v;
      if (v) moveNextInWord(1);
    });
  });

  // Check answers
  function getCellValue(r,c) {
    const input = cells[`${r},${c}`];
    return input ? (input.value || '').toUpperCase() : '';
  }

  function checkAll() {
    const misses = [];
    for (const w of WORDS) {
      const coords = getWordCells(w);
      const entered = coords.map(({r,c}) => getCellValue(r,c)).join('');
      if (entered !== w.answer.toUpperCase()) misses.push(w);
    }
    if (misses.length === 0) {
      showMessage("All correct! Happy Birthday, Karen! 🎉", 3000);
      celebrate();
    } else {
      // highlight incorrect words briefly
      misses.forEach(w => {
        getWordCells(w).forEach(({r,c}) => {
          const cellEl = document.querySelector(`.cell[data-r='${r}'][data-c='${c}']`);
          if (cellEl) cellEl.classList.add('wrong');
        });
      });
      setTimeout(() => {
        document.querySelectorAll('.cell.wrong').forEach(el => el.classList.remove('wrong'));
      }, 1200);
      showMessage(`${misses.length} word(s) incorrect. Keep trying!`, 2200);
    }
  }
  checkBtn.addEventListener('click', checkAll);

  // Reveal — fills entire grid with solution (one-time safe)
  revealBtn.addEventListener('click', () => {
    if (!confirm("Reveal the answers? This will fill the puzzle.")) return;
    for (const w of WORDS) {
      for (const {r,c} of getWordCells(w)) {
        const input = cells[`${r},${c}`];
        if (input) input.value = grid[r][c];
      }
    }
    showMessage("Answers revealed. Happy birthday, Karen! 🎂", 2600);
    celebrate();
  });

  // small toast message
  function showMessage(msg, ms = 1800) {
    messageEl.textContent = msg;
    messageEl.style.display = 'block';
    setTimeout(() => { messageEl.style.display = 'none'; }, ms);
  }

  // Confetti celebration (simple emoji pieces)
  const confettiEl = document.getElementById('confetti');
  function celebrate() {
    confettiEl.innerHTML = '';
    confettiEl.style.display = 'block';
    const emojis = ['🎉','🥳','🎈','✨','🍰','🥂'];
    const pieces = 36;
    for (let i = 0; i < pieces; i++) {
      const d = document.createElement('div');
      d.className = 'piece';
      d.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      // random start x
      d.style.left = (Math.random()*100) + 'vw';
      d.style.fontSize = (12 + Math.random()*24) + 'px';
      d.style.animationDelay = (Math.random()*0.4) + 's';
      confettiEl.appendChild(d);
    }
    // hide after 3s
    setTimeout(() => { confettiEl.style.display = 'none'; confettiEl.innerHTML = ''; }, 3200);
  }

  // initial gentle instruction
  showMessage("Tap letters and use the keyboard below — direction toggle available", 2500);

  // select first across word by default
  selectWord('1-across');

})();