'use strict';
const $ = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const binary = (n, size = 8) => n.toString(2).padStart(size, '0');
const pins = (n, size = 8) => {
  const el = $('div', { className: 'pins' });
  el.setAttribute('aria-hidden', 'true');
  for (const bit of binary(n, size)) el.append($('i', { className: bit === '1' ? 'on' : '' }));
  return el;
};

// A block of switches. Calls changed(number) whenever one is flipped.
function switches(names, start, changed) {
  const block = $('div', { className: 'dip' }), size = names.length;
  let value = start;
  const all = names.map((name, i) => {
    const worth = 2 ** (size - 1 - i), digit = $('b');
    const b = $('button', { type: 'button' }, String(name), $('i'), digit);
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-label', typeof name === 'number' ? `Switch ${name}` : name);
    b.addEventListener('click', () => set(value ^ worth));
    block.append(b);
    return { b, worth, digit };
  });
  function set(n) {
    value = n;
    for (const { b, worth, digit } of all) {
      const on = !!(value & worth);
      b.setAttribute('aria-checked', on);
      digit.textContent = on ? 1 : 0;
    }
    changed(value);
  }
  return { block, set };
}

// ---------- Binary ----------
const COLUMNS = [128, 64, 32, 16, 8, 4, 2, 1];
function byteBoard(el) {
  const out = $('p', { className: 'out' }), goals = (el.dataset.target || '').split(',').filter(Boolean).map(Number);
  out.setAttribute('aria-live', 'polite');
  let at = 0;
  const dip = switches(COLUMNS, 0, n => {
    const parts = COLUMNS.filter(c => n & c);
    if (el.dataset.show.includes('letter')) {
      const ch = n > 32 && n < 127 ? `is the letter code for “${String.fromCharCode(n)}”`
        : n === 32 ? 'is the code for a space' : 'isn’t a letter. Try 65 to 90';
      out.replaceChildren($('big', { textContent: n }), ch);
    } else if (goals.length) {
      if (at < goals.length && n === goals[at]) {
        at++;
        out.replaceChildren($('big', { textContent: n }), at < goals.length ? `Got it. Now make ${goals[at]}` : 'That’s all of them. You can write binary.');
      } else if (at < goals.length) out.replaceChildren($('big', { textContent: n }), `Make ${goals[at]}`);
      else out.replaceChildren($('big', { textContent: n }));
    } else out.replaceChildren($('big', { textContent: n }), parts.length > 1 ? '= ' + parts.join(' + ') : '');
  });
  el.append(dip.block, out);
  dip.set(+el.dataset.byte);
}
function letterBoard(el) {
  const input = $('input', { type: 'text', maxLength: 10, value: el.dataset.letters, spellcheck: false, autocomplete: 'off' });
  const rows = $('div', { className: 'bits' });
  const draw = () => rows.replaceChildren(...[...input.value].map(ch => {
    const n = ch.codePointAt(0);
    return n < 128 ? $('div', {}, $('span', { textContent: ch === ' ' ? '␣' : ch }), $('em', { textContent: n }), pins(n), $('code', { textContent: binary(n) }))
      : $('div', {}, $('span', { textContent: ch }), 'isn’t in ASCII. It needs a bigger list called Unicode.');
  }));
  input.addEventListener('input', draw);
  el.append($('label', {}, 'Type up to 10 letters ', $('br'), input), rows);
  draw();
}
function slider(name, min, max, value, step, changed) {
  const out = $('output'), input = $('input', { type: 'range', min, max, step });
  input.value = value;
  input.addEventListener('input', () => changed(+input.value));
  return { row: $('label', { className: 'slide' }, $('span', { textContent: name }), input, out), input, out };
}
function colorBoard(el) {
  const swatch = $('div', { className: 'swatch' }), start = el.dataset.color.split(','), say = $('p', { className: 'out' });
  const draw = () => {
    const c = all.map(s => +s.input.value);
    all.forEach((s, i) => { s.out.textContent = c[i]; });
    swatch.style.background = `rgb(${c})`;
    say.textContent = c.map(v => binary(v)).join(' ');
  };
  const all = ['Red', 'Green', 'Blue'].map((n, i) => slider(n, 0, 255, start[i], 1, draw));
  el.append(swatch, ...all.map(s => s.row), say);
  draw();
}

