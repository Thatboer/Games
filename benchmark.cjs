const { performance } = require('node:perf_hooks');
const fs = require('node:fs');
const path = require('node:path');
const { Chess } = require('chess.js');
const load = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const arcade = new Function('Chess', load('arcade-engine.js') + '\nreturn Arcade;')(Chess);
const bots = new Function('Arcade', load('arcade-bots.js') + '\nreturn Bots;')(arcade);

console.log('Node', process.version, process.platform, process.arch);
console.log('One hard CPU move from the opening position (milliseconds)');
for (const game of ['classic', 'ultimate', 'connect', 'chess', 'checkers', 'reversi', 'golf']) {
 const measure = () => {
  const state = arcade.fresh(game);
  const start = performance.now();
  const move = bots.turn(state, 'hard');
  const elapsed = performance.now() - start;
  if (!move || !arcade.apply(state, state.turn, move)) throw Error(game + ' returned an illegal move');
  return elapsed;
 };
 for (let i = 0; i < 5; i++) measure();
 const samples = Array.from({length: 31}, measure).sort((a, b) => a - b);
 console.log(game.padEnd(10), 'p50', samples[15].toFixed(2), 'p95', samples[29].toFixed(2));
}

console.log('Hard Snake decisions on seeded board positions (milliseconds)');
const snakePositions = Array.from({length:24}, (_, index) => {
 const x=4+index%12,y=3+index%9;
 const opponent=Array.from({length:12}, (_, segment) => [segment+3,14]);
 return {
  snakes:[opponent,[[x,y],[x-1,y],[x-2,y]]],
  dir:[[1,0],[1,0]],
  food:[(index*5+3)%20,(index*7+4)%16]
 };
});
const measureSnake = () => {
 const start=performance.now();
 for(let i=0;i<5;i++)for(const board of snakePositions)bots.snake(board,'hard');
 return (performance.now()-start)/(5*snakePositions.length);
};
for(let i=0;i<5;i++)measureSnake();
const snakeSamples=Array.from({length:31},measureSnake).sort((a,b)=>a-b);
console.log('snake     ', 'p50', snakeSamples[15].toFixed(4), 'p95', snakeSamples[29].toFixed(4));
