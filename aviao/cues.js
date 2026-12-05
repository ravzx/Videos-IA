// Narração dividida em legendas. *palavra* = destaque verde-água. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 6, lines: [
    ['c_risco', 'O que é aquele *risco branco* | que o avião deixa no céu?'],
  ]},
  { id: 's2', start: 6, end: 24, lines: [
    ['c_fumaca', 'Não é *fumaça*.'],
    ['c_motor', 'Quando o motor do avião queima combustível, | sai muito *vapor de água quente*.'],
    ['c_frio', 'Lá em cima, a uns *10 quilômetros* de altura, | o ar fica a *mais de 40 graus abaixo de zero*.'],
    ['c_congela', 'Nesse frio, o vapor *congela em segundos* | e vira *cristal de gelo*.'],
    ['c_nuvem', 'Ou seja: aquele risco é | uma *nuvem feita pelo avião*.'],
  ]},
  { id: 's3', start: 24, end: 36, lines: [
    ['c_carla', 'Essa é a *comandante Carla*.'],
    ['c_voo', 'Hoje ela está pilotando um voo lotado | de *São Paulo* pra *Salvador*.'],
    ['c_tudo', 'Tudo tranquilo, até que aparece | um *aviso* na tela da cabine.'],
  ]},
  { id: 's4', start: 36, end: 56, lines: [
    ['c_umido', 'O aviso diz que, na altura em que o avião está, | o ar está *muito úmido*.'],
    ['c_sumir', 'Isso quer dizer que o risco que o avião vai deixar | *não vai sumir*.'],
    ['c_horas', 'Ele vai ficar *horas* no céu | e se espalhar até virar uma *nuvem de verdade*.'],
  ]},
  { id: 's5', start: 56, end: 76, lines: [
    ['c_problema', 'E essa nuvem tem um *problema*:'],
    ['c_cobertor', 'ela funciona como um *cobertor* | em volta do planeta.'],
    ['c_calor', 'Ela *segura o calor* | que devia sair da Terra.'],
    ['c_onu', 'Segundo a *ONU*, | a Organização das Nações Unidas,'],
    ['c_terco', 'esses riscos respondem por *cerca de um terço* | de todo o *aquecimento causado pelos aviões*.'],
  ]},
  { id: 's6', start: 76, end: 94, lines: [
    ['c_saida', 'Só que tem uma *saída*.'],
    ['c_mudar', 'Se a Carla *mudar a altitude* do avião, | ele sai da faixa de ar úmido e o risco *some rápido*.'],
    ['c_comb', 'Mas, pra isso, o avião gasta | *mais combustível*.'],
    ['c_gasto', 'E mais combustível é *mais gasto* pra empresa | e *mais poluição* saindo do motor.'],
  ]},
  { id: 's7', start: 94, end: 106, lines: [
    ['c_minutos', 'A Carla tem *poucos minutos* pra decidir.'],
    ['c_op1', '*Opção 1*: ela desvia, gasta mais combustível | e *não deixa a nuvem*.'],
    ['c_op2', '*Opção 2*: ela segue na rota, economiza combustível | e *deixa o risco* no céu.'],
  ]},
  { id: 's8', start: 106, end: 120, lines: [
    ['c_agora', 'Agora é com vocês: | comenta *1* ou *2*.'],
    ['c_parte2', 'A opção mais comentada | vai acontecer na *parte 2*.'],
    ['c_verdade', 'E lá eu mostro o que acontece *de verdade* | quando os aviões tentam desviar.'],
    ['c_comenta', 'Me *segue aqui* | se quiser ver *mais histórias como essa*.'],
  ]},
];
function buildCues() {
  const cues = [];
  for (const s of SCENES) {
    const pad0 = 0.15, pad1 = 0.25, span = s.end - s.start - pad0 - pad1;
    const clean = x => x.replace(/\*/g, '').replace(/ \| /g, ' ');
    const w = s.lines.map(([, x]) => clean(x).length + 8), tot = w.reduce((a, b) => a + b, 0);
    let t = s.start + pad0;
    s.lines.forEach(([id, x], i) => { const d = span * w[i] / tot; cues.push({ id, scene: s.id, text: x, start: +t.toFixed(2), end: +(t + d).toFixed(2) }); t += d; });
  }
  return cues;
}
const CUES = buildCues();
const CUE = Object.fromEntries(CUES.map(c => [c.id, c]));
if (typeof module !== 'undefined') module.exports = { SCENES, CUES, CUE };