// ---------- Gates ----------
const GATES = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOT: a => 1 - a };
function gateBoard(el) {
  const pick = $('div', { className: 'pick' }), table = $('table'), lamp = $('div', { className: 'lamp' }), say = $('p', { className: 'out' });
  const spot = $('div');
  say.setAttribute('aria-live', 'polite');
  let gate = 'AND', now = 0, dip;
  function draw() {
    const one = gate === 'NOT', f = GATES[gate], a = one ? now : now >> 1, b = now & 1, on = f(a, b);
    lamp.classList.toggle('on', !!on);
    say.textContent = `${one ? `NOT ${a}` : `${a} ${gate} ${b}`} is ${on}, so the light is ${on ? 'on' : 'off'}.`;
    table.replaceChildren($('tr', {}, ...(one ? ['A', 'Out'] : ['A', 'B', 'Out']).map(t => $('th', { textContent: t }))),
      ...Array.from({ length: one ? 2 : 4 }, (_, n) => {
        const x = one ? n : n >> 1, y = n & 1;
        return $('tr', { className: n === now ? 'here' : '' }, ...(one ? [x, f(x)] : [x, y, f(x, y)]).map(t => $('td', { textContent: t })));
      }));
    for (const btn of pick.children) btn.setAttribute('aria-pressed', btn.textContent === gate);
  }
  function choose(name) {
    gate = name;
    dip = switches(name === 'NOT' ? ['A'] : ['A', 'B'], 0, n => { now = n; draw(); });
    spot.replaceChildren(dip.block);
    dip.set(0);
  }
  for (const name in GATES) {
    const b = $('button', { type: 'button', textContent: name });
    b.addEventListener('click', () => choose(name));
    pick.append(b);
  }
  el.append(pick, $('div', { className: 'row' }, spot, lamp), say, table);
  choose('AND');
}
function adderBoard(el) {
  const table = $('table', { className: 'adder' }), say = $('p', { className: 'out' });
  say.setAttribute('aria-live', 'polite');
  const draw = () => {
    const [a, b] = all.map(s => +s.input.value), bitsA = [], bitsB = [], sums = [], carries = [0];
    all[0].out.textContent = a; all[1].out.textContent = b;
    for (let i = 0; i < 4; i++) {  // built from gates only, right to left
      const x = a >> i & 1, y = b >> i & 1, c = carries[i], half = GATES.XOR(x, y);
      bitsA.unshift(x); bitsB.unshift(y);
      sums.unshift(GATES.XOR(half, c));
      carries.push(GATES.OR(GATES.AND(x, y), GATES.AND(half, c)));
    }
    const line = (name, cells, cls = '') => $('tr', { className: cls }, $('th', { textContent: name }), ...cells.map(c => $('td', { textContent: c })));
    table.replaceChildren(
      line('Carried in', [carries[4], ...carries.slice(0, 4).reverse()].map((c, i) => i === 4 ? '' : c || ''), 'carry'),
      line('First', ['', ...bitsA]), line('Second', ['', ...bitsB]), line('Answer', [carries[4], ...sums], 'sum'));
    say.textContent = `${a} + ${b} = ${a + b}`;
  };
  const start = el.dataset.adder.split(',');
  const all = ['First', 'Second'].map((n, i) => slider(n, 0, 15, start[i], 1, draw));
  el.append(...all.map(s => s.row), table, say);
  draw();
}

