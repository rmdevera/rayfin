import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const initiativeRecordId = '11111111-1111-4111-8111-111111111111';
const ownerPrincipalId = '22222222-2222-4222-8222-222222222222';
const adminPrincipalId = '66666666-6666-4666-8666-666666666666';
const unassignedOwnerPrincipalId = '77777777-7777-4777-8777-777777777777';
const viewerPrincipalId = '99999999-9999-4999-8999-999999999999';
const groupIds = {
  users: '33333333-3333-4333-8333-333333333333',
  administrators: '44444444-4444-4444-8444-444444444444',
  owners: '88888888-8888-4888-8888-888888888888',
  viewers: '55555555-5555-4555-8555-555555555555',
};

process.env.RAYFIN_ENTRA_ISSUER = 'https://issuer.example.test';
process.env.RAYFIN_ENTRA_AUDIENCE = 'rayfin-test';
process.env.RAYFIN_ENTRA_GROUP_CLAIM_VALUES = JSON.stringify({
  'SG-PC-Rayfin-Users': [groupIds.users],
  'SG-PC-Rayfin-Portfolio-Administrators': [groupIds.administrators],
  'SG-PC-Rayfin-Initiative-Owners': [groupIds.owners],
  'SG-PC-Rayfin-Viewers': [groupIds.viewers],
});
process.env.RAYFIN_INITIATIVE_OWNERSHIP_MAP = JSON.stringify({
  [initiativeRecordId]: [ownerPrincipalId],
});

const { changeInitiativeStatus, updateInitiative } = await import('../dist/src/function_app.js');

