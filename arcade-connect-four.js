"use strict";
/** Strict, deterministic Connect Four rules shared by browser and Node tests. */
var ConnectFourCore;
(function (ConnectFourCore) {
    ConnectFourCore.ROWS = 6;
    ConnectFourCore.COLUMNS = 7;
    ConnectFourCore.CONNECT = 4;
    const DIRECTIONS = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];
    function isPlayer(value) {
        return value === 1 || value === 2;
    }
    ConnectFourCore.isPlayer = isPlayer;
    function isBoard(value) {
        if (!Array.isArray(value) || value.length !== ConnectFourCore.ROWS * ConnectFourCore.COLUMNS)
            return false;
        for (let column = 0; column < ConnectFourCore.COLUMNS; column++) {
            let foundEmpty = false;
            for (let row = ConnectFourCore.ROWS - 1; row >= 0; row--) {
                const cell = value[row * ConnectFourCore.COLUMNS + column];
                if (cell !== 0 && cell !== 1 && cell !== 2)
                    return false;
                if (cell === 0)
                    foundEmpty = true;
                else if (foundEmpty)
                    return false;
            }
        }
        return true;
    }
    ConnectFourCore.isBoard = isBoard;
    function countDirection(board, row, column, player, rowStep, columnStep) {
        let count = 0;
        let r = row + rowStep;
        let c = column + columnStep;
        while (r >= 0 && r < ConnectFourCore.ROWS && c >= 0 && c < ConnectFourCore.COLUMNS && board[r * ConnectFourCore.COLUMNS + c] === player) {
            count++;
            r += rowStep;
            c += columnStep;
        }
        return count;
    }
    function hasWon(board, row, column, player) {
        if (!isBoard(board) || !isPlayer(player) || !Number.isInteger(row) || !Number.isInteger(column) ||
            row < 0 || row >= ConnectFourCore.ROWS || column < 0 || column >= ConnectFourCore.COLUMNS || board[row * ConnectFourCore.COLUMNS + column] !== player)
            return false;
        return DIRECTIONS.some(([dr, dc]) => 1 + countDirection(board, row, column, player, dr, dc) +
            countDirection(board, row, column, player, -dr, -dc) >= ConnectFourCore.CONNECT);
    }
    ConnectFourCore.hasWon = hasWon;
    function legalColumns(board) {
        if (!isBoard(board))
            return [];
        const columns = [];
        for (let column = 0; column < ConnectFourCore.COLUMNS; column++) {
            if (board[column] === 0)
                columns.push(column);
        }
        return columns;
    }
    ConnectFourCore.legalColumns = legalColumns;
    function drop(board, player, column) {
        if (!isBoard(board) || !isPlayer(player) || !Number.isInteger(column) || column < 0 || column >= ConnectFourCore.COLUMNS)
            return null;
        let row = ConnectFourCore.ROWS - 1;
        while (row >= 0 && board[row * ConnectFourCore.COLUMNS + column] !== 0)
            row--;
        if (row < 0)
            return null;
        const next = board.slice();
        next[row * ConnectFourCore.COLUMNS + column] = player;
        const winner = hasWon(next, row, column, player) ? player : next.every(cell => cell !== 0) ? 3 : 0;
        return { board: next, row, column, winner };
    }
    ConnectFourCore.drop = drop;
    function boardWinner(board) {
        for (let row = 0; row < ConnectFourCore.ROWS; row++) {
            for (let column = 0; column < ConnectFourCore.COLUMNS; column++) {
                const player = board[row * ConnectFourCore.COLUMNS + column];
                if (isPlayer(player) && hasWon(board, row, column, player))
                    return player;
            }
        }
        return board.every(cell => cell !== 0) ? 3 : 0;
    }
    ConnectFourCore.rules = {
        id: 'connect',
        initialState: () => Array(ConnectFourCore.ROWS * ConnectFourCore.COLUMNS).fill(0),
        isValidState: isBoard,
        apply: (board, actor, action) => {
            if (!action || typeof action !== 'object')
                return null;
            if (boardWinner(board) !== 0)
                return null;
            const result = drop(board, actor, action.column);
            return result ? result.board : null;
        },
        view: (board, actor) => {
            if (!isPlayer(actor) || !isBoard(board))
                return null;
            return { board: board.slice(), legalColumns: legalColumns(board), winner: boardWinner(board) };
        }
    };
})(ConnectFourCore || (ConnectFourCore = {}));
/** Strict, immutable Tic-Tac-Toe rules for the classic 3×3 mode. */
var ClassicCore;
(function (ClassicCore) {
    const LINES = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];
    function isBoard(value) {
        return Array.isArray(value) && value.length === 9 &&
            value.every(cell => cell === 0 || cell === 1 || cell === 2);
    }
    ClassicCore.isBoard = isBoard;
    function winner(board) {
        if (!isBoard(board))
            return 0;
        for (const [a, b, c] of LINES) {
            if (board[a] !== 0 && board[a] === board[b] && board[b] === board[c])
                return board[a];
        }
        return board.every(cell => cell !== 0) ? 3 : 0;
    }
    ClassicCore.winner = winner;
    function apply(board, player, action) {
        if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
            !action || typeof action !== 'object' || !Number.isInteger(action.cell) ||
            action.cell < 0 || action.cell >= 9 || board[action.cell] !== 0)
            return null;
        const next = board.slice();
        next[action.cell] = player;
        return next;
    }
    ClassicCore.apply = apply;
    ClassicCore.rules = {
        id: 'classic',
        initialState: () => Array(9).fill(0),
        isValidState: isBoard,
        apply,
        view: (board, _actor) => isBoard(board) ? {
            board: board.slice(),
            legalCells: board.map((cell, index) => cell === 0 ? index : -1).filter(index => index >= 0),
            winner: winner(board)
        } : null
    };
})(ClassicCore || (ClassicCore = {}));
/** Strict, immutable Gomoku rules for the existing 15×15 board. */
var GomokuCore;
(function (GomokuCore) {
    const SIZE = 15;
    const DIRECTIONS = [
        [0, 1], [1, 0], [1, 1], [1, -1]
    ];
    function isBoard(value) {
        return Array.isArray(value) && value.length === SIZE * SIZE &&
            value.every(cell => cell === 0 || cell === 1 || cell === 2);
    }
    GomokuCore.isBoard = isBoard;
    function hasWon(board, cell, player) {
        if (!isBoard(board) || (player !== 1 && player !== 2) || !Number.isInteger(cell) ||
            cell < 0 || cell >= SIZE * SIZE || board[cell] !== player)
            return false;
        const row = Math.floor(cell / SIZE), column = cell % SIZE;
        return DIRECTIONS.some(([dr, dc]) => {
            let count = 1;
            for (const sign of [-1, 1]) {
                let r = row + dr * sign, c = column + dc * sign;
                while (r >= 0 && r < SIZE && c >= 0 && c < SIZE && board[r * SIZE + c] === player) {
                    count++;
                    r += dr * sign;
                    c += dc * sign;
                }
            }
            return count >= 5;
        });
    }
    GomokuCore.hasWon = hasWon;
    function winner(board) {
        if (!isBoard(board))
            return 0;
        for (let cell = 0; cell < board.length; cell++) {
            const player = board[cell];
            if ((player === 1 || player === 2) && hasWon(board, cell, player))
                return player;
        }
        return board.every(cell => cell !== 0) ? 3 : 0;
    }
    GomokuCore.winner = winner;
    function apply(board, player, action) {
        if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
            !action || typeof action !== 'object' || !Number.isInteger(action.cell) ||
            action.cell < 0 || action.cell >= SIZE * SIZE || board[action.cell] !== 0)
            return null;
        const next = board.slice();
        next[action.cell] = player;
        return next;
    }
    GomokuCore.apply = apply;
    GomokuCore.rules = {
        id: 'gomoku',
        initialState: () => Array(SIZE * SIZE).fill(0),
        isValidState: isBoard,
        apply,
        view: board => isBoard(board) ? {
            board: board.slice(),
            legalCells: board.map((cell, index) => cell === 0 ? index : -1).filter(index => index >= 0),
            winner: winner(board)
        } : null
    };
})(GomokuCore || (GomokuCore = {}));
/** Strict, immutable Reversi rules for the existing 8×8 board. */
var ReversiCore;
(function (ReversiCore) {
    const DIRECTIONS = [
        [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]
    ];
    const other = (player) => player === 1 ? 2 : 1;
    function isBoard(value) {
        return Array.isArray(value) && value.length === 64 &&
            value.every(cell => cell === 0 || cell === 1 || cell === 2);
    }
    ReversiCore.isBoard = isBoard;
    function flips(board, cell, player) {
        if (!isBoard(board) || (player !== 1 && player !== 2) || !Number.isInteger(cell) ||
            cell < 0 || cell >= 64 || board[cell] !== 0)
            return [];
        const row = Math.floor(cell / 8), column = cell % 8, result = [];
        for (const [dr, dc] of DIRECTIONS) {
            const line = [];
            let r = row + dr, c = column + dc;
            while (r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === other(player)) {
                line.push(r * 8 + c);
                r += dr;
                c += dc;
            }
            if (line.length && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r * 8 + c] === player)
                result.push(...line);
        }
        return result;
    }
    ReversiCore.flips = flips;
    function legalCells(board, player) {
        if (!isBoard(board) || (player !== 1 && player !== 2))
            return [];
        return board.flatMap((cell, index) => cell === 0 && flips(board, index, player).length ? [index] : []);
    }
    ReversiCore.legalCells = legalCells;
    function winner(board) {
        if (!isBoard(board))
            return 0;
        if (legalCells(board, 1).length || legalCells(board, 2).length)
            return 0;
        const one = board.filter(cell => cell === 1).length;
        const two = board.filter(cell => cell === 2).length;
        return one === two ? 3 : one > two ? 1 : 2;
    }
    ReversiCore.winner = winner;
    function apply(board, player, action) {
        if (!isBoard(board) || (player !== 1 && player !== 2) || winner(board) !== 0 ||
            !action || typeof action !== 'object' || !Number.isInteger(action.cell))
            return null;
        const captured = flips(board, action.cell, player);
        if (!captured.length)
            return null;
        const next = board.slice();
        next[action.cell] = player;
        for (const cell of captured)
            next[cell] = player;
        return next;
    }
    ReversiCore.apply = apply;
    ReversiCore.rules = {
        id: 'reversi',
        initialState: () => {
            const board = Array(64).fill(0);
            board[27] = board[36] = 2;
            board[28] = board[35] = 1;
            return board;
        },
        isValidState: isBoard,
        apply,
        view: (board, actor) => isBoard(board) && (actor === 1 || actor === 2) ? {
            board: board.slice(),
            legalCells: legalCells(board, actor),
            winner: winner(board)
        } : null
    };
})(ReversiCore || (ReversiCore = {}));
/** Strict, immutable Ultimate Tic-Tac-Toe rules using nine classic boards. */
var UltimateCore;
(function (UltimateCore) {
    const LINES = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]
    ];
    function outcome(claims) {
        if (!Array.isArray(claims) || claims.length !== 9)
            return 0;
        for (const [a, b, c] of LINES) {
            const player = claims[a];
            if ((player === 1 || player === 2) && claims[b] === player && claims[c] === player)
                return player;
        }
        return claims.every(claim => claim !== 0) ? 3 : 0;
    }
    UltimateCore.outcome = outcome;
    function isValidState(value) {
        if (!value || typeof value !== 'object')
            return false;
        const state = value;
        if (!Array.isArray(state.boards) || state.boards.length !== 9 ||
            !Array.isArray(state.claims) || state.claims.length !== 9 ||
            !Number.isInteger(state.target) || state.target < -1 || state.target > 8 ||
            !state.boards.every((board, index) => ClassicCore.isBoard(board) &&
                state.claims[index] === ClassicCore.winner(board)) ||
            !state.claims.every(claim => claim === 0 || claim === 1 || claim === 2 || claim === 3))
            return false;
        return state.target === -1 || state.claims[state.target] === 0;
    }
    UltimateCore.isValidState = isValidState;
    function apply(state, player, action) {
        if (!isValidState(state) || (player !== 1 && player !== 2) || outcome(state.claims) !== 0 ||
            !action || typeof action !== 'object' || !Number.isInteger(action.board) ||
            action.board < 0 || action.board > 8 || !Number.isInteger(action.cell) ||
            action.cell < 0 || action.cell > 8 || state.claims[action.board] !== 0 ||
            state.target !== -1 && state.target !== action.board)
            return null;
        const board = ClassicCore.apply(state.boards[action.board], player, { cell: action.cell });
        if (!board)
            return null;
        const boards = state.boards.map((old, index) => index === action.board ? board : old.slice());
        const claims = state.claims.slice();
        claims[action.board] = ClassicCore.winner(board);
        return { boards, claims, target: claims[action.cell] === 0 ? action.cell : -1 };
    }
    UltimateCore.apply = apply;
    function legalActions(state, player) {
        if (!isValidState(state) || (player !== 1 && player !== 2) || outcome(state.claims) !== 0)
            return [];
        const boards = state.target === -1 ? state.claims.map((claim, index) => claim === 0 ? index : -1).filter(index => index >= 0) : [state.target];
        return boards.flatMap(board => state.boards[board].flatMap((cell, index) => cell === 0 ? [{ board, cell: index }] : []));
    }
    UltimateCore.legalActions = legalActions;
    UltimateCore.rules = {
        id: 'ultimate',
        initialState: () => ({ boards: Array.from({ length: 9 }, () => ClassicCore.rules.initialState()), claims: Array(9).fill(0), target: -1 }),
        isValidState,
        apply,
        view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
            boards: state.boards.map(board => board.slice()),
            claims: state.claims.slice(),
            target: state.target,
            legalActions: legalActions(state, actor),
            winner: outcome(state.claims)
        } : null
    };
})(UltimateCore || (UltimateCore = {}));
/** Immutable rules for a 4 by 4 Dots & Boxes board. */
var DotsCore;
(function (DotsCore) {
    const other = (player) => player === 1 ? 2 : 1;
    function isValidState(value) {
        if (!value || typeof value !== 'object')
            return false;
        const state = value;
        if (!Array.isArray(state.horizontal) || state.horizontal.length !== 20 ||
            !state.horizontal.every(edge => edge === 0 || edge === 1 || edge === 2) ||
            !Array.isArray(state.vertical) || state.vertical.length !== 20 ||
            !state.vertical.every(edge => edge === 0 || edge === 1 || edge === 2) ||
            !Array.isArray(state.boxes) || state.boxes.length !== 16 ||
            !state.boxes.every(owner => owner === 0 || owner === 1 || owner === 2) ||
            !Array.isArray(state.score) || state.score.length !== 2 ||
            !Number.isInteger(state.turn) || (state.turn !== 1 && state.turn !== 2) ||
            !Number.isInteger(state.winner) || ![0, 1, 2, 3].includes(state.winner))
            return false;
        let one = 0, two = 0;
        for (let row = 0; row < 4; row++)
            for (let column = 0; column < 4; column++) {
                const box = row * 4 + column;
                const complete = state.horizontal[row * 4 + column] !== 0 &&
                    state.horizontal[(row + 1) * 4 + column] !== 0 &&
                    state.vertical[row * 5 + column] !== 0 && state.vertical[row * 5 + column + 1] !== 0;
                if (complete !== (state.boxes[box] !== 0))
                    return false;
                if (state.boxes[box] === 1)
                    one++;
                else if (state.boxes[box] === 2)
                    two++;
            }
        if (state.score[0] !== one || state.score[1] !== two)
            return false;
        const full = state.boxes.every(Boolean);
        const outcome = one === two ? 3 : one > two ? 1 : 2;
        return full ? state.winner === outcome : state.winner === 0;
    }
    DotsCore.isValidState = isValidState;
    function legalEdges(state) {
        if (!isValidState(state) || state.winner)
            return [];
        return [
            ...state.horizontal.flatMap((owner, edge) => owner ? [] : [{ axis: 'h', edge }]),
            ...state.vertical.flatMap((owner, edge) => owner ? [] : [{ axis: 'v', edge }])
        ];
    }
    DotsCore.legalEdges = legalEdges;
    function apply(state, actor, action) {
        if (!isValidState(state) || state.winner || (actor !== 1 && actor !== 2) ||
            state.turn !== actor || !action || typeof action !== 'object' ||
            (action.axis !== 'h' && action.axis !== 'v') || !Number.isInteger(action.edge) ||
            action.edge < 0 || action.edge >= 20 ||
            (action.axis === 'h' ? state.horizontal[action.edge] : state.vertical[action.edge]))
            return null;
        const horizontal = state.horizontal.slice();
        const vertical = state.vertical.slice();
        const boxes = state.boxes.slice();
        const score = [state.score[0], state.score[1]];
        (action.axis === 'h' ? horizontal : vertical)[action.edge] = actor;
        let gained = 0;
        for (let row = 0; row < 4; row++)
            for (let column = 0; column < 4; column++) {
                const box = row * 4 + column;
                if (!boxes[box] && horizontal[row * 4 + column] && horizontal[(row + 1) * 4 + column] &&
                    vertical[row * 5 + column] && vertical[row * 5 + column + 1]) {
                    boxes[box] = actor;
                    score[actor - 1]++;
                    gained++;
                }
            }
        const full = boxes.every(Boolean);
        const winner = full ? score[0] === score[1] ? 3 : score[0] > score[1] ? 1 : 2 : 0;
        return { horizontal, vertical, boxes, score, turn: gained ? actor : other(actor), winner };
    }
    DotsCore.apply = apply;
    DotsCore.rules = {
        id: 'dots',
        initialState: () => ({ horizontal: Array(20).fill(0), vertical: Array(20).fill(0), boxes: Array(16).fill(0), score: [0, 0], turn: 1, winner: 0 }),
        isValidState,
        apply,
        view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
            horizontal: state.horizontal.slice(), vertical: state.vertical.slice(), boxes: state.boxes.slice(),
            score: [state.score[0], state.score[1]], turn: state.turn, winner: state.winner
        } : null
    };
})(DotsCore || (DotsCore = {}));
/** Strict English draughts rules, matching the legacy 8×8 compact state. */
var CheckersCore;
(function (CheckersCore) {
    const other = (player) => player === 1 ? 2 : 1;
    const key = (board, turn) => board.join(',') + '|' + turn;
    function isBoard(value) {
        return Array.isArray(value) && value.length === 64 && value.every((piece, cell) => (piece === 0 || piece === 1 || piece === 2 || piece === -1 || piece === -2) &&
            (piece === 0 || (Math.floor(cell / 8) + cell % 8) % 2 === 1));
    }
    CheckersCore.isBoard = isBoard;
    function legalMoves(board, player, from = -1) {
        if (!isBoard(board) || (player !== 1 && player !== 2) ||
            !Number.isInteger(from) || from < -1 || from >= 64)
            return [];
        const captures = [], regular = [];
        for (let cell = 0; cell < 64; cell++) {
            if ((from !== -1 && from !== cell) || Math.abs(board[cell]) !== player)
                continue;
            const row = Math.floor(cell / 8), column = cell % 8;
            for (const dr of [-1, 1])
                for (const dc of [-1, 1]) {
                    const middleRow = row + dr, middleColumn = column + dc;
                    if (middleRow < 0 || middleRow > 7 || middleColumn < 0 || middleColumn > 7)
                        continue;
                    const middle = middleRow * 8 + middleColumn;
                    const endRow = row + 2 * dr, endColumn = column + 2 * dc;
                    const forward = board[cell] < 0 || (player === 1 ? dr === -1 : dr === 1);
                    if (!forward)
                        continue;
                    if (endRow >= 0 && endRow < 8 && endColumn >= 0 && endColumn < 8) {
                        const landing = endRow * 8 + endColumn;
                        if (Math.abs(board[middle]) === other(player) && !board[landing])
                            captures.push({ from: cell, to: landing });
                    }
                    if (!board[middle])
                        regular.push({ from: cell, to: middle });
                }
        }
        return captures.length ? captures : from !== -1 ? [] : regular;
    }
    CheckersCore.legalMoves = legalMoves;
    function currentResult(board, turn, chain, quiet, positions) {
        if (!legalMoves(board, turn, chain).length)
            return other(turn);
        if (chain !== -1)
            return 0;
        if (quiet >= 80 || (positions[key(board, turn)] || 0) >= 3)
            return 3;
        return 0;
    }
    function isValidState(value) {
        if (!value || typeof value !== 'object')
            return false;
        const state = value;
        if (!isBoard(state.board) || (state.turn !== 1 && state.turn !== 2) ||
            !Number.isInteger(state.chain) || state.chain < -1 || state.chain >= 64 ||
            (state.chain !== -1 && Math.abs(state.board[state.chain]) !== state.turn) ||
            !Number.isInteger(state.quiet) || state.quiet < 0 || state.quiet > 80 ||
            !state.positions || typeof state.positions !== 'object' || Array.isArray(state.positions) ||
            Object.keys(state.positions).length > 1000 ||
            Object.entries(state.positions).some(([position, count]) => position.length > 140 ||
                !Number.isInteger(count) || count < 1 || count > 3) ||
            !Number.isInteger(state.winner) || ![0, 1, 2, 3].includes(state.winner))
            return false;
        if (state.chain === -1 && !state.positions[key(state.board, state.turn)])
            return false;
        return state.winner === currentResult(state.board, state.turn, state.chain, state.quiet, state.positions);
    }
    CheckersCore.isValidState = isValidState;
    function apply(state, player, action) {
        if (!isValidState(state) || state.winner || player !== state.turn ||
            !action || typeof action !== 'object' || !Number.isInteger(action.from) ||
            !Number.isInteger(action.to) || action.from < 0 || action.from >= 64 || action.to < 0 || action.to >= 64)
            return null;
        const move = legalMoves(state.board, player, state.chain).find(candidate => candidate.from === action.from && candidate.to === action.to);
        if (!move)
            return null;
        const board = state.board.slice();
        const piece = board[move.from];
        board[move.from] = 0;
        board[move.to] = piece;
        const captured = Math.abs(Math.floor(move.to / 8) - Math.floor(move.from / 8)) === 2;
        if (captured)
            board[(move.from + move.to) / 2] = 0;
        const promoted = piece > 0 && (player === 1 ? move.to < 8 : move.to >= 56);
        if (promoted)
            board[move.to] = -player;
        const continuation = captured && !promoted && legalMoves(board, player, move.to).length > 0;
        const chain = continuation ? move.to : -1;
        const turn = continuation ? player : other(player);
        const quiet = captured || piece > 0 ? 0 : state.quiet + 1;
        const positions = { ...state.positions };
        if (!continuation) {
            const position = key(board, turn);
            positions[position] = Math.min(3, (positions[position] || 0) + 1);
        }
        const winner = continuation ? 0 : currentResult(board, turn, chain, quiet, positions);
        return { board, turn, chain, quiet, positions, winner };
    }
    CheckersCore.apply = apply;
    CheckersCore.rules = {
        id: 'checkers',
        initialState: () => {
            const board = Array(64).fill(0);
            for (let cell = 0; cell < 64; cell++) {
                const row = Math.floor(cell / 8);
                if ((row + cell % 8) % 2 === 1)
                    board[cell] = row < 3 ? 2 : row >= 5 ? 1 : 0;
            }
            return { board, turn: 1, chain: -1, quiet: 0, positions: { [key(board, 1)]: 1 }, winner: 0 };
        },
        isValidState,
        apply,
        view: (state, actor) => isValidState(state) && (actor === 1 || actor === 2) ? {
            board: state.board.slice(), turn: state.turn, chain: state.chain, quiet: state.quiet,
            positions: { ...state.positions }, winner: state.winner
        } : null
    };
})(CheckersCore || (CheckersCore = {}));

if (typeof globalThis !== "undefined") { globalThis.ConnectFourCore = ConnectFourCore; globalThis.ClassicCore = ClassicCore; globalThis.GomokuCore = GomokuCore; globalThis.ReversiCore = ReversiCore; globalThis.UltimateCore = UltimateCore; globalThis.DotsCore = DotsCore; globalThis.CheckersCore = CheckersCore; }
if (typeof module !== "undefined") module.exports = ConnectFourCore;