// ---------- Memory ----------
const lampRow = (dip, lamp) => $('div', { className: 'row' }, dip, lamp);
const live = () => { const p = $('p', { className: 'out' }); p.setAttribute('aria-live', 'polite'); return p; };
const button = (text, act, main) => {
  const b = $('button', { type: 'button', className: 'act' + (main ? ' main' : ''), textContent: text });
  b.addEventListener('click', act);
  return b;
};
function loopBoard(el) {
  const lamp = $('div', { className: 'lamp' }), say = live();
  let out = 0;
  const dip = switches(['Switch'], 0, s => {
    out = GATES.OR(s, out);  // the output goes back in
    lamp.classList.toggle('on', !!out);
    say.textContent = `Switch ${s} OR its own output gives ${out}.` + (out && !s ? ' It remembers.' : '');
  });
  el.append(lampRow(dip.block, lamp), say, $('div', { className: 'runs' }, button('Cut the power', () => { out = 0; dip.set(0); })));
  dip.set(0);
}
function latchBoard(el) {
  const lamp = $('div', { className: 'lamp' }), say = live();
  let out = 0;
  const dip = switches(['Set', 'Reset'], 0, n => {
    const set = n >> 1, reset = n & 1;
    out = GATES.AND(GATES.OR(set, out), GATES.NOT(reset));
    lamp.classList.toggle('on', !!out);
    say.textContent = reset ? (set ? 'Both are on. Reset wins, so it’s off.' : 'Reset blocks the loop, so it goes off.')
      : set ? 'Set turns it on.' : `Both are off, so it holds ${out}.`;
  });
  el.append(lampRow(dip.block, lamp), say);
  dip.set(0);
}
function saveBoard(el) {
  const lamp = $('div', { className: 'lamp' }), say = live();
  let out = 0;
  const dip = switches(['Data', 'Write'], 0, n => {
    const data = n >> 1, write = n & 1;
    // the same latch: Write decides whether Data may set or reset it
    const set = GATES.AND(data, write), reset = GATES.AND(GATES.NOT(data), write);
    out = GATES.AND(GATES.OR(set, out), GATES.NOT(reset));
    lamp.classList.toggle('on', !!out);
    say.textContent = write ? `Write is on, so it copies Data: ${out}.`
      : `Write is off, so it keeps ${out}.` + (data !== out ? ` Data says ${data}, but it isn’t listening.` : '');
  });
  el.append(lampRow(dip.block, lamp), say);
  dip.set(0);
}
function memoryBoard(el) {
  const shelf = [0, 0, 0, 0], list = $('div', { className: 'shelf' }), say = live();
  let at = 0, value = 0;
  const draw = () => list.replaceChildren(...shelf.map((n, i) => {
    const b = $('button', { type: 'button' }, $('span', { textContent: `Address ${i}` }), pins(n), $('strong', { textContent: n }));
    b.setAttribute('aria-pressed', i === at);
    b.addEventListener('click', () => { at = i; draw(); list.children[i].focus(); say.textContent = `Address ${i} holds ${shelf[i]}.`; });
    return b;
  }));
  const dip = switches(COLUMNS, 0, n => { value = n; });
  el.append(list, dip.block, $('div', { className: 'runs' },
    button('Write', () => { shelf[at] = value; draw(); say.textContent = `Wrote ${value} to address ${at}.`; }, true),
    button('Cut the power', () => { shelf.fill(0); draw(); say.textContent = 'The power is back on, and every address is empty.'; })), say);
  dip.set(42);
  draw();
  say.textContent = 'The switches are set to 42. Pick an address and write it.';
}

