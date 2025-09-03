
// returns True if we play as white 
function __init__() {
  const board = BoardState();
  const bottomPiece = board["a1"];
  return bottomPiece ? bottomPiece[0] === 'w' : false;
}


function BoardState() {
  // Find all the piece elements on the chess.com board
  const pieces = document.querySelectorAll(".piece");

  // Start with empty chess.js game
  const chess = new Chess();
  chess.clear();

  // Fill chess.js with pieces from DOM
  pieces.forEach(piece => {
      const classes = piece.className.split(" ");

      // Extract piece type (e.g., "wp", "bk")
      const pieceType = classes.find(c => /^[wb][prnbqk]$/.test(c));
      // Extract square (e.g., "square-11")
      const squareClass = classes.find(c => c.startsWith("square-"));

      if (pieceType && squareClass) {
          const coords = squareClass.split("-")[1]; // e.g., "11"
          const file = String.fromCharCode("a".charCodeAt(0) + parseInt(coords[0]) - 1);
          const rank = coords[1];
          const position = file + rank; // e.g., "e4"

          const color = pieceType[0]; // 'w' or 'b'
          const type = pieceType[1];  // 'p','n','b','r','q','k'

          chess.put({ type, color }, position);
      }
  });

  return chess;
}

function gameValue(chess) {
  if (chess.in_checkmate()) {
      return chess.turn() === 'w' ? -10000000 : 10000000;
  }
  if (chess.in_stalemate() || chess.in_draw()) {
      return 0;
  }

  const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Piece-square tables (simplified from Stockfish)
  const pst = {
      p: [
           0,  0,  0,  0,  0,  0,  0,  0,
          50, 50, 50, 50, 50, 50, 50, 50,
          10, 10, 20, 30, 30, 20, 10, 10,
           5,  5, 10, 25, 25, 10,  5,  5,
           0,  0,  0, 20, 20,  0,  0,  0,
           5, -5,-10,  0,  0,-10, -5,  5,
           5, 10, 10,-20,-20, 10, 10,  5,
           0,  0,  0,  0,  0,  0,  0,  0
      ],
      n: [
          -50,-40,-30,-30,-30,-30,-40,-50,
          -40,-20,  0,  5,  5,  0,-20,-40,
          -30,  5, 10, 15, 15, 10,  5,-30,
          -30,  0, 15, 20, 20, 15,  0,-30,
          -30,  5, 15, 20, 20, 15,  5,-30,
          -30,  0, 10, 15, 15, 10,  0,-30,
          -40,-20,  0,  0,  0,  0,-20,-40,
          -50,-40,-30,-30,-30,-30,-40,-50
      ],
      b: [
          -20,-10,-10,-10,-10,-10,-10,-20,
          -10,  5,  0,  0,  0,  0,  5,-10,
          -10, 10, 10, 10, 10, 10, 10,-10,
          -10,  0, 10, 10, 10, 10,  0,-10,
          -10,  5,  5, 10, 10,  5,  5,-10,
          -10,  0,  5, 10, 10,  5,  0,-10,
          -10,  0,  0,  0,  0,  0,  0,-10,
          -20,-10,-10,-10,-10,-10,-10,-20
      ],
      r: [
           0,  0,  0,  0,  0,  0,  0,  0,
           5, 10, 10, 10, 10, 10, 10,  5,
          -5,  0,  0,  0,  0,  0,  0, -5,
          -5,  0,  0,  0,  0,  0,  0, -5,
          -5,  0,  0,  0,  0,  0,  0, -5,
          -5,  0,  0,  0,  0,  0,  0, -5,
          -5,  0,  0,  0,  0,  0,  0, -5,
           0,  0,  0,  5,  5,  0,  0,  0
      ],
      q: [
          -20,-10,-10, -5, -5,-10,-10,-20,
          -10,  0,  0,  0,  0,  0,  0,-10,
          -10,  0,  5,  5,  5,  5,  0,-10,
           -5,  0,  5,  5,  5,  5,  0, -5,
            0,  0,  5,  5,  5,  5,  0, -5,
          -10,  5,  5,  5,  5,  5,  0,-10,
          -10,  0,  5,  0,  0,  0,  0,-10,
          -20,-10,-10, -5, -5,-10,-10,-20
      ],
      k: [
          -30,-40,-40,-50,-50,-40,-40,-30,
          -30,-40,-40,-50,-50,-40,-40,-30,
          -30,-40,-40,-50,-50,-40,-40,-30,
          -30,-40,-40,-50,-50,-40,-40,-30,
          -20,-30,-30,-40,-40,-30,-30,-20,
          -10,-20,-20,-20,-20,-20,-20,-10,
           20, 20,  0,  0,  0,  0, 20, 20,
           20, 30, 10,  0,  0, 10, 30, 20
      ]
  };

  let score = 0;

  // Material + PST
  const board = chess.board(); // chess.js board as 2D array
    for (let rank = 0; rank < 8; rank++) {
        for (let file = 0; file < 8; file++) {
            const piece = board[rank][file];
            if (!piece) continue;

            const index = rank * 8 + file;
            const value = values[piece.type] || 0;
            const table = pst[piece.type] || new Array(64).fill(0);
            const tableValue = piece.color === 'w' ? table[index] : -table[63 - index];

            score += piece.color === 'w' ? value + tableValue : -(value + tableValue);
        }
    }

  // Mobility
  const mobilityBonus = chess.moves().length;
  score += chess.turn() === 'w' ? mobilityBonus : -mobilityBonus;

  // Pawn structure: penalize doubled and isolated pawns
  const filePawns = { w: Array(8).fill(0), b: Array(8).fill(0) };
  chess.SQUARES.forEach(square => {
      const piece = chess.get(square);
      if (!piece || piece.type !== 'p') return;
      const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
      filePawns[piece.color][file]++;
  });

  for (let color of ['w', 'b']) {
      for (let f = 0; f < 8; f++) {
          if (filePawns[color][f] > 1) {
              score += color === 'w' ? -20 * (filePawns[color][f] - 1) : 20 * (filePawns[color][f] - 1);
          }
          if (filePawns[color][f] === 1) {
              const isolated = (f === 0 ? filePawns[color][f + 1] === 0 :
                               f === 7 ? filePawns[color][f - 1] === 0 :
                               filePawns[color][f - 1] === 0 && filePawns[color][f + 1] === 0);
              if (isolated) score += color === 'w' ? -15 : 15;
          }
      }
  }

  // Simple king safety: bonus if castled
  ['w', 'b'].forEach(color => {
      const kingside = color === 'w' ? 'e1' : 'e8';
      const king = chess.get(kingside);
      if (king && king.type === 'k' && king.color === color) {
          const castled = color === 'w' ? (chess.get('g1')?.type === 'r' || chess.get('c1')?.type === 'r') :
                                          (chess.get('g8')?.type === 'r' || chess.get('c8')?.type === 'r');
          if (castled) score += color === 'w' ? 30 : -30;
      }
  });

  return score;
}

