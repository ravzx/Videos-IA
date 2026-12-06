// node tools/s2v.js t1 t2 ... -> tempos do vídeo correspondentes a tempos do roteiro
const { VO } = require('../vo.js');
console.log(process.argv.slice(2).map(s => { const T = VO.table; let i = 0; while (i < T.length - 1 && T[i + 1] < +s) i++; return ((i + (s - T[i]) / Math.max(1e-6, T[i + 1] - T[i])) / VO.fps).toFixed(2); }).join(' '));
