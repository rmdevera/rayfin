import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const initiativeRecordId = '11111111-1111-4111-8111-111111111111';
const ownerPrincipalId = '22222222-2222-4222-8222-222222222222';
const adminPrincipalId = '66666666-6666-4666-8666-666666666666';
const unassignedOwnerPrincipalId = '77777777-7777-4777-8777-777777777777';
const viewerPrincipalId = '99999999-9999-4999-8999-999999999999';
const emails = {
  owner: 'owner@example.test',
  admin: 'admin@example.test',
  viewer: 'viewer@example.test',
  inactive: 'inactive@example.test',
  missing: 'missing@example.test',
};

process.env.RAYFIN_ENTRA_ISSUER = 'https://issuer.example.test';
process.env.RAYFIN_ENTRA_AUDIENCE = 'rayfin-test';
const { bootstrapAdministrator, changeInitiativeStatus, getBootstrapStatus, temporaryRepairAdministrator, updateInitiative } = await import('../dist/src/function_app.js');

function accessToken(principalId, email, authorization = {
  issuer: process.env.RAYFIN_ENTRA_ISSUER,
  audience: process.env.RAYFIN_ENTRA_AUDIENCE,
}) {
  const payload = {
    iss: authorization.issuer,
    aud: authorization.audience,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: principalId,
    name: 'Test Owner',
    preferred_username: email,
    email,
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

function context(
  current,
  principalId = ownerPrincipalId,
  email = emails.owner,
  roles = [{ email, role: 'Initiative Owner', active: true }],
  assignments = [{ initiative_id: initiativeRecordId, email, active: true, assignmentRole: 'Owner' }],
) {
  const calls = { update: [], create: [] };
  const updated = { ...current };
  return {
    context: {
      accessToken: accessToken(principalId, email),
      getDataClient: () => ({
        UserRole: {
          select: () => ({ first: () => ({ execute: async () => roles }) }),
          where: () => ({ execute: async () => roles }),
        },
        InitiativeAssignment: {
          where: () => ({ first: () => ({ execute: async () => assignments }) }),
        },
        Initiative: {
          findById: async () => current,
          select: () => ({
            where: () => ({
              first: () => ({ execute: async () => [current] }),
            }),
          }),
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

function bootstrapContext(existingAdministrators = [], secrets, authorization) {
  const created = [];
  const markers = [];
  return {
    context: {
      accessToken: accessToken('fc10cf82-a7ab-4472-9225-483fef779c61', 'raymond.devera@corrections.govt.nz', authorization),
      Secrets: secrets,
      getDataClient: () => ({
        AuthorizationBootstrap: {
          create: async (data) => {
            if (markers.length > 0) throw new Error('unique constraint');
            const record = { id: 'bootstrap-marker-1', ...data };
            markers.push(record);
            return record;
          },
        },
        UserRole: {
          where: () => ({
            first: () => ({ execute: async () => existingAdministrators }),
          }),
          create: async (data) => {
            const record = { id: 'bootstrap-role-1', ...data };
            created.push(record);
            return record;
          },
        },
      }),
    },
    created,
    markers,
  };
}

function bootstrapStatusContext() {
  const marker = {
    id: 'bootstrap-marker-1',
    key: 'initial-portfolio-administrator',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    createdBy: 'bootstrap-principal',
    updatedBy: 'bootstrap-principal',
  };
  const unrelatedMarker = { ...marker, id: 'bootstrap-marker-2', key: 'other-bootstrap' };
  const role = {
    id: 'bootstrap-role-1',
    email: 'raymond.devera@corrections.govt.nz',
    role: 'Portfolio Administrator',
    active: true,
    principalId: 'bootstrap-principal',
    displayName: 'Raymond Devera',
    createdAt: marker.createdAt,
    updatedAt: marker.updatedAt,
    createdBy: 'bootstrap-principal',
    updatedBy: 'bootstrap-principal',
  };
  return {
    context: {
      getDataClient: () => ({
        AuthorizationBootstrap: {
          where: (filter) => ({ execute: async () => filter.key ? [marker] : [marker, unrelatedMarker] }),
        },
        UserRole: {
          where: (filter) => ({
            execute: async () => filter.email ? [role] : [role],
          }),
        },
      }),
    },
  };
}

test('bootstrapAdministrator creates the first Portfolio Administrator with audit fields', async () => {
  const fixture = bootstrapContext();
  const result = await bootstrapAdministrator({}, fixture.context);

  assert.equal(result.valid, true);
  assert.equal(fixture.created.length, 1);
  assert.deepEqual(fixture.created[0], {
    id: 'bootstrap-role-1',
    email: 'raymond.devera@corrections.govt.nz',
    role: 'Portfolio Administrator',
    active: true,
    principalId: 'fc10cf82-a7ab-4472-9225-483fef779c61',
    displayName: 'Test Owner',
    createdAt: fixture.created[0].createdAt,
    updatedAt: fixture.created[0].updatedAt,
    createdBy: 'fc10cf82-a7ab-4472-9225-483fef779c61',
    updatedBy: 'fc10cf82-a7ab-4472-9225-483fef779c61',
  });
  assert.equal(fixture.created[0].createdAt, fixture.created[0].updatedAt);
});

test('bootstrapAdministrator prefers Rayfin secrets over environment configuration', async () => {
  const originalIssuer = process.env.RAYFIN_ENTRA_ISSUER;
  const originalAudience = process.env.RAYFIN_ENTRA_AUDIENCE;
  const authorization = {
    issuer: 'https://context-issuer.example.test',
    audience: 'context-audience',
  };
  process.env.RAYFIN_ENTRA_ISSUER = 'https://environment-issuer.example.test';
  process.env.RAYFIN_ENTRA_AUDIENCE = 'environment-audience';
  try {
    const fixture = bootstrapContext([], {
      RAYFIN_ENTRA_ISSUER: authorization.issuer,
      RAYFIN_ENTRA_AUDIENCE: authorization.audience,
    }, authorization);
    const result = await bootstrapAdministrator({}, fixture.context);

    assert.equal(result.valid, true);
  } finally {
    process.env.RAYFIN_ENTRA_ISSUER = originalIssuer;
    process.env.RAYFIN_ENTRA_AUDIENCE = originalAudience;
  }
});

test('bootstrapAdministrator rejects a second execution when an active administrator exists', async () => {
  const fixture = bootstrapContext([{ id: 'existing-admin', role: 'Portfolio Administrator', active: true }]);

  await assert.rejects(
    bootstrapAdministrator({}, fixture.context),
    /Bootstrap is already complete because an active Portfolio Administrator exists/,
  );
  assert.equal(fixture.created.length, 0);
});

test('bootstrapAdministrator rejects a concurrent or previously claimed bootstrap marker', async () => {
  const fixture = bootstrapContext();
  fixture.markers.push({ id: 'existing-marker' });

  await assert.rejects(
    bootstrapAdministrator({}, fixture.context),
    /Bootstrap is already in progress or has already completed/,
  );
  assert.equal(fixture.created.length, 0);
});

test('temporaryRepairAdministrator creates the administrator without a bootstrap marker', async () => {
  const fixture = bootstrapContext();
  const result = await temporaryRepairAdministrator({}, fixture.context);

  assert.equal(result.valid, true);
  assert.equal(fixture.markers.length, 0);
  assert.equal(fixture.created.length, 1);
  assert.deepEqual(fixture.created[0], {
    id: 'bootstrap-role-1',
    email: 'raymond.devera@corrections.govt.nz',
    role: 'Portfolio Administrator',
    active: true,
    principalId: 'fc10cf82-a7ab-4472-9225-483fef779c61',
    displayName: 'Test Owner',
    createdAt: fixture.created[0].createdAt,
    updatedAt: fixture.created[0].updatedAt,
    createdBy: 'fc10cf82-a7ab-4472-9225-483fef779c61',
    updatedBy: 'fc10cf82-a7ab-4472-9225-483fef779c61',
  });
});

test('temporaryRepairAdministrator refuses an existing active administrator', async () => {
  const fixture = bootstrapContext([{ id: 'existing-admin', role: 'Portfolio Administrator', active: true }]);

  await assert.rejects(
    temporaryRepairAdministrator({}, fixture.context),
    /Temporary administrator repair refused because an active Portfolio Administrator exists/,
  );
  assert.equal(fixture.created.length, 0);
  assert.equal(fixture.markers.length, 0);
});

test('temporaryRepairAdministrator uses the Raymond email allowlist', async () => {
  const fixture = bootstrapContext();
  fixture.context.accessToken = accessToken('other-principal', 'other@example.test');

  await assert.rejects(
    temporaryRepairAdministrator({}, fixture.context),
    /Temporary administrator repair is restricted to the approved administrator email/,
  );
  assert.equal(fixture.created.length, 0);
  assert.equal(fixture.markers.length, 0);
});

test('getBootstrapStatus reads bootstrap state without mutation operations', async () => {
  const fixture = bootstrapStatusContext();
  const result = await getBootstrapStatus({}, fixture.context);

  assert.equal(result.authorizationBootstrapCount, 2);
  assert.equal(result.authorizationBootstrapRecords[0].key, 'initial-portfolio-administrator');
  assert.equal(result.raymondUserRoleRecords[0].email, 'raymond.devera@corrections.govt.nz');
  assert.equal(result.activePortfolioAdministratorCount, 1);
  assert.equal('create' in fixture.context.getDataClient().AuthorizationBootstrap, false);
  assert.equal('create' in fixture.context.getDataClient().UserRole, false);
});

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
    emails.admin,
    [{ email: emails.admin, role: 'Portfolio Administrator', active: true }],
    [],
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
    emails.owner,
    [{ email: emails.owner, role: 'Initiative Owner', active: true }],
    [],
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
    emails.viewer,
    [{ email: emails.viewer, role: 'Viewer', active: true }],
    [],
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

test('active Viewer is resolved but cannot update an Initiative', async () => {
  const fixture = context(
    initiative(),
    viewerPrincipalId,
    emails.viewer,
    [{ email: emails.viewer, role: 'Viewer', active: true }],
    [],
  );

  await assert.rejects(updateInitiative({ initiativeRecordId, initiativeName: 'New' }, fixture.context), /Update is not permitted for Initiative/);
});

test('Portfolio Administrator can edit an Initiative through the update Function', async () => {
  const fixture = context(
    initiative(),
    adminPrincipalId,
    emails.admin,
    [{ email: emails.admin, role: 'Portfolio Administrator', active: true }],
    [],
  );

  const result = await updateInitiative({ initiativeRecordId, initiativeName: 'Admin edit' }, fixture.context);

  assert.equal(result.initiativeName, 'Admin edit');
  assert.equal(fixture.calls.update.length, 1);
  assert.deepEqual(fixture.calls.update[0].data, {
    initiativeName: 'Admin edit',
    serviceCategory: 'Manage Workforce Capacity',
    pcCategory: 'P&C Change',
    theme: 'Clear, Connected & Effective Services',
    peopleOutcome: 'Improved Workforce Capability',
    updatedAt: fixture.calls.update[0].data.updatedAt,
    updatedBy: emails.admin,
  });
});

test('assigned Initiative Owner can edit an Initiative', async () => {
  const fixture = context(initiative());

  const result = await updateInitiative({ initiativeRecordId, lead: 'Updated Lead' }, fixture.context);

  assert.equal(result.lead, 'Updated Lead');
  assert.equal(fixture.calls.update.length, 1);
});

test('unassigned Initiative Owner is denied an Initiative edit', async () => {
  const fixture = context(
    initiative(),
    unassignedOwnerPrincipalId,
    emails.owner,
    [{ email: emails.owner, role: 'Initiative Owner', active: true }],
    [],
  );

  await assert.rejects(
    updateInitiative({ initiativeRecordId, initiativeName: 'Denied edit' }, fixture.context),
    /Update is not permitted for Initiative/,
  );
  assert.equal(fixture.calls.update.length, 0);
});

test('immutable Initiative fields are rejected before mutation', async () => {
  for (const field of ['id', 'initiativeId', 'createdAt', 'createdBy', 'status']) {
    const fixture = context(initiative());
    await assert.rejects(
      updateInitiative({ initiativeRecordId, initiativeName: 'Tampered', [field]: 'tampered' }, fixture.context),
      new RegExp(`VALIDATION_IMMUTABLE:${field}`),
    );
    assert.equal(fixture.calls.update.length, 0);
  }
});

test('invalid classification is rejected by shared Initiative validation', async () => {
  const fixture = context(initiative());

  await assert.rejects(
    updateInitiative({ initiativeRecordId, serviceCategory: 'Unapproved classification' }, fixture.context),
    /VALIDATION_CLASSIFICATION:serviceCategory/,
  );
  assert.equal(fixture.calls.update.length, 0);
});

test('invalid enum is rejected by shared Initiative validation', async () => {
  const fixture = context(initiative());

  await assert.rejects(
    updateInitiative({ initiativeRecordId, type: 'Invalid type' }, fixture.context),
    /VALIDATION_ENUM:type/,
  );
  assert.equal(fixture.calls.update.length, 0);
});

test('invalid dates are rejected by shared Initiative validation', async () => {
  const invalidDateFixture = context(initiative());
  await assert.rejects(
    updateInitiative({ initiativeRecordId, commissionedDate: 'not-a-date' }, invalidDateFixture.context),
    /VALIDATION_DATE:commissionedDate/,
  );
  assert.equal(invalidDateFixture.calls.update.length, 0);

  const invalidOrderFixture = context(initiative());
  await assert.rejects(
    updateInitiative({ initiativeRecordId, commissionedDate: '2026-03-01', closureDate: '2026-02-01' }, invalidOrderFixture.context),
    /VALIDATION_DATE_ORDER:closureDate/,
  );
  assert.equal(invalidOrderFixture.calls.update.length, 0);
});

test('inactive role is denied even when the email has an assignment', async () => {
  const fixture = context(
    initiative('Backlog'),
    ownerPrincipalId,
    emails.inactive,
    [{ email: emails.inactive, role: 'Initiative Owner', active: false }],
    [{ initiative_id: initiativeRecordId, email: emails.inactive, active: true, assignmentRole: 'Owner' }],
  );

  await assert.rejects(
    changeInitiativeStatus({ initiativeRecordId, newStatus: 'Active' }, fixture.context),
    /No active application role is assigned/,
  );
});

test('missing role is denied even when the email has an assignment', async () => {
  const fixture = context(
    initiative('Backlog'),
    ownerPrincipalId,
    emails.missing,
    [],
    [{ initiative_id: initiativeRecordId, email: emails.missing, active: true, assignmentRole: 'Owner' }],
  );

  await assert.rejects(
    changeInitiativeStatus({ initiativeRecordId, newStatus: 'Active' }, fixture.context),
    /No active application role is assigned/,
  );
});

test('Initiative and StatusHistory keep direct mutation permissions restricted', async () => {
  const entitySource = await readFile(new URL('../../data/entities.ts', import.meta.url), 'utf8');
  const functionSource = await readFile(new URL('../src/function_app.ts', import.meta.url), 'utf8');

  assert.match(entitySource, /@authenticated\(\['create', 'read', 'update'\]\)\s+export class Initiative/);
  assert.match(entitySource, /@authenticated\(\['create', 'read'\]\)\s+export class StatusHistory/);
  assert.match(functionSource, /'deleteInitiative'/);
  assert.match(functionSource, /StatusHistory\.delete\s*\(/);
});

test('Initiative permission does not expose delete', async () => {
  const entitySource = await readFile(new URL('../../data/entities.ts', import.meta.url), 'utf8');
  const initiativeBlock = entitySource.match(/@entity\(\)\s+@authenticated\(\['create', 'read', 'update'\]\)\s+export class Initiative[\s\S]*?\n}\n\n@entity/);

  assert.ok(initiativeBlock);
  assert.doesNotMatch(initiativeBlock[0], /delete/);
});

test('generic updateInitiative cannot change status', async () => {
  const fixture = context(initiative('Backlog'));

  await assert.rejects(
    updateInitiative({ initiativeRecordId, status: 'Active' }, fixture.context),
    /VALIDATION_IMMUTABLE:status/,
  );
  assert.equal(fixture.calls.update.length, 0);
  assert.equal(fixture.calls.create.length, 0);
});
