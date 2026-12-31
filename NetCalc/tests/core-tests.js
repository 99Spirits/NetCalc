/* NetCalc 1.0 core regression tests. Run: node tests/core-tests.js */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const context = { window: {} };
vm.createContext(context);
for (const file of ['js/ipv4.js', 'js/subnet.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
}
const I = context.window.IPV4;
const S = context.window.SUBNET;
const tests = [
  ['CIDR network for 192.168.1.75/26', () => I.intToIp(I.parseCIDR('192.168.1.75/26').network) === '192.168.1.64'],
  ['CIDR broadcast for /26', () => I.intToIp(I.parseCIDR('192.168.1.75/26').broadcast) === '192.168.1.127'],
  ['Dotted mask for /26', () => I.intToIp(I.cidrToMask(26)) === '255.255.255.192'],
  ['Usable hosts for /26', () => I.hostCount(26) === 62],
  ['/31 point-to-point host count', () => I.hostCount(31) === 2],
  ['/32 single-address host count', () => I.hostCount(32) === 1],
  ['Binary conversion pads every octet to 8 bits', () => I.binaryIP('10.0.0.1') === '00001010.00000000.00000000.00000001'],
  ['Rejects non-contiguous subnet masks', () => { try { I.dottedMaskToPrefix('255.0.255.0'); return false; } catch (_) { return true; } }],
  ['FLSM /24 to /26 creates four subnets', () => S.subnetRows('192.168.1.0/24', 26).count === 4],
  ['FLSM first subnet range is correct', () => { const r = S.subnetRows('192.168.1.0/24', 26).rows[0]; return r.network === '192.168.1.0' && r.first === '192.168.1.1' && r.last === '192.168.1.62' && r.broadcast === '192.168.1.63'; }],
  ['VLSM sizes 100, 50, 25, 10 hosts correctly', () => S.vlsmAllocate('192.168.20.0/24', [100, 50, 25, 10]).rows.map(x => x.prefix).join(',') === '25,26,27,28'],
  ['VLSM allocates largest requirement first', () => S.vlsmAllocate('192.168.20.0/24', [10, 100, 25]).rows[0].hosts === 100],
  ['Detects overlapping networks', () => S.overlap('10.0.0.0/24', '10.0.0.128/25') === true],
  ['Detects non-overlapping networks', () => S.overlap('10.0.0.0/24', '10.0.1.0/24') === false],
  ['Aggregates two contiguous /24 networks to /23', () => S.summarizeCIDR(['192.168.0.0/24', '192.168.1.0/24']).prefix === 23],
  ['Rejects invalid IPv4 octets', () => { try { I.ipToInt('192.168.1.256'); return false; } catch (_) { return true; } }]
];
let failed = 0;
for (const [name, test] of tests) {
  let ok = false;
  try { ok = Boolean(test()); } catch (error) { process.stdout.write(`ERROR ${name}: ${error.message}\n`); }
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${name}\n`);
  if (!ok) failed++;
}
process.stdout.write(`\n${tests.length - failed}/${tests.length} tests passed.\n`);
if (failed) process.exitCode = 1;