// ---------- A tiny computer ----------
// 16 bytes hold both the program and its numbers. Left four bits: what to do.
// Right four: which address.
const ORDERS = ['STOP', 'LOAD', 'ADD', 'STORE', 'PRINT', 'JUMP', 'JUMP IF 0'];
const ALONE = ['STOP', 'PRINT'];  // these don't use an address
const PROGRAMS = {
  'Add two numbers': { code: [0x1E, 0x2F, 0x3D, 0x40, 0x00], data: { 13: 0, 14: 6, 15: 3 } },
  'Count forever': { code: [0x1E, 0x2F, 0x3E, 0x40, 0x50], data: { 14: 0, 15: 1 } },
  'Double it': { code: [0x1F, 0x40, 0x2F, 0x3F, 0x66, 0x50, 0x00], data: { 15: 1 } },
  'Empty memory': { code: [], data: {} },
};
function addBytes(a, b) {  // eight full adders made of gates; the ninth bit is lost
  let carry = 0, sum = 0;
  for (let i = 0; i < 8; i++) {
    const x = a >> i & 1, y = b >> i & 1, half = GATES.XOR(x, y);
    sum |= GATES.XOR(half, carry) << i;
    carry = GATES.OR(GATES.AND(x, y), GATES.AND(half, carry));
  }
  return { sum, carry };
}
function meaning(byte) {
  const name = ORDERS[byte >> 4];
  if (!name || ALONE.includes(name)) return name || null;
  return name === 'JUMP IF 0' ? `JUMP TO ${byte & 15} IF 0` : `${name} ${byte & 15}`;
}
function computerBoard(el) {
  let memory, isCode, next, acc, stopped, touched, timer = 0, picked = 14, chosen = 'Add two numbers';
  const pick = $('div', { className: 'pick' }), rows = $('div', { className: 'cells' });
  const say = live(), counter = $('b'), holder = $('b'), printed = $('pre', { className: 'said' }), about = $('p');
  printed.setAttribute('aria-label', 'Printed');
  printed.tabIndex = 0;

  const draw = () => {
    [...rows.children].forEach((row, i) => {
      const [, bits, text] = row.children;
      bits.textContent = binary(memory[i]).replace(/(....)(....)/, '$1 $2');
      text.textContent = isCode[i] ? meaning(memory[i]) || 'unknown' : memory[i];
      row.classList.toggle('next', i === next && !stopped);
      row.classList.toggle('touched', i === touched);
      row.setAttribute('aria-pressed', i === picked);
    });
    counter.textContent = next;
    holder.textContent = acc;
    step.disabled = stopped;
    run.disabled = stopped;
    run.textContent = timer ? 'Pause' : 'Run';
    const as = meaning(memory[picked]);
    about.textContent = `Address ${picked} holds ${memory[picked]}. As an instruction, that's ${as || 'nothing this computer knows'}.`;
  };
  const pause = () => { clearInterval(timer); timer = 0; };
  function restart(reload) {
    pause();
    if (reload) {
      const { code, data } = PROGRAMS[chosen];
      memory = Array.from({ length: 16 }, (_, i) => code[i] ?? data[i] ?? 0);
      isCode = memory.map((_, i) => i < code.length);
      started = null;
    } else if (started) memory = [...started];  // as it was before this run
    started = null;
    next = 0; acc = 0; stopped = false; touched = -1;
    printed.textContent = '';
    say.textContent = 'Ready. Address 0 is first.';
    for (const b of pick.children) b.setAttribute('aria-pressed', b.textContent === chosen);
    dip.set(memory[picked]);
    draw();
  }
  let started = null;
  function doStep() {
    if (stopped) return;
    started = started || [...memory];
    const from = next, byte = memory[from], order = ORDERS[byte >> 4], at = byte & 15;
    isCode[from] = true;
    next = (next + 1) & 15;
    touched = -1;
    let what;
    if (order === 'LOAD') { acc = memory[at]; touched = at; what = `copied ${acc} from address ${at} into the accumulator`; }
    else if (order === 'ADD') {
      const was = acc, { sum, carry } = addBytes(acc, memory[at]);
      acc = sum; touched = at;
      what = `${was} + ${memory[at]} = ${sum}` + (carry ? '. The ninth bit didn’t fit and was lost' : '');
    }
    else if (order === 'STORE') { memory[at] = acc; touched = at; what = `copied ${acc} into address ${at}`; if (at === picked) dip.set(acc); }
    else if (order === 'PRINT') { printed.textContent = [...printed.textContent.split(', ').filter(Boolean), acc].slice(-100).join(', '); printed.scrollTop = 1e6; what = `printed ${acc}`; }
    else if (order === 'JUMP') { next = at; what = `going to address ${at} next`; }
    else if (order === 'JUMP IF 0') { if (acc === 0) next = at; what = acc === 0 ? `the accumulator is 0, so going to address ${at}` : `the accumulator is ${acc}, not 0, so carrying on`; }
    else { stopped = true; next = from; what = order ? 'finished' : 'this computer doesn’t know that instruction, so it stopped'; }
    if (stopped) pause();
    say.textContent = `Address ${from}, ${meaning(byte) || binary(byte)}: ${what}.`;
    draw();
  }
  const step = button('Step', () => { pause(); doStep(); }, true);
  const run = button('Run', () => {
    if (timer) pause();
    else { timer = setInterval(doStep, 450); doStep(); }
    draw();
  });
  for (const name in PROGRAMS) {
    const b = $('button', { type: 'button', textContent: name });
    b.addEventListener('click', () => { chosen = name; picked = name === 'Empty memory' ? 0 : name === 'Double it' ? 15 : 14; restart(true); });
    pick.append(b);
  }
  for (let i = 0; i < 16; i++) {
    const row = $('button', { type: 'button' }, $('span', { textContent: i }), $('code'), $('span'));
    row.addEventListener('click', () => { picked = i; dip.set(memory[i]); draw(); });
    rows.append(row);
  }
  memory = new Array(16).fill(0); isCode = new Array(16).fill(false);
  const dip = switches(COLUMNS, 0, n => {
    if (!memory || memory[picked] === n) return;
    memory[picked] = n;
    if (started) started[picked] = n;  // keep the change when starting over
    if (step.isConnected) draw();
  });
  el.append(pick, $('div', { className: 'machine' },
    $('div', { className: 'cpu' },
      $('dl', {}, $('dt', { textContent: 'Next address' }), $('dd', {}, counter), $('dt', { textContent: 'Accumulator' }), $('dd', {}, holder)),
      $('div', { className: 'runs' }, step, run, button('Start over', () => restart(false))),
      say, $('p', { className: 'tag', textContent: 'Printed' }), printed),
    rows), about, dip.block);
  restart(true);
}

