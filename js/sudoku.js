'use strict';

const SudokuEngine = (() => {
  // Generate a fully solved sudoku board using backtracking
  function generateSolution() {
    const board = Array.from({ length: 9 }, () => Array(9).fill(0));
    solve(board);
    return board;
  }

  function isValid(board, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (board[row][i] === num) return false;
      if (board[i][col] === num) return false;
    }
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if (board[r][c] === num) return false;
      }
    }
    return true;
  }

  function solve(board) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          const nums = shuffle([1,2,3,4,5,6,7,8,9]);
          for (const n of nums) {
            if (isValid(board, r, c, n)) {
              board[r][c] = n;
              if (solve(board)) return true;
              board[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Remove cells to create a puzzle
  // Returns { puzzle, solution }
  function createPuzzle(difficulty) {
    const solution = generateSolution();
    const puzzle = solution.map(r => [...r]);

    // How many cells to remove
    const removes = { easy: 36, medium: 46, hard: 54 }[difficulty] || 46;

    let removed = 0;
    const positions = shuffle([...Array(81).keys()]);

    for (const pos of positions) {
      if (removed >= removes) break;
      const r = Math.floor(pos / 9);
      const c = pos % 9;
      const backup = puzzle[r][c];
      puzzle[r][c] = 0;

      // Check uniqueness (fast check)
      if (countSolutions(puzzle.map(row => [...row])) === 1) {
        removed++;
      } else {
        puzzle[r][c] = backup;
      }
    }

    return { puzzle, solution };
  }

  function countSolutions(board, limit = 2, count = { n: 0 }) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          for (let n = 1; n <= 9; n++) {
            if (isValid(board, r, c, n)) {
              board[r][c] = n;
              countSolutions(board, limit, count);
              if (count.n >= limit) return count.n;
              board[r][c] = 0;
            }
          }
          return count.n;
        }
      }
    }
    count.n++;
    return count.n;
  }

  return { createPuzzle, isValid };
})();
