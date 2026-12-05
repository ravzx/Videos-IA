// Narração dividida em legendas. *palavra* = destaque dourado. ' | ' = quebra de legenda.
const SCENES = [
  { id: 's1', start: 0, end: 10, lines: [
    ['c_como', 'Como roubar a *Mona Lisa*?'],
    ['c_simples', '*Simples.*'],
    ['c_entra', 'Você *entra no museu*, | tira o quadro da parede,'],
    ['c_braco', 'coloca *debaixo do braço* | e *sai andando*.'],
  ]},
  { id: 's2', start: 10, end: 20, lines: [
    ['c_piada', 'Parece piada.'],
    ['c_1911', 'Mas foi *exatamente assim* | que a Mona Lisa foi roubada em *1911*.'],
    ['c_sem', 'Sem arma, sem alarme | e *sem ninguém perceber*.'],
  ]},
  { id: 's3', start: 20, end: 34, lines: [
    ['c_nome', 'O ladrão se chamava *Vincenzo Peruggia*.'],
    ['c_louvre', 'Ele era um italiano que já tinha trabalhado no *Louvre*, | o museu onde o quadro ficava em *Paris*.'],
    ['c_vidro', 'Ele tinha até ajudado a montar a *caixa de vidro* | que protegia a Mona Lisa.'],
  ]},
  { id: 's4', start: 34, end: 54, lines: [
    ['c_segunda', 'Numa *segunda-feira*, | com o museu *fechado pro público*,'],
    ['c_porta', 'ele entrou pela *porta dos funcionários*'],
    ['c_jaleco', 'vestindo o mesmo *jaleco branco* | que todo funcionário usava.'],
    ['c_estranhou', '*Ninguém estranhou.*'],
    ['c_moldura', 'Ele tirou o quadro da *moldura*, | escondeu *debaixo da roupa* | e saiu pela mesma porta.'],
  ]},
  { id: 's5', start: 54, end: 66, lines: [
    ['c_absurdo', 'E o mais absurdo:'],
    ['c_vazia', 'quando viram a *parede vazia*, | *ninguém achou que era roubo*.'],
    ['c_seguinte', 'Só no *dia seguinte* o museu percebeu | que a Mona Lisa *tinha sumido*.'],
  ]},
  { id: 's6', start: 66, end: 82, lines: [
    ['c_dois', 'Por *dois anos*, o quadro ficou escondido | no *apartamento do Peruggia*, em Paris.'],
    ['c_1913', 'Em *1913*, ele levou a Mona Lisa pra *Itália*'],
    ['c_florenca', 'e tentou vender pra um *comerciante de arte* | em *Florença*.'],
    ['c_policia', 'O comerciante confirmou que era o *quadro verdadeiro* | e *chamou a polícia*.'],
  ]},
  { id: 's7', start: 82, end: 94, lines: [
    ['c_ironia', 'E aqui tá a *ironia*:'],
    ['c_nem', 'antes do roubo, a Mona Lisa | *nem era o quadro mais famoso* do museu.'],
    ['c_sumico', 'Foi o *sumiço*, com os jornais falando dela | por *dois anos*,'],
    ['c_famoso', 'que transformou ela | no *quadro mais famoso do mundo*.'],
  ]},
  { id: 's8', start: 94, end: 100, lines: [
    ['c_ouseja', 'Ou seja: o ladrão quase deu | *fama de graça* pra Mona Lisa.'],
    ['c_comenta', '*Comenta* o que você quer | que eu explique no *próximo*.'],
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