// ---------- Infrared ----------
const hex = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
// One byte as NEC light: a flash, then a short gap for 0 or one three times as
// long for 1. The 1s column goes first.
function signal(byte) {
  const el = $('div', { className: 'signal' });
  let units = 0;
  for (let i = 0; i < 8; i++) {
    const gap = byte >> i & 1 ? 3 : 1, flash = $('i'), dark = $('b');
    dark.style.flexGrow = gap;
    units += 1 + gap;
    el.append(flash, dark);
  }
  el.style.width = units / 32 * 100 + '%';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Gaps in order: ' + [...binary(byte)].reverse().map(b => b === '1' ? 'long' : 'short').join(', '));
  return el;
}
function irBoard(el) {
  const DEVICES = { TV: 4, Speaker: 16 }, pick = $('div', { className: 'pick' }), rows = $('div', { className: 'message' }), say = live();
  let device = 'TV', command = 8, hand = false;
  const bytes = () => [DEVICES[device], 255 - DEVICES[device], command, 255 - command];
  const draw = () => {
    const names = [`For the ${device}`, 'Flipped', 'Button', 'Flipped'];
    rows.replaceChildren(...bytes().map((n, i) => $('div', {}, $('span', { textContent: names[i] }), $('code', { textContent: `${hex(n)} ${binary(n)}` }), signal(n))));
    for (const b of pick.children) b.setAttribute('aria-pressed', b.value === device);
    block.setAttribute('aria-pressed', hand);
    block.textContent = hand ? 'Hand is in the way' : 'Put a hand in the way';
  };
  for (const name in DEVICES) {
    const b = $('button', { type: 'button', value: name, textContent: `${name} remote` });
    b.addEventListener('click', () => { device = name; draw(); say.textContent = ''; });
    pick.append(b);
  }
  const block = button('', () => { hand = !hand; draw(); say.textContent = ''; });
  const dip = switches(COLUMNS, 0, n => { command = n; if (rows.isConnected) { draw(); say.textContent = ''; } });
  const send = button('Send to the TV', () => {
    const got = bytes();
    if (hand) got[Math.random() * 4 | 0] ^= 1 << (Math.random() * 8 | 0);  // one flash goes missing
    const bad = (got[0] ^ got[1]) !== 255 ? [got[0], got[1]] : (got[2] ^ got[3]) !== 255 ? [got[2], got[3]] : null;
    say.textContent = bad ? `The TV got ${binary(bad[0])} and ${binary(bad[1])}. They aren’t opposites, so it ignores the message.`
      : got[0] !== DEVICES.TV ? `Both pairs match, but it’s for address ${got[0]}. The TV is ${DEVICES.TV}, so it ignores it.`
      : `Both pairs match and it’s for the TV. Button ${got[2]} received.`;
  }, true);
  el.append(pick, $('p', { textContent: 'Which button? Set its number.' }), dip.block, rows, $('div', { className: 'runs' }, send, block), say);
  dip.set(command);
  draw();
}
function readBoard(el) {
  const goals = el.dataset.read.split(',').map(Number), spot = $('div', { className: 'message' }), say = live();
  let at = 0;
  const show = () => spot.replaceChildren(signal(goals[at]));
  const dip = switches(COLUMNS, 0, n => {
    if (n !== goals[at]) { say.replaceChildren($('big', { textContent: n }), `Signal ${at + 1} of ${goals.length}`); return; }
    const last = at === goals.length - 1;
    say.replaceChildren($('big', { textContent: n }), last ? `That’s it, ${hex(n)}. You can read infrared.` : `That’s it, ${hex(n)}. Here’s the next one.`);
    if (!last) { at++; show(); }
  });
  show();
  el.append(spot, dip.block, say);
  dip.set(0);
}

