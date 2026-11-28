/* Vertigem Clínica — avaliação da tontura aguda à beira do leito.
   Organiza o exame e mostra o que os achados sustentam segundo a GRACE-3 (2023) e a revisão de VPPB de You, Instrum e Parnes (2019).
   Não diagnostica e não indica conduta. Funciona offline; nada sai do aparelho. */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    ler(k, p) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : p; } catch (e) { return p; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* indisponível */ } }
  };
  const KEY = 'vertigem.avaliacao.v1';

  /* ================= fontes ================= */
  const G3 = 'GRACE-3 (Edlow et al., Acad Emerg Med 2023)';
  const REV = 'You, Instrum e Parnes, Laryngoscope Investig Otolaryngol 2019';
  const FONTES = [
    { t: 'Edlow JA et al. Guidelines for reasonable and appropriate care in the emergency department 3 (GRACE-3): acute dizziness and vertigo in the emergency department. Acad Emerg Med. 2023;30(5):442-486.', u: 'https://pubmed.ncbi.nlm.nih.gov/37166022/' },
    { t: 'You P, Instrum R, Parnes L. Benign paroxysmal positional vertigo. Laryngoscope Investig Otolaryngol. 2019;4(1):116-123.', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6383320/' },
    { t: 'Vanni S et al. STANDING, a four-step bedside algorithm for differential diagnosis of acute vertigo in the emergency department. Front Neurol. 2017;8:590.', u: 'https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2017.00590/full' }
  ];

  /* ================= estado ================= */
  const vazio = () => ({
    criadoEm: new Date().toISOString(), iniciais: '', idade: '', sindrome: '',
    alertas: {}, avs: { nistagmo: '', tipo: '', direcao: '', hit: '', skew: '', audicao: '', marcha: '' },
    sevs: { ait: '', exameNeuro: '' }, pos: { dhD: '', dhE: '', roll: '', rollLado: '' }, manobras: []
  });
  let A = Object.assign(vazio(), store.ler(KEY, {}));
  let aba = 'historia', ui = { video: null, man: null };
  const salvar = () => store.gravar(KEY, A);
  const pegar = (o, c) => c.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const por = (o, c, v) => { const ks = c.split('.'); const u = ks.pop(); const alvo = ks.reduce((x, k) => (x[k] = x[k] || {}), o); alvo[u] = v; };

  /* ================= conteúdo clínico ================= */
  const SINDROMES = [
    ['avs', 'Síndrome vestibular aguda (SVA)', 'Tontura ou vertigem de início agudo, contínua e persistente, com mais de 24 horas de duração.', G3 + ', definição a'],
    ['sevs', 'Episódica espontânea (SVE-e)', 'Um ou mais episódios distintos de tontura ou vertigem espontânea, sem gatilho.', G3 + ', definição b'],
    ['tevs', 'Episódica desencadeada (SVE-d)', 'Um ou mais episódios distintos e muito breves de tontura ou vertigem desencadeados pela posição.', G3 + ', definição c']
  ];
  const ALERTAS = [
    ['diplopia', 'Diplopia'], ['disartria', 'Disartria'], ['disfagia', 'Disfagia'], ['deficit', 'Déficit motor ou sensitivo'],
    ['ataxiaMembros', 'Ataxia de membros'], ['campo', 'Alteração de campo visual'], ['cefaleia', 'Cefaleia súbita e intensa'],
    ['cervical', 'Dor cervical'], ['horner', 'Síndrome de Horner']
  ];
  const MARCHA = [
    ['0', 'Grau 0', 'Normal', '0% (0/5) com AVC'],
    ['1', 'Grau 1', 'Desequilíbrio leve a moderado, caminha sem apoio', '7% (3/42) com AVC'],
    ['2', 'Grau 2', 'Desequilíbrio grave em pé ou não caminha sem apoio', '28% (11/39) com AVC'],
    ['3', 'Grau 3', 'Cai na posição ereta ou não fica de pé sem apoio', '100% (28/28) com AVC']
  ];
  const LADO = { d: 'direita', e: 'esquerda' };
  const OPOSTO = { d: 'e', e: 'd' };

  /* ================= raciocínio ================= */
  function achadosAVS() {
    const a = A.avs, out = [];
    if (a.nistagmo === 'nao') {
      out.push({ p: 'neutro', t: 'Sem nistagmo espontâneo: o HINTS foi validado apenas na SVA com nistagmo.', f: G3 + ', Tabela 4 e Recomendação 4' });
    }
    if (a.nistagmo === 'sim') {
      if (a.tipo === 'vertical' || a.tipo === 'torsional') out.push({ p: 'central', t: `Nistagmo ${a.tipo === 'vertical' ? 'vertical' : 'puramente torsional'}: padrão central. Se presente, a lesão é central, qualquer que seja o resultado dos demais componentes.`, f: G3 + ', seção "Tipo de nistagmo" e Tabela 2' });
      if (a.tipo === 'muda') out.push({ p: 'central', t: 'Nistagmo horizontal que muda de direção com o olhar (bate para a direita ao olhar à direita e para a esquerda ao olhar à esquerda): padrão central.', f: G3 + ', Tabela 2' });
      if (a.tipo === 'unidirecional') out.push({ p: 'periferico', t: `Nistagmo horizontal unidirecional${a.direcao ? ', fase rápida para a ' + LADO[a.direcao] : ''}: compatível com neurite vestibular, mas também ocorre no AVC.`, f: G3 + ', Tabela 2 (nota b)' });
      if (a.hit === 'normal') out.push({ p: 'central', t: 'Impulso cefálico normal dos dois lados (sem sacada corretiva) na SVA com nistagmo: achado central.', f: G3 + ', Tabela 4' });
      if (a.hit === 'd' || a.hit === 'e') {
        const coerente = a.tipo === 'unidirecional' && a.direcao && a.direcao === OPOSTO[a.hit];
        out.push({ p: coerente ? 'periferico' : 'neutro', t: `Impulso cefálico alterado ao girar para a ${LADO[a.hit]}${a.tipo === 'unidirecional' && a.direcao ? (coerente ? ', com a sacada corretiva no mesmo sentido da fase rápida do nistagmo' : ', mas a fase rápida do nistagmo não bate para o lado oposto, como seria esperado na neurite') : ''}. Pode ser falsamente tranquilizador em infartos de AICA ou labirínticos.`, f: G3 + ', Tabela 4 (nota a)' });
      }
      if (a.skew === 'presente') out.push({ p: 'central', t: 'Desvio vertical (skew) no teste de cobertura alternada: sugere fortemente causa central.', f: G3 + ', seção "Test of skew" e Tabela 4' });
      if (a.skew === 'ausente') out.push({ p: 'periferico', t: 'Sem desvio vertical no teste de cobertura alternada.', f: G3 + ', Tabela 4' });
      if (a.audicao === 'perda') out.push({ p: 'central', t: 'Perda auditiva unilateral nova (fricção dos dedos): no HINTS plus, ajuda a identificar infartos de AICA ou labirínticos, mesmo com HINTS de padrão periférico.', f: G3 + ', Recomendação 3 e Tabela 4' });
      if (a.audicao === 'normal') out.push({ p: 'periferico', t: 'Audição preservada na fricção dos dedos.', f: G3 + ', Tabela 4' });
    }
    if (a.marcha !== '') {
      const g = MARCHA[+a.marcha];
      out.push({ p: +a.marcha >= 2 ? 'central' : 'neutro', t: `Marcha ${g[1].toLowerCase()}: ${g[2].toLowerCase()}. Valor preditivo positivo para AVC no estudo de origem: ${g[3]}.`, f: G3 + ', Tabela 3 (adaptada de Carmona et al.)' });
    }
    return out;
  }
  function vereditoAVS() {
    const a = A.avs;
    if (!a.nistagmo) return { c: 'incompleto', t: 'Registre se há nistagmo espontâneo.', s: '' };
    const algumCentral = achadosAVS().some(x => x.p === 'central');
    if (a.nistagmo === 'nao') {
      if (a.marcha === '') return { c: 'incompleto', t: 'Avalie a gravidade do desequilíbrio da marcha.', s: 'Na SVA sem nistagmo, a GRACE-3 sugere graduar a marcha para ajudar a distinguir causa central de periférica (Recomendação 4).' };
      return +a.marcha >= 2 ? { c: 'central', t: 'Marcha grau ' + a.marcha + ': sustenta investigação de causa central.', s: 'Grau 3 teve 67% de sensibilidade e 100% de especificidade para AVC no estudo de Carmona et al. citado pela GRACE-3.' }
        : { c: 'incompleto', t: 'Marcha grau ' + a.marcha + ' sem nistagmo: os achados não distinguem com segurança.', s: 'Correlacione com os sinais neurológicos associados e os fatores de risco vascular.' };
    }
    const faltam = ['tipo', 'hit', 'skew'].filter(k => !a[k]);
    if (algumCentral) return { c: 'central', t: 'Há achado de padrão central.', s: 'Para SVA com HINTS central ou duvidoso, a GRACE-3 recomenda RM com protocolo de AVC (difusão e angio-RM) (Recomendação 7). Tomografia sem contraste ou angiotomografia não devem ser usadas de rotina para essa distinção (Recomendação 5).' };
    if (faltam.length) return { c: 'incompleto', t: 'HINTS incompleto.', s: 'Falta registrar: ' + faltam.map(k => ({ tipo: 'tipo de nistagmo', hit: 'impulso cefálico', skew: 'teste de skew' }[k])).join(', ') + '.' };
    const benignos = a.tipo === 'unidirecional' && (a.hit === 'd' || a.hit === 'e') && a.direcao === OPOSTO[a.hit] && a.skew === 'ausente' && a.audicao === 'normal';
    if (benignos) return { c: 'periferico', t: 'Os quatro achados benignos estão presentes.', s: 'Nistagmo de direção fixa, sacada corretiva unilateral no sentido da fase rápida, sem skew e sem perda auditiva nova. A GRACE-3 exige os quatro para diagnosticar neurite vestibular com confiança (Tabela 4, nota a), com examinador treinado (Recomendação 2).' };
    if (!a.audicao) return { c: 'incompleto', t: 'HINTS sem achado central, mas falta a audição (HINTS plus).', s: 'A GRACE-3 sugere testar a audição por fricção dos dedos mesmo quando o HINTS de três componentes parece periférico (Recomendação 3).' };
    return { c: 'incompleto', t: 'Padrão não totalmente benigno.', s: 'Algum componente não corresponde ao padrão periférico completo (por exemplo, sacada corretiva no sentido oposto ao da fase rápida). Trate como duvidoso: a GRACE-3 recomenda RM com protocolo de AVC para HINTS central ou duvidoso (Recomendação 7).' };
  }
  function analisePosicional() {
    const p = A.pos, out = [];
    const tipico = l => p['dh' + l.toUpperCase()] === 'tipico';
    ['d', 'e'].forEach(l => {
      const v = p['dh' + l.toUpperCase()]; if (!v) return;
      const lado = LADO[l];
      if (v === 'tipico') out.push({ p: 'periferico', t: `Dix-Hallpike à ${lado}: nistagmo vertical para cima e torsional, com latência, breve (menos de 30 s), que se inverte ao sentar e diminui com a repetição. Compatível com VPPB do canal posterior ${l === 'd' ? 'direito' : 'esquerdo'} (orelha mais baixa no teste).`, f: G3 + ', Figura 7 e Tabela 2; ' + REV });
      if (v === 'horizontal') out.push({ p: 'neutro', t: `Dix-Hallpike à ${lado} com nistagmo horizontal: considere VPPB do canal lateral e faça o teste de rolamento em supino.`, f: G3 + ', Box 4 ("nistagmo errado"); ' + REV });
      if (v === 'atipico') out.push({ p: 'central', t: `Dix-Hallpike à ${lado} com nistagmo atípico (para baixo persistente, sem latência ou que não diminui): exige investigação de causa central. A GRACE-3 apoia RM nos casos de nistagmo atípico.`, f: G3 + ', Tabela 2 e discussão da Questão 3' });
      if (v === 'negativo') out.push({ p: 'neutro', t: `Dix-Hallpike à ${lado} negativo.`, f: '' });
    });
    if (p.roll === 'geo' && p.rollLado) out.push({ p: 'periferico', t: `Teste de rolamento: nistagmo horizontal geotrópico, mais intenso à ${LADO[p.rollLado]}. Pela tabela da revisão de 2019, corresponde a canalitíase do canal lateral ${p.rollLado === 'd' ? 'direito' : 'esquerdo'}.`, f: REV + ', Tabela 1' });
    if (p.roll === 'apo' && p.rollLado) out.push({ p: 'neutro', t: `Teste de rolamento: nistagmo horizontal apogeotrópico, mais intenso à ${LADO[p.rollLado]}. Pela tabela da revisão de 2019, corresponde a cupulolitíase do canal lateral ${p.rollLado === 'd' ? 'esquerdo' : 'direito'}. Se não diminui com o tempo, também ocorre na vertigem posicional central: quanto mais persistente, maior a preocupação.`, f: REV + ', Tabela 1; ' + G3 + ', Tabela 2 (nota b)' });
    if (p.roll === 'nenhum') out.push({ p: 'neutro', t: 'Teste de rolamento sem nistagmo.', f: '' });
    const sugestao = [];
    ['d', 'e'].forEach(l => { if (tipico(l)) sugestao.push({ man: 'epley', lado: l }); });
    if (p.roll === 'geo' && p.rollLado) sugestao.push({ man: 'bbq', lado: p.rollLado }, { man: 'gufoniGeo', lado: p.rollLado });
    if (p.roll === 'apo' && p.rollLado) sugestao.push({ man: 'gufoniApo', lado: OPOSTO[p.rollLado] });
    return { achados: out, sugestao };
  }

  /* ================= manobras ================= */
  const lado = (l, m, f) => (l === 'd' ? m : f);
  const MANOBRAS = {
    epley: {
      nome: 'Reposicionamento de partículas (Epley modificado)', canal: 'VPPB do canal posterior', fonte: REV + ', Figura 4 (Parnes, Agrawal e Atlas, CMAJ 2003); ' + G3 + ', Recomendação 15',
      passos: l => [
        { t: `Paciente sentado na maca, olhando para a frente. Gire a cabeça 45° para a ${LADO[l]}.`, s: 0 },
        { t: `Deite o paciente rapidamente, com a cabeça pendente abaixo do nível da maca, mantendo o giro de 45° para a ${LADO[l]} (posição do Dix-Hallpike ${lado(l, 'direito', 'esquerdo')}). Mantenha de 1 a 2 minutos.`, s: 90, faixa: '1 a 2 min' },
        { t: `Gire a cabeça para a ${LADO[OPOSTO[l]]}, mantendo o pescoço em extensão. Aguarde a vertigem e o nistagmo cessarem (a fonte não fixa o tempo desta etapa).`, s: 0 },
        { t: `Em movimento contínuo, role o paciente para o lado ${lado(l, 'esquerdo', 'direito')}. Mantenha de 1 a 2 minutos.`, s: 90, faixa: '1 a 2 min' },
        { t: 'Sente o paciente. Depois, repita o Dix-Hallpike: se ainda positivo, a manobra pode ser repetida.', s: 0 }
      ]
    },
    bbq: {
      nome: 'Rolamento de Lempert ("barbecue")', canal: 'VPPB do canal lateral, forma geotrópica', fonte: REV + '; ' + G3 + ', discussão da Questão 3',
      passos: l => [
        { t: `Paciente em supino, com a cabeça virada para o lado afetado (${LADO[l]}).`, s: 60, faixa: 'cerca de 1 min ou até cessar o nistagmo' },
        { t: 'Gire cabeça e corpo 90° para longe do lado afetado: rosto para cima.', s: 60, faixa: 'cerca de 1 min ou até cessar o nistagmo' },
        { t: `Mais 90°: cabeça virada para a ${LADO[OPOSTO[l]]}.`, s: 60, faixa: 'cerca de 1 min ou até cessar o nistagmo' },
        { t: 'Mais 90°: rosto para baixo (decúbito ventral, apoiado nos cotovelos).', s: 60, faixa: 'cerca de 1 min ou até cessar o nistagmo' },
        { t: `Mais 90°, completando 360°: cabeça novamente virada para a ${LADO[l]}.`, s: 60, faixa: 'cerca de 1 min ou até cessar o nistagmo' },
        { t: 'Sente o paciente. Repita o teste de rolamento para conferir.', s: 0 }
      ]
    },
    gufoniGeo: {
      nome: 'Manobra de Gufoni (forma geotrópica)', canal: 'VPPB do canal lateral, forma geotrópica', fonte: REV,
      passos: l => [
        { t: 'Paciente sentado, olhando para a frente.', s: 0 },
        { t: `Deite-o rapidamente sobre o lado não afetado (${LADO[OPOSTO[l]]}), mantendo a cabeça em posição neutra. Mantenha 2 minutos.`, s: 120, faixa: '2 min' },
        { t: 'Gire a cabeça 45° em direção ao chão. Mantenha 2 minutos.', s: 120, faixa: '2 min' },
        { t: 'Volte o paciente à posição sentada.', s: 0 }
      ]
    },
    gufoniApo: {
      nome: 'Manobra de Gufoni (forma apogeotrópica)', canal: 'VPPB do canal lateral, forma apogeotrópica', fonte: REV,
      passos: l => [
        { t: 'Paciente sentado, olhando para a frente.', s: 0 },
        { t: `Deite-o rapidamente sobre o lado afetado (${LADO[l]}), mantendo a cabeça em posição neutra. Mantenha 2 minutos.`, s: 120, faixa: '2 min' },
        { t: 'Gire a cabeça 45° em direção ao chão. Mantenha 2 minutos.', s: 120, faixa: '2 min' },
        { t: 'Volte o paciente à posição sentada.', s: 0 }
      ]
    }
  };

  /* ================= componentes ================= */
  function chips(cam, opcoes, rot) {
    const v = pegar(A, cam);
    return `${rot ? `<span class="rotulo-mini">${esc(rot)}</span>` : ''}<div class="chips" role="group" aria-label="${esc(rot || '')}">${opcoes.map(([val, t]) => `<button type="button" data-set="${cam}" data-valor="${esc(val)}" aria-pressed="${String(v) === String(val)}">${esc(t)}</button>`).join('')}</div>`;
  }
  const fonte = f => f ? `<p class="fonte">${esc(f)}</p>` : '';
  const listaAchados = l => l.length ? l.map(x => `<div class="achado"><span class="pt ${x.p}">${x.p === 'central' ? 'Central' : x.p === 'periferico' ? 'Periférico' : 'Info'}</span><div><p style="margin:0">${esc(x.t)}</p>${fonte(x.f)}</div></div>`).join('') : '<p class="vazio">Sem achados registrados ainda.</p>';
  const temAlerta = () => ALERTAS.some(([k]) => A.alertas[k] === 'sim');
  function olho(tipo, dir) {
    const anim = { h: dir === 'd' ? 'nh-dir' : 'nh-esq', v: dir === 'c' ? 'nv-cima' : 'nv-baixo', t: dir === 'd' ? 'nt-dir' : 'nt-esq' }[tipo];
    const g = `<g class="anima" style="animation-name:${anim}"><circle class="olho-iris" cx="46" cy="46" r="18"/><circle class="olho-pupila" cx="46" cy="46" r="8"/><circle class="olho-marca" cx="46" cy="31" r="3"/></g>`;
    return `<svg viewBox="0 0 92 92" aria-hidden="true"><ellipse class="olho-branco" cx="46" cy="46" rx="42" ry="30"/>${g}</svg>`;
  }
  const par = (tipo, dir, leg) => `<div class="olhos">${olho(tipo, dir)}${olho(tipo, dir)}</div><p class="legenda-olho">${esc(leg)}</p>`;

  /* ================= telas ================= */
  const T = {};
  T.historia = () => `
    <div class="titulo-grande">Tontura aguda</div>
    <p class="subtitulo">Classifique pelo tempo e pelo gatilho. O exame e o raciocínio seguem a síndrome escolhida.</p>
    <section class="sec"><div class="sec-titulo"><h3>Identificação opcional</h3></div>
      <div class="linha2"><label class="campo"><span class="rot">Iniciais</span><input id="iniciais" data-bind="iniciais" value="${esc(A.iniciais)}" maxlength="6" autocomplete="off"></label>
      <label class="campo"><span class="rot">Idade</span><input id="idade" data-bind="idade" value="${esc(A.idade)}" inputmode="numeric" maxlength="3" autocomplete="off"></label></div>
      <p class="mini">Não registre o nome. A avaliação fica só neste aparelho.</p></section>
    <section class="sec"><div class="sec-titulo"><h3>Como é a tontura no tempo?</h3></div>
      <div class="lista" style="box-shadow:none;border:1px solid var(--linha)">${SINDROMES.map(([k, n, d, f]) => `<button class="item" data-set="sindrome" data-valor="${k}" aria-pressed="${A.sindrome === k}" style="${A.sindrome === k ? 'background:var(--acento-suave)' : ''}"><span class="corpo"><span class="t">${A.sindrome === k ? '✓ ' : ''}${esc(n)}</span><span class="s">${esc(d)}</span><span class="s" style="font-size:12px;color:var(--texto-3)">${esc(f)}</span></span></button>`).join('')}</div>
      <p class="mini">Sintomas por meses (síndrome vestibular crônica) estão fora do escopo da GRACE-3.</p></section>
    <section class="sec"><div class="sec-titulo"><h3>Sinais neurológicos associados</h3></div>
      <p class="pequeno">Um "sim" acende o alerta em todas as abas. A GRACE-3 recomenda ênfase em nervos cranianos, campos visuais, movimentos oculares, coordenação de membros e marcha (Recomendação 8).</p>
      ${ALERTAS.map(([k, n]) => chips('alertas.' + k, [['nao', 'Não'], ['sim', 'Sim']], n)).join('')}</section>`;

  T.exame = () => {
    if (!A.sindrome) return `<div class="aviso info">Escolha a síndrome na aba História para ver o exame correspondente.</div>${blocoVideo()}`;
    if (A.sindrome === 'avs') {
      const a = A.avs;
      return `<section class="sec"><div class="sec-titulo"><h3>Nistagmo espontâneo</h3></div>
        ${chips('avs.nistagmo', [['sim', 'Presente'], ['nao', 'Ausente']], 'Olhando para a frente')}
        ${a.nistagmo === 'sim' ? `${chips('avs.tipo', [['unidirecional', 'Horizontal, direção fixa'], ['muda', 'Horizontal, muda com o olhar'], ['vertical', 'Vertical'], ['torsional', 'Puramente torsional']], 'Tipo')}
          ${a.tipo === 'unidirecional' ? chips('avs.direcao', [['d', 'Bate para a direita'], ['e', 'Bate para a esquerda']], 'Fase rápida') : ''}` : ''}
        ${a.nistagmo === 'nao' ? '<div class="aviso info">Sem nistagmo, o HINTS não se aplica (foi validado na SVA com nistagmo). A GRACE-3 sugere graduar a marcha (Recomendação 4).</div>' : ''}</section>
        ${a.nistagmo === 'sim' ? `<section class="sec"><div class="sec-titulo"><h3>HINTS plus</h3></div>
          ${chips('avs.hit', [['d', 'Alterado ao girar para a direita'], ['e', 'Alterado ao girar para a esquerda'], ['normal', 'Normal dos dois lados']], 'Impulso cefálico (sacada corretiva)')}
          ${chips('avs.skew', [['ausente', 'Sem desvio vertical'], ['presente', 'Desvio vertical presente']], 'Teste de skew (cobertura alternada)')}
          <p class="mini">Desvios horizontais na cobertura alternada são comuns e não contam como skew; refixação diagonal conta como achado preocupante (GRACE-3, Tabela 4).</p>
          ${chips('avs.audicao', [['normal', 'Sem perda nova'], ['perda', 'Perda unilateral nova']], 'Audição por fricção dos dedos')}</section>` : ''}
        <section class="sec"><div class="sec-titulo"><h3>Marcha</h3></div>
          <div class="lista" style="box-shadow:none;border:1px solid var(--linha)">${MARCHA.map(([v, g, d]) => `<button class="item" data-set="avs.marcha" data-valor="${v}" style="${a.marcha === v ? 'background:var(--acento-suave)' : ''}" aria-pressed="${a.marcha === v}"><span class="corpo"><span class="t">${a.marcha === v ? '✓ ' : ''}${g}</span><span class="s">${esc(d)}</span></span></button>`).join('')}</div>
          ${fonte(G3 + ', Tabela 3 (adaptada de Carmona et al.)')}</section>${blocoVideo()}`;
    }
    if (A.sindrome === 'sevs') return `<section class="sec"><div class="sec-titulo"><h3>Episódica espontânea</h3></div>
        <p class="pequeno">A GRACE-3 orienta história e exame detalhados, com ênfase em nervos cranianos, campos visuais, movimentos oculares, coordenação de membros e marcha, para distinguir AIT de migrânea vestibular ou doença de Ménière (Recomendação 8).</p>
        ${chips('sevs.exameNeuro', [['normal', 'Exame neurológico normal'], ['alterado', 'Exame neurológico alterado']], 'Exame direcionado')}
        ${chips('sevs.ait', [['nao', 'Não'], ['sim', 'Sim']], 'Há preocupação com AIT?')}</section>${blocoVideo()}`;
    const p = A.pos;
    const opDH = [['negativo', 'Negativo'], ['tipico', 'Para cima e torsional, breve'], ['horizontal', 'Horizontal'], ['atipico', 'Atípico']];
    return `<section class="sec"><div class="sec-titulo"><h3>Dix-Hallpike</h3></div>
        <p class="pequeno">Sentado, cabeça girada 45° para o lado testado; deite rapidamente com a cabeça pendente cerca de 20° abaixo da maca. O nistagmo típico tem latência de 2 a 5 s, bate para cima e torsional (polo superior para a orelha mais baixa), dura menos de 30 s, inverte ao sentar e diminui com a repetição.</p>
        ${fonte(G3 + ', Figura 7 e Tabela 2; ' + REV)}
        ${chips('pos.dhD', opDH, 'Dix-Hallpike à direita')}${chips('pos.dhE', opDH, 'Dix-Hallpike à esquerda')}
        <button class="botao sec" data-acao="cronometro">Cronômetro de observação</button></section>
      <section class="sec"><div class="sec-titulo"><h3>Teste de rolamento em supino</h3></div>
        <p class="pequeno">Supino com o rosto para cima; gire a cabeça 90° rapidamente para um lado e observe; quando o nistagmo cessar, volte ao centro e teste o outro lado. Indicado quando a história sugere VPPB e o Dix-Hallpike é negativo ou mostra nistagmo horizontal.</p>
        ${fonte(REV + '; ' + G3 + ', Box 4')}
        ${chips('pos.roll', [['nenhum', 'Sem nistagmo'], ['geo', 'Geotrópico (bate para o chão)'], ['apo', 'Apogeotrópico (bate para cima)']], 'Direção do nistagmo horizontal')}
        ${p.roll === 'geo' || p.roll === 'apo' ? chips('pos.rollLado', [['d', 'Mais intenso à direita'], ['e', 'Mais intenso à esquerda']], 'Lado de maior intensidade') : ''}</section>${blocoVideo()}`;
  };
  function blocoVideo() {
    return `<section class="sec"><div class="sec-titulo"><h3>Gravar os olhos</h3></div>
      <p class="pequeno">Use a câmera para registrar o nistagmo e rever em câmera lenta. Peça o consentimento do paciente. O vídeo fica só nesta sessão e não é salvo pelo app. Sem óculos de Frenzel, a fixação visual pode reduzir o nistagmo periférico.</p>
      <label class="botao sec" for="video">Abrir a câmera</label><input id="video" type="file" accept="video/*" capture="environment" class="sr">
      ${ui.video ? `<video class="registro" src="${ui.video}" controls playsinline></video><div class="chips" style="margin-top:8px"><button type="button" data-acao="vel" data-v="0.25">0,25×</button><button type="button" data-acao="vel" data-v="0.5">0,5×</button><button type="button" data-acao="vel" data-v="1">1×</button></div>` : ''}</section>`;
  }

  T.raciocinio = () => {
    if (!A.sindrome) return '<div class="aviso info">Escolha a síndrome na aba História.</div>';
    let h = '';
    if (A.sindrome === 'avs') {
      const v = vereditoAVS();
      h += `<div class="veredito ${v.c}"><b>${esc(v.t)}</b>${esc(v.s)}</div><section class="sec"><div class="sec-titulo"><h3>Achados</h3></div>${listaAchados(achadosAVS())}</section>
        <section class="sec"><div class="sec-titulo"><h3>Quem examina importa</h3></div>
        <p class="pequeno">Na revisão sistemática da GRACE-3, o HINTS teve sensibilidade de 92,9% e especificidade de 83,4%, e o HINTS plus, 99,0% e 84,8%, quando feitos por examinadores treinados. No único estudo com exames apenas de emergencistas, o tipo de nistagmo teve sensibilidade de 20% e especificidade de 75,7%.</p>${fonte(G3 + ', seção de evidências da Questão 1')}</section>`;
    } else if (A.sindrome === 'sevs') {
      const s = A.sevs;
      h += `<div class="veredito ${s.ait === 'sim' || s.exameNeuro === 'alterado' ? 'central' : 'incompleto'}"><b>${s.ait === 'sim' ? 'Preocupação com AIT registrada.' : s.exameNeuro === 'alterado' ? 'Exame neurológico alterado.' : 'Episódica espontânea.'}</b>
        ${s.ait === 'sim' ? 'A GRACE-3 sugere angiotomografia ou angio-RM de cabeça e pescoço para afastar doença vascular da circulação posterior (Recomendação 10).' : 'A história detalhada orienta: AIT, migrânea vestibular ou doença de Ménière (Recomendação 8). Tomografia não deve ser usada de rotina (Recomendação 9).'}</div>`;
    } else {
      const r = analisePosicional();
      const atip = r.achados.some(x => x.p === 'central');
      h += `<div class="veredito ${atip ? 'central' : r.sugestao.length ? 'periferico' : 'incompleto'}"><b>${atip ? 'Nistagmo posicional atípico.' : r.sugestao.length ? 'Padrão compatível com VPPB.' : 'Registre os testes posicionais.'}</b>
        ${atip ? 'Considere causa central; a GRACE-3 apoia RM nos casos de nistagmo atípico.' : r.sugestao.length ? 'Tomografia não é recomendada de rotina (Recomendação 12), nem RM quando o padrão do canal posterior é típico (Recomendação 13). Para o canal posterior, a GRACE-3 recomenda o Epley no momento do diagnóstico (Recomendação 15).' : 'O Dix-Hallpike é o teste recomendado na episódica desencadeada (Recomendação 11).'}</div>
        <section class="sec"><div class="sec-titulo"><h3>Achados</h3></div>${listaAchados(r.achados)}</section>
        ${r.sugestao.length ? `<section class="sec"><div class="sec-titulo"><h3>Manobras compatíveis com os achados</h3></div><div class="lista" style="box-shadow:none;border:1px solid var(--linha)">${r.sugestao.map(s => `<button class="item" data-acao="abrirMan" data-man="${s.man}" data-lado="${s.lado}"><span class="corpo"><span class="t">${esc(MANOBRAS[s.man].nome)}, lado ${LADO[s.lado]}</span><span class="s">${esc(MANOBRAS[s.man].canal)}</span></span><span class="seta"></span></button>`).join('')}</div></section>` : ''}`;
    }
    h += `<button class="botao" data-acao="pdf" style="margin-top:6px">Gerar resumo em PDF</button>
      <p class="mini" style="margin-top:10px">Ferramenta educativa para uso profissional. Mostra o que os achados registrados sustentam segundo as fontes citadas; não diagnostica nem indica conduta.</p>`;
    return h;
  };

  T.manobras = () => {
    if (ui.man) {
      const m = MANOBRAS[ui.man.id], passos = m.passos(ui.man.lado), i = ui.man.i, p = passos[i];
      return `<div class="cartao"><span class="mini">${esc(m.canal)} · lado ${LADO[ui.man.lado]}</span><h3>${esc(m.nome)}</h3>
        <p class="mini">Etapa ${i + 1} de ${passos.length}</p><div class="progresso"><i style="width:${(i + 1) / passos.length * 100}%"></i></div>
        <p class="passo-man" style="margin-top:14px">${esc(p.t)}</p>
        ${p.s ? `<div class="cron" id="cron" aria-live="off">0:00</div><p class="legenda-olho">${esc(p.faixa)}</p>` : ''}
        <div style="display:flex;gap:10px;margin-top:12px">${i > 0 ? '<button class="botao sec" data-acao="manAnt">Voltar etapa</button>' : ''}
        ${i < passos.length - 1 ? '<button class="botao" data-acao="manProx">Próxima etapa</button>' : '<button class="botao" data-acao="manFim">Concluir</button>'}</div>
        ${fonte(m.fonte)}</div><button class="botao perigo" data-acao="manSair">Interromper</button>`;
    }
    const feitas = A.manobras;
    return `<div class="titulo-grande">Manobras</div><p class="subtitulo">Passo a passo com cronômetro. Escolha o lado afetado.</p>
      ${Object.entries(MANOBRAS).map(([id, m]) => `<section class="sec"><div class="sec-titulo"><h3>${esc(m.nome)}</h3></div><p class="pequeno">${esc(m.canal)}</p>
        <div style="display:flex;gap:10px"><button class="botao sec" data-acao="abrirMan" data-man="${id}" data-lado="d">Lado direito</button><button class="botao sec" data-acao="abrirMan" data-man="${id}" data-lado="e">Lado esquerdo</button></div>${fonte(m.fonte)}</section>`).join('')}
      <section class="sec"><div class="sec-titulo"><h3>Depois da manobra</h3></div>
        <p class="pequeno">Se o Dix-Hallpike continua positivo após uma manobra bem feita, ela pode ser repetida; especialistas costumam repetir até o teste ficar negativo. O erro mais comum é não deixar a cabeça pendente o suficiente. Se os sintomas persistem após várias manobras corretas, questione o diagnóstico: considere o canal lateral ou causa central.</p>${fonte(G3 + ', Box 4 e Questão 5')}
        <p class="pequeno">Restrições posturais após a manobra e vibração da mastoide não aumentaram a taxa de sucesso.</p>${fonte(REV)}
        <p class="pequeno">A manobra de Semont também tem eficácia para o canal posterior, mas a fonte usada aqui não descreve os passos, por isso ela não tem guia neste app.</p>${fonte(REV)}</section>
      ${feitas.length ? `<h2>Realizadas nesta avaliação</h2><div class="lista">${feitas.map(f => `<div class="item"><span class="corpo"><span class="t">${esc(MANOBRAS[f.id].nome)}, lado ${LADO[f.lado]}</span><span class="s">${new Date(f.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></span></div>`).join('')}</div>` : ''}`;
  };

  T.referencia = () => `
    <div class="titulo-grande">Referência</div>
    <details class="secao" open><summary>Padrões de nistagmo</summary><div class="dentro">
      <p class="pequeno">Animação didática. O ponto branco marca o polo superior do olho.</p>
      ${par('h', 'e', 'Horizontal de direção fixa (fase rápida para a esquerda): neurite vestibular; também pode ocorrer no AVC')}
      ${par('v', 'c', 'Vertical para cima (com componente torsional no Dix-Hallpike): VPPB do canal posterior quando breve e desencadeado pela posição')}
      ${par('v', 'b', 'Vertical para baixo, espontâneo ou posicional persistente: padrão central')}
      ${par('t', 'd', 'Torsional puro espontâneo: padrão central')}
      ${fonte(G3 + ', Tabela 2')}</div></details>
    <details class="secao"><summary>Interpretação do HINTS plus</summary><div class="dentro">
      <table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left;padding:6px 4px">Teste</th><th style="text-align:left;padding:6px 4px">Periférico</th><th style="text-align:left;padding:6px 4px">Central</th></tr></thead><tbody>
      <tr><td style="padding:6px 4px;vertical-align:top">Impulso cefálico</td><td style="padding:6px 4px;vertical-align:top">Sacada corretiva ao girar para o lado afetado, no sentido da fase rápida</td><td style="padding:6px 4px;vertical-align:top">Sem sacada corretiva dos dois lados</td></tr>
      <tr><td style="padding:6px 4px;vertical-align:top">Nistagmo</td><td style="padding:6px 4px;vertical-align:top">Horizontal unidirecional</td><td style="padding:6px 4px;vertical-align:top">Vertical, torsional puro ou horizontal que muda de direção com o olhar</td></tr>
      <tr><td style="padding:6px 4px;vertical-align:top">Skew</td><td style="padding:6px 4px;vertical-align:top">Sem refixação vertical</td><td style="padding:6px 4px;vertical-align:top">Refixação vertical presente</td></tr>
      <tr><td style="padding:6px 4px;vertical-align:top">Audição (plus)</td><td style="padding:6px 4px;vertical-align:top">Preservada</td><td style="padding:6px 4px;vertical-align:top">Perda unilateral nova</td></tr></tbody></table>
      <p class="pequeno" style="margin-top:8px">Nenhum componente isolado tem 100% de sensibilidade. Os quatro achados benignos precisam estar presentes para diagnosticar neurite vestibular com confiança na SVA.</p>${fonte(G3 + ', Tabela 4')}</div></details>
    <details class="secao"><summary>VPPB do canal lateral: lado e mecanismo</summary><div class="dentro">
      <table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left;padding:6px 4px">Intensidade maior</th><th style="text-align:left;padding:6px 4px">Geotrópico</th><th style="text-align:left;padding:6px 4px">Apogeotrópico</th></tr></thead><tbody>
      <tr><td style="padding:6px 4px">À direita</td><td style="padding:6px 4px">Canalitíase direita</td><td style="padding:6px 4px">Cupulolitíase esquerda</td></tr>
      <tr><td style="padding:6px 4px">À esquerda</td><td style="padding:6px 4px">Canalitíase esquerda</td><td style="padding:6px 4px">Cupulolitíase direita</td></tr></tbody></table>${fonte(REV + ', Tabela 1')}</div></details>
    <details class="secao"><summary>As 15 recomendações da GRACE-3 (tradução livre)</summary><div class="dentro"><ol class="pequeno" style="padding-left:20px;margin:0">
      <li>Emergencistas devem ser treinados no exame à beira do leito da SVA (HINTS) e nas manobras diagnósticas e terapêuticas da VPPB (Dix-Hallpike e Epley). [boa prática]</li>
      <li>SVA com nistagmo: usar de rotina o HINTS de três componentes, por examinadores treinados, para distinguir causa central de periférica. [forte, a favor]</li>
      <li>SVA com nistagmo: testar a audição por fricção dos dedos para identificar perda unilateral nova, mesmo com HINTS periférico. [condicional, a favor]</li>
      <li>SVA sem nistagmo: avaliar a gravidade do desequilíbrio da marcha. [condicional, a favor]</li>
      <li>SVA: não usar de rotina tomografia sem contraste ou angiotomografia para essa distinção. [forte, contra]</li>
      <li>SVA, com examinador treinado em HINTS disponível: não usar RM ou angio-RM como primeiro exame, antes do exame físico. [forte, contra]</li>
      <li>SVA com HINTS central ou duvidoso: usar RM com protocolo de AVC (difusão e angio-RM). [forte, a favor]</li>
      <li>Episódica espontânea: história e exame detalhados, com ênfase em nervos cranianos, campos visuais, movimentos oculares, coordenação e marcha. [boa prática]</li>
      <li>Episódica espontânea: não usar tomografia de rotina. [forte, contra]</li>
      <li>Episódica espontânea com preocupação de AIT: angiotomografia ou angio-RM de cabeça e pescoço. [condicional, a favor]</li>
      <li>Episódica desencadeada: usar de rotina o Dix-Hallpike para diagnosticar VPPB do canal posterior. [forte, a favor]</li>
      <li>Episódica desencadeada: não usar tomografia ou angiotomografia de rotina. [forte, contra]</li>
      <li>VPPB do canal posterior típica confirmada no Dix-Hallpike: não usar RM ou angio-RM de rotina. [condicional, contra]</li>
      <li>Neurite vestibular: decisão compartilhada sobre corticoide de curta duração para quem chega em até 3 dias do início. [condicional, a favor]</li>
      <li>VPPB do canal posterior confirmada no Dix-Hallpike: fazer o Epley no momento do diagnóstico. [forte, a favor]</li></ol>${fonte(G3 + ', Box 1')}</div></details>
    <details class="secao"><summary>Algoritmo STANDING</summary><div class="dentro"><p class="pequeno">Alternativa ao HINTS em quatro passos: presença de nistagmo (espontâneo ou posicional), características do nistagmo, impulso cefálico e marcha. No estudo original, sensibilidade de 95% e especificidade de 87% para vertigem central.</p>${fonte('Vanni et al., Front Neurol 2017; ' + G3 + ', Figura 6')}</div></details>
    <details class="secao"><summary>Casos de treino (fictícios)</summary><div class="dentro"><div class="lista" style="box-shadow:none;border:1px solid var(--linha)">
      ${CASOS.map((c, i) => `<button class="item" data-acao="caso" data-i="${i}"><span class="corpo"><span class="t">${esc(c.titulo)}</span><span class="s">${esc(c.resumo)}</span></span><span class="seta"></span></button>`).join('')}</div>
      <p class="mini" style="margin-top:8px">Carregar um caso substitui a avaliação em andamento.</p></div></details>
    <details class="secao"><summary>Fontes</summary><div class="dentro">${FONTES.map(f => `<p class="pequeno">${esc(f.t)} <a class="link" href="${f.u}" target="_blank" rel="noopener">Abrir</a></p>`).join('')}</div></details>
    <p class="mini">Ferramenta educativa para uso profissional. Não diagnostica nem indica conduta e não substitui o julgamento clínico. Conteúdo aguardando revisão por especialista em otoneurologia.</p>`;

  const CASOS = [
    { titulo: 'Caso 1 (fictício): tontura contínua há 2 dias', resumo: 'SVA com nistagmo horizontal que muda de direção com o olhar', a: { sindrome: 'avs', avs: { nistagmo: 'sim', tipo: 'muda', direcao: '', hit: 'normal', skew: 'ausente', audicao: 'normal', marcha: '2' } } },
    { titulo: 'Caso 2 (fictício): vertigem contínua após quadro viral', resumo: 'SVA com os quatro achados benignos', a: { sindrome: 'avs', avs: { nistagmo: 'sim', tipo: 'unidirecional', direcao: 'e', hit: 'd', skew: 'ausente', audicao: 'normal', marcha: '1' } } },
    { titulo: 'Caso 3 (fictício): vertigem ao deitar e rolar na cama', resumo: 'Episódica desencadeada com Dix-Hallpike típico à direita', a: { sindrome: 'tevs', pos: { dhD: 'tipico', dhE: 'negativo', roll: '', rollLado: '' } } }
  ];

  /* ================= render ================= */
  const ABAS = [['historia', 'História', 'M4 5h16M4 12h16M4 19h10'], ['exame', 'Exame', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'], ['raciocinio', 'Raciocínio', 'M12 3v18M3 12h18'], ['manobras', 'Manobras', 'M12 3a9 9 0 1 0 9 9M12 7v5l3 3'], ['referencia', 'Referência', 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zm0 13a3 3 0 0 1 3-3h11']];
  function render() {
    const y = window.scrollY;
    const alerta = temAlerta() ? `<div class="aviso erro alerta-fixo" role="alert"><b>Sinal neurológico associado registrado.</b> Considere causa central em qualquer síndrome.</div>` : '';
    $app.innerHTML = `<header class="topo"><div class="topo-linha"><div class="lado"></div><h1>Vertigem Clínica</h1><div class="lado dir"><button class="link" data-acao="nova">Nova</button></div></div></header>
      <main class="conteudo">${alerta}${T[aba]()}</main>
      <nav class="abas" aria-label="Seções">${ABAS.map(([k, n, d]) => `<button data-aba="${k}" ${aba === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join('')}</nav>`;
    window.scrollTo(0, y);
    if (ui.man) iniciarCron();
  }
  let tCron = null;
  function iniciarCron() {
    clearInterval(tCron);
    const passos = MANOBRAS[ui.man.id].passos(ui.man.lado), p = passos[ui.man.i]; if (!p.s) return;
    const inicio = ui.man.t0 || (ui.man.t0 = Date.now()); let avisou = false;
    tCron = setInterval(() => {
      const el = document.getElementById('cron'); if (!el) { clearInterval(tCron); return; }
      const s = Math.floor((Date.now() - inicio) / 1000); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (s >= p.s && !avisou) { avisou = true; el.style.color = 'var(--ok)'; bip(); try { navigator.vibrate && navigator.vibrate(300); } catch (e) { /* sem vibração */ } }
    }, 250);
  }
  let audio = null;
  function bip() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + .25); } catch (e) { /* sem áudio */ } }
  let wake = null; async function manterTela() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) { wake = null; } }

  /* ================= eventos ================= */
  let armadoNova = false;
  document.addEventListener('click', async ev => {
    const el = ev.target.closest('[data-set],[data-acao],[data-aba]'); if (!el) return;
    if (el.dataset.aba) { aba = el.dataset.aba; window.scrollTo(0, 0); render(); window.scrollTo(0, 0); return; }
    if (el.dataset.set) {
      const cam = el.dataset.set, v = el.dataset.valor;
      por(A, cam, String(pegar(A, cam)) === v && cam !== 'sindrome' ? '' : v);
      if (cam === 'avs.nistagmo' && v === 'nao') Object.assign(A.avs, { tipo: '', direcao: '', hit: '', skew: '', audicao: '' });
      if (cam === 'avs.tipo' && v !== 'unidirecional') A.avs.direcao = '';
      salvar(); render(); return;
    }
    const a = el.dataset.acao;
    if (a === 'nova') {
      if (!armadoNova) { armadoNova = true; el.textContent = 'Confirmar'; setTimeout(() => { armadoNova = false; if (el.isConnected) el.textContent = 'Nova'; }, 3500); return; }
      armadoNova = false; A = vazio(); ui = { video: null, man: null }; aba = 'historia'; salvar(); render();
    } else if (a === 'abrirMan') { ui.man = { id: el.dataset.man, lado: el.dataset.lado, i: 0, t0: null }; aba = 'manobras'; manterTela(); window.scrollTo(0, 0); render(); }
    else if (a === 'manProx') { ui.man.i++; ui.man.t0 = null; render(); }
    else if (a === 'manAnt') { ui.man.i--; ui.man.t0 = null; render(); }
    else if (a === 'manFim') { A.manobras.push({ id: ui.man.id, lado: ui.man.lado, em: new Date().toISOString() }); ui.man = null; clearInterval(tCron); try { wake && wake.release(); } catch (e) { /* ok */ } salvar(); render(); }
    else if (a === 'manSair') { ui.man = null; clearInterval(tCron); render(); }
    else if (a === 'cronometro') { ui.man = null; aba = 'manobras'; ui.man = { id: 'obs', lado: 'd', i: 0, t0: null }; render(); }
    else if (a === 'vel') { const v = document.querySelector('video.registro'); if (v) v.playbackRate = +el.dataset.v; }
    else if (a === 'caso') { const c = CASOS[+el.dataset.i]; A = Object.assign(vazio(), JSON.parse(JSON.stringify(c.a))); A.avs = Object.assign(vazio().avs, A.avs); A.pos = Object.assign(vazio().pos, A.pos); salvar(); aba = 'raciocinio'; render(); }
    else if (a === 'pdf') await gerarPdf();
  });
  document.addEventListener('input', ev => { const el = ev.target; if (el.dataset.bind) { A[el.dataset.bind] = el.value.replace(el.dataset.bind === 'idade' ? /\D/g : /[^A-Za-zÀ-ÿ. ]/g, ''); el.value = A[el.dataset.bind]; salvar(); } });
  document.addEventListener('change', ev => { const el = ev.target; if (el.id === 'video' && el.files && el.files[0]) { if (ui.video) URL.revokeObjectURL(ui.video); ui.video = URL.createObjectURL(el.files[0]); render(); } });

  // cronômetro de observação simples
  MANOBRAS.obs = { nome: 'Cronômetro de observação', canal: 'Observe latência, duração e direção do nistagmo', fonte: '', passos: () => [{ t: 'Inicie ao chegar à posição de teste. O nistagmo típico do canal posterior começa após 2 a 5 s e dura menos de 30 s.', s: 30, faixa: 'alvo: 30 s' }] };

  /* ================= PDF ================= */
  const downloadsP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); }
  async function gerarPdf() {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const doc = await PDFDocument.create(); const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const W = 595.28, H = 841.89, M = 50, L = W - 2 * M; let pg = doc.addPage([W, H]), y = H - M;
    const seg = t => String(t).normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7E -ÿ]/g, '');
    const linhas = (t, fo, s) => { const o = []; for (const p of seg(t).split('\n')) { let a = ''; for (const w of p.split(' ')) { const x = a ? a + ' ' + w : w; if (fo.widthOfTextAtSize(x, s) > L && a) { o.push(a); a = w; } else a = x; } o.push(a); } return o; };
    const esc2 = (t, { fo = f, s = 10.5, c = rgb(0, 0, 0), gap = 4 } = {}) => { for (const l of linhas(t, fo, s)) { if (y < M + 30) { pg = doc.addPage([W, H]); y = H - M; } pg.drawText(l, { x: M, y: y - s, size: s, font: fo, color: c }); y -= s + 3; } y -= gap; };
    esc2('Avaliação de tontura aguda - resumo', { fo: fb, s: 15 });
    esc2(`${A.iniciais ? 'Paciente: ' + A.iniciais + '   ' : ''}${A.idade ? 'Idade: ' + A.idade + ' anos   ' : ''}Data: ${new Date().toLocaleString('pt-BR')}`, { s: 10, c: rgb(.35, .35, .35), gap: 10 });
    const sd = SINDROMES.find(s => s[0] === A.sindrome);
    esc2('Síndrome: ' + (sd ? sd[1] + '. ' + sd[2] : 'não classificada'), { fo: fb, s: 11 });
    const al = ALERTAS.filter(([k]) => A.alertas[k] === 'sim').map(x => x[1]);
    esc2('Sinais neurológicos associados: ' + (al.length ? al.join(', ') : 'nenhum registrado como presente'), { gap: 8 });
    let achados = [], vered = null;
    if (A.sindrome === 'avs') { achados = achadosAVS(); vered = vereditoAVS(); }
    else if (A.sindrome === 'tevs') achados = analisePosicional().achados;
    if (vered) { esc2('Síntese: ' + vered.t, { fo: fb, s: 11 }); esc2(vered.s, { gap: 8 }); }
    if (A.sindrome === 'sevs') esc2(`Exame neurológico direcionado: ${A.sevs.exameNeuro === 'alterado' ? 'alterado' : A.sevs.exameNeuro === 'normal' ? 'normal' : 'não registrado'}. Preocupação com AIT: ${A.sevs.ait === 'sim' ? 'sim' : A.sevs.ait === 'nao' ? 'não' : 'não registrada'}.`, { gap: 8 });
    if (achados.length) { esc2('Achados', { fo: fb, s: 11 }); achados.forEach(x => { esc2('- [' + (x.p === 'central' ? 'Central' : x.p === 'periferico' ? 'Periférico' : 'Info') + '] ' + x.t, { gap: 1 }); if (x.f) esc2('  Fonte: ' + x.f, { s: 8.5, c: rgb(.4, .4, .4), gap: 4 }); }); y -= 6; }
    if (A.manobras.length) { esc2('Manobras realizadas', { fo: fb, s: 11 }); A.manobras.forEach(m => esc2('- ' + MANOBRAS[m.id].nome + ', lado ' + LADO[m.lado] + ', ' + new Date(m.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), { gap: 1 })); y -= 8; }
    esc2('Ferramenta educativa para uso profissional. Organiza os achados registrados e mostra o que as fontes citadas dizem sobre eles; não diagnostica nem indica conduta e não substitui o julgamento clínico.', { s: 8.5, c: rgb(.35, .35, .35) });
    esc2('Fontes: ' + FONTES.map(x => x.t).join(' '), { s: 8, c: rgb(.4, .4, .4) });
    const bytes = await doc.save(); const nome = 'Avaliacao_tontura_' + new Date().toISOString().slice(0, 10) + '.pdf';
    const C = window.Capacitor;
    if (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins.Filesystem && C.Plugins.Share) {
      let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      const r = await C.Plugins.Filesystem.writeFile({ path: nome, data: btoa(s), directory: 'CACHE' });
      try { await C.Plugins.Share.share({ title: nome, files: [r.uri] }); } catch (e) { /* cancelado */ }
      return;
    }
    const dl = await downloadsP;
    if (dl) { try { await dl.save({ filename: nome, data: new Blob([bytes], { type: 'application/pdf' }) }); toast('PDF pronto.'); } catch (e) { toast(e && e.code === 'declined' ? 'Salvamento cancelado.' : 'Não foi possível entregar o PDF.'); } return; }
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); const lk = document.createElement('a'); lk.href = url; lk.download = nome; document.body.appendChild(lk); lk.click(); lk.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  window.VertigemApp = { estado: () => A, vereditoAVS, achadosAVS, analisePosicional };
  render();
})();
