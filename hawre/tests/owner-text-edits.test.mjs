import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { recordOwnerTextEdits, verifyOwnerTextBank } from '../scripts/owner-text-edits.mjs';

test('owner wording edits require recording, preserve question identity, rebuild public text, and survive repeat recording', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hawre-text-edits-'));
  const root = pathToFileURL(dir + '/');
  const project = new URL('../', import.meta.url);
  try {
    for (const name of ['content', 'scripts']) cpSync(new URL(name, project), new URL(name, root), { recursive: true });
    cpSync(new URL('public', project), new URL('public', root), { recursive: true });
    const path = new URL('content/questions.ckb.json', root);
    const original = readFileSync(new URL('content/imports/2026-10-13-user-selected.md', root), 'utf8');
    const bank = JSON.parse(readFileSync(path, 'utf8'));
    const identities = bank.questions.map(q => [q.id, ...q.options.map(o => o.id)]);
    bank.questions[0].prompt += '؟';
    bank.questions[0].friend_prompt += '؟';
    bank.questions[0].options[0].text += ' تاقیکردنەوە';
    writeFileSync(path, JSON.stringify(bank, null, 2));
    assert.throws(() => verifyOwnerTextBank(root), /unrecorded/);
    const recorded = recordOwnerTextEdits(root);
    assert.equal(recorded.changed, true);
    const after = verifyOwnerTextBank(root).bank;
    assert.deepEqual(after.questions.map(q => [q.id, ...q.options.map(o => o.id)]), identities);
    assert.equal(readFileSync(new URL('content/imports/2026-10-13-user-selected.md', root), 'utf8'), original);
    assert.ok(readFileSync(new URL('public/questions.mjs', root), 'utf8').includes(bank.questions[0].options[0].text));
    assert.equal(recordOwnerTextEdits(root).changed, false);
    assert.equal(verifyOwnerTextBank(root).bank.content_version, recorded.contentVersion);
    const imported = spawnSync(process.execPath, [fileURLToPath(new URL('scripts/import-approved-bank.mjs', root))], { encoding: 'utf8' });
    assert.equal(imported.status, 0, imported.stderr);
    assert.equal(verifyOwnerTextBank(root).bank.questions[0].prompt, bank.questions[0].prompt);
    after.questions[0].options[0].id = 'z';
    writeFileSync(path, JSON.stringify(after, null, 2));
    assert.throws(() => recordOwnerTextEdits(root), /IDs/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a spelling correction cannot remove the friend name placeholder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hawre-invalid-text-'));
  const root = pathToFileURL(dir + '/');
  const project = new URL('../', import.meta.url);
  try {
    for (const name of ['content', 'scripts']) cpSync(new URL(name, project), new URL(name, root), { recursive: true });
    const path = new URL('content/questions.ckb.json', root);
    const bank = JSON.parse(readFileSync(path, 'utf8'));
    const before = readFileSync(new URL('content/owner-text-edits.json', root), 'utf8');
    bank.questions[0].friend_prompt = bank.questions[0].friend_prompt.replace('{name}', 'هاوڕێ');
    writeFileSync(path, JSON.stringify(bank));
    assert.throws(() => recordOwnerTextEdits(root), /placeholder/);
    assert.equal(readFileSync(new URL('content/owner-text-edits.json', root), 'utf8'), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