// ---------- Code ----------
// A pretend Flipper for its own scripts: pins and delays are written down, then
// played back on the light.
const FLIPPER = `let time = 0; const steps = [];
  const delay = ms => { time += Math.max(0, +ms || 0); if (time > 20000) throw { tooLong: true }; };
  const pin = () => { let out = false; return {
    init: mode => { out = !!mode && mode.direction === 'out'; },
    write: on => { if (!out) throw new Error('set the pin up with init first'); steps.push([time, !!on]); },
    read: () => false }; };
  const require = name => {
    if (name === 'gpio') return { get: n => { if (n !== 7 && n !== 'pc3') throw new Error('the light here is on pin 7'); return pin(); } };
    if (name === 'event_loop') return {};
    throw new Error('this page only has gpio and event_loop'); };`;
// Your program runs in a worker: apart from the page, and stopped after 2 seconds.
function codeBoard(el) {
  const first = el.textContent, box = $('textarea', { value: first, spellcheck: false, rows: first.split('\n').length });
  box.setAttribute('aria-label', 'Your code');
  box.setAttribute('autocapitalize', 'off');
  const said = $('pre', { className: 'said' });
  said.setAttribute('aria-live', 'polite');
  const run = $('button', { type: 'button', className: 'act main', textContent: 'Run' });
  const undo = $('button', { type: 'button', className: 'act', textContent: 'Start over' });
  let worker = null, timer = 0, plays = [];
  const flipper = el.dataset.code === 'flipper', lamp = $('div', { className: 'lamp' });
  const dark = () => { plays.forEach(clearTimeout); plays = []; lamp.classList.remove('on'); };
  const finish = (text, bad) => {
    clearTimeout(timer);
    if (worker) worker.terminate();
    worker = null;
    said.classList.toggle('bad', !!bad);
    said.textContent = text;
  };
  run.addEventListener('click', () => {
    dark();
    finish('Running…');
    const shell = `${flipper ? FLIPPER : ''}
      let lines = [], used = 0;
      const print = (...all) => { if (used++ < 500) lines.push(all.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(' ')); };
      onmessage = e => {
        let bad = false;
        try { new Function('print'${flipper ? ", 'require', 'delay'" : ''}, '"use strict";' + e.data)(print${flipper ? ', require, delay' : ''}); }
        catch (err) { if (!err.tooLong) { bad = true; lines.push(err.name + ': ' + err.message); } }
        if (used > 500) lines.push('(only the first 500 lines are shown)');
        postMessage({ text: lines.join('\\n'), bad${flipper ? ', steps, time' : ''} });
      };`;
    const url = URL.createObjectURL(new Blob([shell], { type: 'text/javascript' }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = e => {
      const { text, bad, steps, time } = e.data;
      if (!steps) return finish(text || 'It ran, but didn’t print anything.', bad);
      finish(text || (bad ? '' : steps.length ? 'Playing it on the light…' : 'It ran, but never wrote to the pin.'), bad);
      if (bad || !steps.length) return;
      steps.slice(0, 2000).forEach(([at, on]) => plays.push(setTimeout(() => lamp.classList.toggle('on', on), at)));
      plays.push(setTimeout(() => { said.textContent = time > 20000 ? 'Stopped after 20 seconds of blinking.' : 'Finished.'; if (time > 20000) dark(); }, Math.min(time, 20000)));
    };
    worker.onerror = e => finish(e.message, true);
    timer = setTimeout(() => finish('Stopped after 2 seconds. Is there a loop that never ends?', true), 2000);
    worker.postMessage(box.value);
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.ctrlKey) run.click(); });
  undo.addEventListener('click', () => { box.value = first; dark(); finish(''); });
  el.replaceChildren(...(flipper ? [lamp] : []), box, $('div', { className: 'runs' }, run, undo), said);
}

// ---------- Hardware ----------
function ledBoard(el) {
  const SHOP = [47, 68, 100, 150, 220, 330, 390, 470, 680, 1000, 2200, 4700], DROP = 2;
  const pick = $('div', { className: 'pick' }), lamp = $('div', { className: 'lamp' }), say = $('p', { className: 'out' });
  say.setAttribute('aria-live', 'polite');
  let volts = 9;
  const draw = () => {
    const ohms = SHOP[+ohm.input.value], mA = (volts - DROP) / ohms * 1000, burnt = mA > 20;
    ohm.out.textContent = ohms + ' Ω';
    lamp.style.background = burnt ? '#1a1512' : `color-mix(in srgb, #ff5a45 ${Math.round(Math.min(100, 25 + mA * 3.75))}%, #3b1511)`;
    lamp.style.boxShadow = burnt ? 'none' : `0 0 ${Math.round(mA * 2.5)}px #ff5a45`;
    say.replaceChildren($('big', { textContent: `${mA < 10 ? mA.toFixed(1) : Math.round(mA)} mA` }),
      burnt ? 'Too much. This LED would burn out.' : mA < 2 ? 'Safe, but very dim.' : 'Safe, and lit.');
    for (const b of pick.children) b.setAttribute('aria-pressed', +b.value === volts);
  };
  for (const v of [3, 5, 9, 12]) {
    const b = $('button', { type: 'button', value: v, textContent: v + ' volts' });
    b.addEventListener('click', () => { volts = v; draw(); });
    pick.append(b);
  }
  const ohm = slider('Resistor', 0, SHOP.length - 1, 4, 1, draw);
  el.append(pick, ohm.row, $('div', { className: 'row' }, lamp, say));
  draw();
}

// ---------- Progress and quizzes ----------
const STORE = 'tech-book-done';
const done = () => { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; } };
function showProgress() {
  const list = done();
  document.querySelectorAll('[data-pad]').forEach(el => {
    const yes = list.includes(el.dataset.pad);
    el.classList.toggle('done', yes);
    el.title = yes ? 'Finished' : '';
  });
}
function quiz(el) {
  const asks = [...el.querySelectorAll('fieldset')], result = $('p', { className: 'out' });
  result.setAttribute('aria-live', 'polite');
  el.append(result);
  let left = asks.length;
  asks.forEach(ask => {
    const why = $('p');
    why.setAttribute('aria-live', 'polite');
    ask.append(why);
    ask.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (!('right' in b.dataset)) {
        b.classList.add('wrong');
        b.disabled = true;
        why.textContent = 'Not that one. Have another go.';
        return;
      }
      b.classList.add('right');
      ask.querySelectorAll('button').forEach(x => { x.disabled = true; });
      why.textContent = 'Right. ' + ask.dataset.why;
      if (--left === 0) {
        result.textContent = 'Lesson finished. Its pad is gold now.';
        try { localStorage.setItem(STORE, JSON.stringify([...new Set([...done(), document.body.dataset.lesson])])); } catch (err) { /* private window */ }
        showProgress();
      }
    });
  });
}

const PARTS = { byte: byteBoard, letters: letterBoard, color: colorBoard, gate: gateBoard, adder: adderBoard, loop: loopBoard, latch: latchBoard, save: saveBoard, memory: memoryBoard, computer: computerBoard, ir: irBoard, read: readBoard, code: codeBoard, led: ledBoard };
document.querySelectorAll('.board').forEach(el => { for (const p in PARTS) if (p in el.dataset) { PARTS[p](el); break; } });
document.querySelectorAll('.quiz').forEach(quiz);
const forget = document.getElementById('forget');
if (forget) forget.addEventListener('click', () => { localStorage.removeItem(STORE); showProgress(); });
showProgress();