function accessToken(principalId, groups) {
  const payload = {
    iss: process.env.RAYFIN_ENTRA_ISSUER,
    aud: process.env.RAYFIN_ENTRA_AUDIENCE,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: principalId,
    name: 'Test Owner',
    preferred_username: 'owner@example.test',
    groups,
  };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.`;
}

function initiative(status = 'Backlog') {
  return {
    id: initiativeRecordId,
    initiativeId: 'PRJ-001',
    initiativeName: 'Test Initiative',
    status,
    type: 'Change Initiative',
    currentStage: 'Explore',
    changeScale: 'Small',
    serviceCategory: 'Manage Workforce Capacity',
    pcCategory: 'P&C Change',
    theme: 'Clear, Connected & Effective Services',
    peopleOutcome: 'Improved Workforce Capability',
    businessOwner: 'Test Owner',
    lead: 'Test Lead',
    description: 'Description',
    problemOpportunity: 'Problem',
    changeDescription: 'Change',
    expectedBenefits: 'Benefits',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    createdBy: ownerPrincipalId,
    updatedBy: ownerPrincipalId,
  };
}

function context(current, principalId = ownerPrincipalId, groups = [groupIds.users, groupIds.owners]) {
  const calls = { update: [], create: [] };
  const updated = { ...current };
  return {
    context: {
      accessToken: accessToken(principalId, groups),
      getDataClient: () => ({
        Initiative: {
          findById: async () => current,
          update: async (key, data) => {
            calls.update.push({ key, data });
            Object.assign(updated, data);
            return updated;
          },
        },
        StatusHistory: {
          create: async (data) => {
            calls.create.push(data);
            return { id: 'status-history-1', ...data };
          },
        },
      }),
    },
    calls,
    updated,
  };
}

test('no-op status change performs no writes', async () => {
  const fixture = context(initiative('Active'));
  const result = await changeInitiativeStatus(
    { initiativeRecordId, newStatus: 'Active' },
    fixture.context,
  );

  assert.equal(result.noOp, true);
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});

test('valid Backlog to Active transition appends one complete history row', async () => {
  const fixture = context(initiative('Backlog'));
  const result = await changeInitiativeStatus(
    { initiativeRecordId, newStatus: 'Active', reason: 'Work started', notes: 'Approved' },
    fixture.context,
  );

  assert.equal(result.noOp, false);
  assert.equal(fixture.updated.status, 'Active');
  assert.equal(fixture.calls.update.length, 1);
  assert.equal(fixture.calls.create.length, 1);
  assert.deepEqual(fixture.calls.create[0], {
    initiative_id: initiativeRecordId,
    oldStatus: 'Backlog',
    newStatus: 'Active',
    changedAt: fixture.calls.update[0].data.updatedAt,
    changedByObjectId: ownerPrincipalId,
    changedByDisplayName: 'Test Owner',
    changedByUPN: 'owner@example.test',
    reason: 'Work started',
    notes: 'Approved',
  });
});

test('authorized Initiative Owner can transition an assigned Initiative', async () => {
  const fixture = context(initiative('Backlog'), ownerPrincipalId);
  const result = await changeInitiativeStatus(
    { initiativeRecordId, newStatus: 'Active' },
    fixture.context,
  );

  assert.equal(result.valid, true);
  assert.equal(fixture.updated.status, 'Active');
});

test('Portfolio Administrator can transition an unassigned Initiative', async () => {
  const fixture = context(
    initiative('Backlog'),
    adminPrincipalId,
    [groupIds.users, groupIds.administrators],
  );
  const result = await changeInitiativeStatus(
    { initiativeRecordId, newStatus: 'Active' },
    fixture.context,
  );

  assert.equal(result.valid, true);
  assert.equal(fixture.updated.status, 'Active');
});

test('Initiative Owner cannot transition an unassigned Initiative', async () => {
  const fixture = context(
    initiative('Backlog'),
    unassignedOwnerPrincipalId,
    [groupIds.users, groupIds.owners],
  );

  await assert.rejects(
    changeInitiativeStatus({ initiativeRecordId, newStatus: 'Active' }, fixture.context),
    /Update is not permitted for Initiative/,
  );
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});

test('unauthorized Viewer cannot transition an Initiative', async () => {
  const fixture = context(
    initiative('Backlog'),
    viewerPrincipalId,
    [groupIds.users, groupIds.viewers],
  );

  await assert.rejects(
    changeInitiativeStatus({ initiativeRecordId, newStatus: 'Active' }, fixture.context),
    /Update is not permitted for Initiative/,
  );
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});

test('invalid status value is rejected before mutation', async () => {
  const fixture = context(initiative('Backlog'));

  await assert.rejects(
    changeInitiativeStatus({ initiativeRecordId, newStatus: 'Invalid' }, fixture.context),
    /newStatus must be a valid Initiative status/,
  );
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});

test('StatusHistory is append-only and has no direct mutation workflow', async () => {
  const entitySource = await readFile(new URL('../../data/entities.ts', import.meta.url), 'utf8');
  const functionSource = await readFile(new URL('../src/function_app.ts', import.meta.url), 'utf8');

  assert.match(entitySource, /@authenticated\('read'\)\s+export class Initiative/);
  assert.match(entitySource, /@authenticated\('read'\)\s+export class StatusHistory/);
  assert.doesNotMatch(functionSource, /StatusHistory\.(update|delete)\s*\(/);
});

test('direct Initiative status updates are rejected by the entity permission boundary', async () => {
  const entitySource = await readFile(new URL('../../data/entities.ts', import.meta.url), 'utf8');
  const initiativeBlock = entitySource.match(/@entity\(\)\s+@authenticated\('read'\)\s+export class Initiative[\s\S]*?\n}\n\n@entity/);

  assert.ok(initiativeBlock);
  assert.doesNotMatch(initiativeBlock[0], /@authenticated\('\*'\)/);
});

test('generic updateInitiative cannot change status', async () => {
  const fixture = context(initiative('Backlog'));

  await assert.rejects(
    updateInitiative({ initiativeRecordId, status: 'Active' }, fixture.context),
    /Initiative status changes must use changeInitiativeStatus/,
  );
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});
