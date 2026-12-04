// Worked examples from Craftzilla's rules (src/crafting/engine.ts) for the game's Lua copy of them to be checked against
// (the kit's dev/craftzilla/test_craftzilla_game.py replays them through craftzilla_rules.lua).
//   node scripts/make-crafting-vectors.js <out.json>
// Each case: a recipe, skills, a world and a list of random numbers; then what one synthesis did with exactly those numbers.
const fs = require('fs');
const os = require('os');
const path = require('path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-'));
const src = fs.readFileSync(path.join(root, 'src/crafting/engine.ts'), 'utf8');
fs.writeFileSync(path.join(tmp, 'engine.js'), ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, resolveJsonModule: true } }).outputText);
fs.copyFileSync(path.join(root, 'src/crafting/data.json'), path.join(tmp, 'data.json'));
const E = require(path.join(tmp, 'engine.js'));

let seed = 20261203;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (list) => list[Math.floor(rnd() * list.length)];
const cases = [];
for (let n = 0; n < 600; n++) {
  const r = pick(E.RECIPES);
  // skills near the recipe more often than not, so every branch gets its share
  const skill = Array.from({ length: 8 }, () => Math.floor(rnd() * 1001));
  r.skills.forEach(([c, lv]) => { if (rnd() < 0.8) skill[c] = Math.max(0, Math.min(1000, lv * 10 + Math.floor((rnd() - 0.25) * 700))); });
  const rank = skill.map((v) => (rnd() < 0.7 ? 10 : Math.min(10, Math.floor(v / 100) + (rnd() < 0.5 ? 0 : 1))));
  const world = { rate: pick([0.5, 1, 1, 2, 10, 20]), hq: pick([1, 1, 2, 5]), cap: 600, spec: pick([400, 3200]), modern: rnd() < 0.15,
    tags: [0, 1, 2, 3, 4], ahRate: pick([0.5, 1, 2]), ah: rnd() < 0.8 };
  const numbers = Array.from({ length: 48 }, () => rnd());
  let i = 0;
  const rng = () => numbers[i++];
  const s = { skill: [...skill], rank: [...rank] };
  const [success, hq, tier] = (() => { const o = E.odds(r, s, world); return [o.success, o.hq, o.tier]; })();
  const roll = E.rollSynth(r, s, world, rng);
  const lost = roll.outcome === 'fail' ? E.rollLoss(r, rng) : [];
  const ups = E.rollSkillUps(r, s, world, roll.outcome, rng);
  const [item, qty] = E.resultOf(r, roll.outcome);
  const offer = E.offerOf(r.ingredients[0], world);
  cases.push({ recipe: r.id, skill, rank, world, numbers: numbers.slice(0, i), success, hq, tier, outcome: roll.outcome, failCraft: roll.failCraft, lost,
    ups: ups.map((u) => [u.craft, u.amount]), after: s.skill, item, qty, skillOk: E.skillOk(r, s), offer: offer ? [offer.source, offer.price] : null });
}
const tally = {};
cases.forEach((c) => { tally[c.outcome] = (tally[c.outcome] || 0) + 1; });
fs.writeFileSync(process.argv[2], JSON.stringify({ about: 'Made by the XIFO app\'s scripts/make-crafting-vectors.js from src/crafting/engine.ts.', cases }));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${cases.length} cases`, tally, 'with skill-ups:', cases.filter((c) => c.ups.length).length, 'specialization:', cases.filter((c) => c.ups.some((u) => u[1] < 0)).length);
