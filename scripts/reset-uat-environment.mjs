import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { RayfinServerClient } from '@microsoft/rayfin-client';

const DEFAULT_REPORT = 'UAT-Environment-Reset-Report.md';
const deletionOrder = [
  { name: 'StatusHistory', label: 'StatusHistory' },
  { name: 'InitiativeAssignment', label: 'InitiativeAssignment' },
  { name: 'Dependency', label: 'Dependency' },
  { name: 'MonthlyUpdate', label: 'MonthlyUpdate' },
  { name: 'StageHistory', label: 'StageHistory' },
  { name: 'Initiative', label: 'Initiative' },
];
const protectedEntities = ['UserRole', 'EmployeeRole', 'UserRoleChangeHistory'];

function parseArguments(argumentsList) {
  const options = { mode: 'dry-run', report: DEFAULT_REPORT };
  for (const argument of argumentsList) {
    if (argument === '--dry-run') options.mode = 'dry-run';
    else if (argument === '--execute') options.mode = 'execute';
    else if (argument.startsWith('--report=')) options.report = argument.slice('--report='.length);
    else if (argument === '--help') {
      console.log('Usage: node scripts/reset-uat-environment.mjs [--dry-run|--execute] [--report=FILE]');
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }
  return options;
}

function requiredEnvironment(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

function decodeTokenClaims(token) {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) throw new Error('RAYFIN_ACCESS_TOKEN must be a JWT with a claims payload.');
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    throw new Error('RAYFIN_ACCESS_TOKEN contains an invalid claims payload.');
  }
}

function validateAdministratorToken(token) {
  const claims = decodeTokenClaims(token);
  if (typeof claims.sub !== 'string' || !claims.sub.trim()) throw new Error('RAYFIN_ACCESS_TOKEN is missing the subject claim.');
  if (typeof claims.exp !== 'number' || claims.exp <= Math.floor(Date.now() / 1000)) throw new Error('RAYFIN_ACCESS_TOKEN is expired or has no valid expiration.');
  const adminGroupId = requiredEnvironment('RAYFIN_PORTFOLIO_ADMIN_GROUP_ID').toLowerCase();
  const groups = Array.isArray(claims.groups) ? claims.groups : [];
  if (!groups.some((group) => typeof group === 'string' && group.toLowerCase() === adminGroupId)) {
    throw new Error('RAYFIN_ACCESS_TOKEN does not contain RAYFIN_PORTFOLIO_ADMIN_GROUP_ID.');
  }
  return { principalId: claims.sub, displayName: claims.name ?? claims.preferred_username ?? claims.sub };
}

function createClient(accessToken) {
  return new RayfinServerClient({
    baseUrl: requiredEnvironment('RAYFIN_PUBLIC_API_URL'),
    publishableKey: requiredEnvironment('RAYFIN_PUBLIC_PUBLISHABLE_KEY'),
    accessToken,
  });
}

async function findRecords(client, entityName) {
  return client.data[entityName]
    .select(['id'])
    .first(10000)
    .execute();
}

function createReport(summary) {
  const rows = deletionOrder.map(({ label }) => {
    const result = summary.entities[label];
    return `| ${label} | ${result.found} | ${result.deleted} | ${result.errors.length} |`;
  });
  const errors = Object.entries(summary.entities).flatMap(([entity, result]) => result.errors.map((error) => `- ${entity}: ${error}`));
  return [
    '# UAT Environment Reset Report',
    '',
    `- Mode: **${summary.mode}**`,
    `- Generated: ${summary.generatedAt}`,
    `- Operator: ${summary.operator?.displayName ?? 'unknown'}`,
    `- Records found: **${summary.recordsFound}**`,
    `- Records deleted: **${summary.recordsDeleted}**`,
    `- Errors: **${summary.errors.length}**`,
    '',
    '## Entity Summary',
    '',
    '| Entity | Records Found | Records Deleted | Errors |',
    '| --- | ---: | ---: | ---: |',
    ...rows,
    '',
    '## Deletion Order',
    '',
    deletionOrder.map(({ label }, index) => `${index + 1}. ${label}`).join('\n'),
    '',
    '## Protected Entities',
    '',
    protectedEntities.map((entity) => `- ${entity}: not queried for deletion and not modified`).join('\n'),
    '',
    '## Errors',
    '',
    errors.length ? errors.join('\n') : '- None',
    '',
    '## Post-Reset Confirmation',
    '',
    '- Re-run `--dry-run` and confirm all six resettable entity counts are zero.',
    '- Confirm `UserRole`, `EmployeeRole`, and `UserRoleChangeHistory` remain present and unchanged.',
    '- Confirm the application dashboard contains no Initiative records before importing Projects_Core.',
    '',
  ].join('\n');
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const accessToken = requiredEnvironment('RAYFIN_ACCESS_TOKEN');
  const operator = validateAdministratorToken(accessToken);
  const client = createClient(accessToken);
  const reportPath = resolve(options.report);
  const summary = {
    mode: options.mode,
    generatedAt: new Date().toISOString(),
    operator,
    recordsFound: 0,
    recordsDeleted: 0,
    errors: [],
    entities: Object.fromEntries(deletionOrder.map(({ label }) => [label, { found: 0, deleted: 0, errors: [] }])),
  };

  for (const { name, label } of deletionOrder) {
    try {
      const records = await findRecords(client, name);
      summary.entities[label].found = records.length;
      summary.recordsFound += records.length;
      if (options.mode === 'execute') {
        for (const record of records) {
          try {
            await client.data[name].delete({ id: record.id });
            summary.entities[label].deleted += 1;
            summary.recordsDeleted += 1;
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            summary.entities[label].errors.push(`${record.id}: ${message}`);
            summary.errors.push(`${label} ${record.id}: ${message}`);
          }
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      summary.entities[label].errors.push(message);
      summary.errors.push(`${label}: ${message}`);
    }
  }

  await mkdir(resolve(reportPath, '..'), { recursive: true });
  await writeFile(reportPath, createReport(summary));
  console.log(createReport(summary));
  if (summary.errors.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`UAT reset aborted: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});