// Maximising player
// Maximising player
// Simple move sorter: captures first
function sortedMoves(chess) {
  const moves = chess.moves();
  const captures = moves.filter(m => m.includes('x'));
  const others = moves.filter(m => !m.includes('x'));
  return [...captures, ...others];
}



function maximise(chess, depth, alpha = -Infinity, beta = Infinity) {
  if (depth === 0 || chess.game_over()) {
      return { value: gameValue(chess), move: null };
  }

  let bestValue = -Infinity;
  let bestMove = null;

  const moves = sortedMoves(chess);

  for (const move of moves) {
      chess.move(move);
      const { value } = minimise(chess, depth - 1, alpha, beta);
      chess.undo();

      if (value > bestValue) {
          bestValue = value;
          bestMove = move;
      }

      alpha = Math.max(alpha, bestValue);
      if (beta <= alpha) break; // alpha-beta pruning
  }

  return { value: bestValue, move: bestMove };
}

function minimise(chess, depth, alpha = -Infinity, beta = Infinity) {
  if (depth === 0 || chess.game_over()) {
      return { value: gameValue(chess), move: null };
  }

  let bestValue = Infinity;
  let bestMove = null;

  const moves = sortedMoves(chess);

  for (const move of moves) {
      chess.move(move);
      const { value } = maximise(chess, depth - 1, alpha, beta);
      chess.undo();

      if (value < bestValue) {
          bestValue = value;
          bestMove = move;
      }

      beta = Math.min(beta, bestValue);
      if (beta <= alpha) break; // alpha-beta pruning
  }

  return { value: bestValue, move: bestMove };
}

// Wrapper
function minimax(chess, depth, isWhite) {
  return isWhite ? maximise(chess, depth) : minimise(chess, depth);
}


chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "compute_best_move") {
    const board = BoardState();
    const result = minimax(board, 4, true); // depth can be tuned
    sendResponse(result);
  }
  return true;
});

