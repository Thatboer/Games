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

if (typeof globalThis !== "undefined") globalThis.ConnectFourCore = ConnectFourCore;
if (typeof module !== "undefined") module.exports = ConnectFourCore;
