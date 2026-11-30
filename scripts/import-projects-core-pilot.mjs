import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import XLSX from 'xlsx';
import { RayfinServerClient } from '@microsoft/rayfin-client';

const PILOT_LIMIT = 10;
// Sorted ascending so the PRJ-910+ mapping is deterministic.
const UAT_PILOT_SOURCE_IDS = ['PRJ-001', 'PRJ-003', 'PRJ-005', 'PRJ-012', 'PRJ-014', 'PRJ-015', 'PRJ-017', 'PRJ-032', 'PRJ-070', 'PRJ-091'];
const UAT_ID_START = 910;
const UAT_NAME_PREFIX = '[UAT] ';
const reservedUatIdPattern = /^PRJ-9\d{2}$/u;
const DEFAULT_INPUT = 'PC_Workplan_Dataset.xlsx';
const DEFAULT_REPORT = 'Pilot-Import-Report.md';
const DEFAULT_MANIFEST = '.temp/projects-core-pilot-manifest.json';
const coreHeaders = [
  'ProjectID', 'ProjectName', 'Status', 'Type', 'Stage', 'ChangeScale',
  'CommissionedDate', 'ClosureDate', 'PCBusinessOwner', 'PCLead',
];
const enumValues = {
  status: ['Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed'],
  type: ['Change Initiative', 'Service Uplift'],
  currentStage: ['Explore', 'Design', 'Deliver', 'Closure'],
  changeScale: ['Small', 'Medium', 'Large'],
};
const classificationValues = {
  serviceCategory: [
    'Manage Workforce Capacity', 'Build Workforce Capability', 'Enable People Management',
    'Enable a Positive Workplace', 'Manage Pay and Recognition',
    'Enable and Assure the People System', 'Communications and Government Services',
  ],
  pcCategory: [
    'People Policies & Protocols Uplift', 'P&C Digital Enablement Modernisation',
    'People Data Uplift In corporate people services', 'P&C Change',
    'Management Information Reporting', 'Bargaining', 'Talent Management Service Enhancement',
    'I&D Service Review', 'Support Org Change and Org Change Uplift', 'TFR (Toal Fix REM)',
    'Updating Job Descriptions Is up to JDs a P&C Responsibility', 'Capability Uplift', 'Miscellaneous',
  ],
  theme: [
    'Clear, Connected & Effective Services', 'Fair, Equitable and Sustainable Employment Conditions',
    'Safe, Positive & Respectful Workplaces', 'Workforce, Mobility, Progression & Talent',
    'Capability & Leadership Development',
  ],
  peopleOutcome: [
    'Improved Workforce Capacity Resilience', 'Decreased Reliance on Overtime',
    'Increased Workforce Professionalism', 'Improved Workforce Capability',
    'Improved Employee Engagement', 'Improved NPS', 'Decrease in Staff Inappropriate Behavior',
  ],
};
const classificationVariants = {
  serviceCategory: { 'enable an positive workplace': 'Enable a Positive Workplace' },
  pcCategory: {},
  theme: {
    'clear, connected and effective p&c services': 'Clear, Connected & Effective Services',
    'fair, equitable and sustainable employment conditions.': 'Fair, Equitable and Sustainable Employment Conditions',
    'safe, positive and respectful workplaces': 'Safe, Positive & Respectful Workplaces',
    'workforce, mobility, progression and talent': 'Workforce, Mobility, Progression & Talent',
    'capability and leadership development': 'Capability & Leadership Development',
    'capability and leadership development (also teal)': 'Capability & Leadership Development',
  },
  peopleOutcome: {},
};
const expectedBenefitsPlaceholder = 'UAT pilot placeholder: expected benefits require business confirmation.';
const changeDescriptionPlaceholder = 'Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.';

function parseArguments(argumentsList) {
  const options = { mode: 'dry-run', uat: false, input: DEFAULT_INPUT, report: DEFAULT_REPORT, manifest: DEFAULT_MANIFEST };
  for (const argument of argumentsList) {
    if (argument === '--uat-pilot') options.uat = true;
    else if (argument === '--dry-run') options.mode = 'dry-run';
    else if (argument === '--import') options.mode = 'import';
    else if (argument === '--rollback') options.mode = 'rollback';
    else if (argument.startsWith('--input=')) options.input = argument.slice('--input='.length);
    else if (argument.startsWith('--report=')) options.report = argument.slice('--report='.length);
    else if (argument.startsWith('--manifest=')) options.manifest = argument.slice('--manifest='.length);
    else if (argument === '--help') {
      console.log('Usage: node scripts/import-projects-core-pilot.mjs [--dry-run|--import|--rollback] [--uat-pilot] [--input=FILE] [--report=FILE] [--manifest=FILE]');
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }
  return options;
}

function normalizeText(value) {
  return String(value ?? '').replace(/\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/\s+/gu, ' ').trim();
}

function normalizeLookup(value, fieldName) {
  const normalized = normalizeText(value).toLocaleLowerCase();
  const variant = classificationVariants[fieldName]?.[normalized];
  if (variant) return { value: variant, warning: `Normalized ${fieldName} variant "${value}" to "${variant}".` };
  const approved = classificationValues[fieldName]?.find((candidate) => candidate.toLocaleLowerCase() === normalized);
  return approved
    ? { value: approved }
    : { value: normalizeText(value), error: `${fieldName} is not an approved value: ${value || '<blank>'}.` };
}

function excelSerialToIso(value, fieldName) {
  if (value === undefined || value === null || normalizeText(value) === '') return undefined;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString().slice(0, 10);
  const serial = typeof value === 'number' ? value : Number(normalizeText(value));
  if (!Number.isFinite(serial) || serial <= 0) throw new Error(`${fieldName} must be a valid Excel date serial.`);
  return new Date(Date.UTC(1899, 11, 30) + serial * 86400000).toISOString().slice(0, 10);
}

function addJoin(map, key, value, sourceName, warnings) {
  if (!key) return;
  const existing = map.get(key);
  if (existing && JSON.stringify(existing) !== JSON.stringify(value)) {
    warnings.push(`${sourceName} has conflicting enrichment rows for ${key}.`);
    return;
  }
  map.set(key, value);
}

function buildEnrichment(workbook, warnings) {
  const descriptions = new Map();
  const alignments = new Map();
  const outcomes = new Map();
  const allFields = new Map();
  const rowsFor = (sheetName) => XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: null, raw: true }).slice(1);

  for (const row of rowsFor('Descriptions')) {
    addJoin(descriptions, normalizeText(row[4]), {
      description: row[1], problemOpportunity: row[2], changeDescription: row[3],
    }, 'Descriptions', warnings);
  }
  for (const row of rowsFor('Alignment_Categories')) {
    addJoin(alignments, normalizeText(row[4]), {
      serviceCategory: row[1], pcCategory: row[2], theme: row[3],
    }, 'Alignment_Categories', warnings);
  }
  for (const row of rowsFor('Outcomes_Metrics')) {
    const key = normalizeText(row[2]);
    const existing = outcomes.get(key);
    const outcome = normalizeText(row[1]);
    if (key && outcome && existing && existing !== outcome) warnings.push(`Outcomes_Metrics has multiple outcomes for ${key}.`);
    if (key && outcome && !existing) outcomes.set(key, outcome);
  }
  for (const row of rowsFor('Projects_AllFields')) {
    addJoin(allFields, normalizeText(row[0]), {
      serviceCategory: row[6], pcCategory: row[3], theme: row[5],
      description: row[8], problemOpportunity: row[9], changeDescription: row[10],
      peopleOutcome: row[21] || row[22],
    }, 'Projects_AllFields', warnings);
  }
  return { descriptions, alignments, outcomes, allFields };
}

function validateAndTransform(row, rowNumber, enrichment, uatInitiativeId) {
  const errors = [];
  const warnings = [];
  const read = (index) => row[index];
  const initiativeId = normalizeText(read(0));
  const initiativeName = normalizeText(read(1));
  const status = normalizeText(read(2));
  const type = normalizeText(read(3));
  const currentStage = normalizeText(read(4));
  const changeScale = normalizeText(read(5));
  const businessOwner = normalizeText(read(8));
  const lead = normalizeText(read(9));
  const alignment = enrichment.alignments.get(initiativeId) ?? {};
  const description = enrichment.descriptions.get(initiativeId) ?? {};
  const allFields = enrichment.allFields.get(initiativeId) ?? {};
  const peopleOutcome = enrichment.outcomes.get(initiativeId) ?? allFields.peopleOutcome;
  const classificationInput = {
    serviceCategory: alignment.serviceCategory ?? allFields.serviceCategory,
    pcCategory: alignment.pcCategory ?? allFields.pcCategory,
    theme: alignment.theme ?? allFields.theme,
    peopleOutcome,
  };
  const sourceChangeDescription = normalizeText(description.changeDescription ?? allFields.changeDescription);
  const changeDescriptionPlaceholderApplied = !sourceChangeDescription;
  const payload = {
    initiativeId, initiativeName, status, type, currentStage, changeScale,
    serviceCategory: '', pcCategory: '', theme: '', peopleOutcome: '',
    businessOwner, lead,
    description: normalizeText(description.description ?? allFields.description),
    problemOpportunity: normalizeText(description.problemOpportunity ?? allFields.problemOpportunity),
    changeDescription: sourceChangeDescription || changeDescriptionPlaceholder,
    expectedBenefits: expectedBenefitsPlaceholder,
  };
  if (uatInitiativeId) {
    payload.initiativeId = uatInitiativeId;
    payload.initiativeName = `${UAT_NAME_PREFIX}${initiativeName}`;
  }
  if (changeDescriptionPlaceholderApplied) {
    warnings.push(`changeDescription placeholder assigned for ${initiativeId}: ${changeDescriptionPlaceholder}`);
  }

  if (!initiativeId) errors.push('ProjectID is required.');
  else if (!/^PRJ-\d{3}$/u.test(initiativeId)) errors.push(`ProjectID must match PRJ-###: ${initiativeId}.`);
  if (uatInitiativeId) {
    if (!reservedUatIdPattern.test(payload.initiativeId)) errors.push(`UAT pilot mode only allows PRJ-9xx identifiers: ${payload.initiativeId}.`);
  } else if (reservedUatIdPattern.test(initiativeId)) {
    errors.push(`ProjectID ${initiativeId} is in the PRJ-900 to PRJ-999 range reserved for UAT pilot mode.`);
  }
  for (const [field, value] of Object.entries({ initiativeName: payload.initiativeName, businessOwner, lead })) {
    if (!value) errors.push(`${field} is required.`);
    if (value.length > 200) errors.push(`${field} exceeds 200 characters.`);
  }
  for (const [field, values] of Object.entries(enumValues)) {
    if (!values.includes(payload[field])) errors.push(`${field} is not an approved value: ${payload[field] || '<blank>'}.`);
  }
  for (const field of Object.keys(classificationValues)) {
    const result = normalizeLookup(classificationInput[field], field);
    payload[field] = result.value;
    if (result.warning) warnings.push(result.warning);
    if (result.error) errors.push(result.error);
  }
  for (const field of ['description', 'problemOpportunity', 'changeDescription', 'expectedBenefits']) {
    if (!payload[field]) errors.push(`${field} is required for the create contract.`);
    if (payload[field].length > 4000) errors.push(`${field} exceeds 4,000 characters.`);
  }
  if (payload.expectedBenefits === expectedBenefitsPlaceholder) warnings.push('expectedBenefits uses the explicit UAT placeholder and requires business confirmation.');

  try {
    payload.commissionedDate = excelSerialToIso(read(6), 'CommissionedDate');
    payload.closureDate = excelSerialToIso(read(7), 'ClosureDate');
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }
  if (payload.commissionedDate && payload.closureDate && payload.closureDate < payload.commissionedDate) {
    errors.push('ClosureDate must not be earlier than CommissionedDate.');
  }
  if (!payload.commissionedDate) warnings.push('CommissionedDate is blank.');
  if (!payload.closureDate) warnings.push('ClosureDate is blank.');
  if ((payload.status === 'Completed' || payload.status === 'Cancelled') && !payload.closureDate) {
    warnings.push(`${payload.status} record has no ClosureDate.`);
  }
  if (payload.status !== 'Completed' && payload.status !== 'Cancelled' && payload.closureDate) {
    warnings.push(`${payload.status} record has a ClosureDate.`);
  }
  if (payload.commissionedDate === undefined) delete payload.commissionedDate;
  if (payload.closureDate === undefined) delete payload.closureDate;
  return { rowNumber, initiativeId, ...(uatInitiativeId ? { uatInitiativeId } : {}), payload, errors, warnings, changeDescriptionPlaceholderApplied };
}

function loadRows(inputPath, uat) {
  const workbook = XLSX.readFile(inputPath, { cellDates: false });
  const sheet = workbook.Sheets.Projects_Core;
  if (!sheet) throw new Error('Workbook does not contain a Projects_Core sheet.');
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true });
  const header = rows[0] ?? [];
  if (JSON.stringify(header.slice(0, coreHeaders.length)) !== JSON.stringify(coreHeaders)) {
    throw new Error(`Projects_Core header does not match the expected contract: ${JSON.stringify(header.slice(0, coreHeaders.length))}`);
  }
  const populated = rows.slice(1).map((row, index) => ({ row, rowNumber: index + 2 }))
    .filter(({ row }) => normalizeText(row[0]));
  if (populated.length !== 103) throw new Error(`Expected 103 populated Projects_Core records; found ${populated.length}.`);
  if (!uat) return { workbook, rows: populated.slice(0, PILOT_LIMIT) };
  const selected = UAT_PILOT_SOURCE_IDS.map((sourceId) => {
    const match = populated.find(({ row }) => normalizeText(row[0]) === sourceId);
    if (!match) throw new Error(`UAT pilot source record ${sourceId} was not found in Projects_Core.`);
    return match;
  });
  return { workbook, rows: selected };
}

function requiredEnvironment(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

async function getClientConfiguration() {
  if (process.env.RAYFIN_PUBLIC_API_URL && process.env.RAYFIN_PUBLIC_PUBLISHABLE_KEY) {
    return { baseUrl: requiredEnvironment('RAYFIN_PUBLIC_API_URL'), publishableKey: requiredEnvironment('RAYFIN_PUBLIC_PUBLISHABLE_KEY') };
  }
  const deploymentFile = resolve('.deployments.json');
  const deployments = JSON.parse(await readFile(deploymentFile, 'utf8'));
  const active = deployments.deployments?.[deployments.active];
  if (!active?.fabricApiUrl || !active.publishableKey) throw new Error('Rayfin client configuration is missing.');
  return { baseUrl: active.fabricApiUrl, publishableKey: active.publishableKey };
}

function createReport(summary) {
  const section = (title, items) => `\n### ${title}\n\n${items.length ? items.map((item) => `- ${item}`).join('\n') : '- None'}\n`;
  return [
    '# Projects_Core Pilot Import Report',
    '',
    `- Mode: **${summary.mode}**`,
    `- Pilot mode: **${summary.pilotMode}**`,
    `- Source: \`${summary.input}\``,
    summary.pilotMode === 'uat'
      ? `- Scope: ${summary.recordsProcessed} selected \`Projects_Core\` records mapped to the UAT-only range PRJ-900 to PRJ-999`
      : `- Scope: first ${PILOT_LIMIT} populated ` + '`Projects_Core` records',
    `- Records processed: **${summary.recordsProcessed}**`,
    `- Records valid: **${summary.recordsValid}**`,
    `- Records rejected: **${summary.recordsRejected}**`,
    `- Records created: **${summary.recordsCreated}**`,
    `- Records skipped as existing: **${summary.recordsSkipped}**`,
    `- Existing active records skipped: **${summary.recordsSkippedExisting}**`,
    `- Existing archived records skipped: **${summary.recordsSkippedArchived}**`,
    `- changeDescription placeholder warnings: **${summary.changeDescriptionPlaceholderCount}**`,
    `- expectedBenefits placeholder warnings: **${summary.expectedBenefitsPlaceholderCount}**`,
    '',
    ...(summary.idMapping.length ? [
      '## Source to UAT Identifier Mapping',
      '',
      '| Source ID | UAT ID | Status | UAT name |',
      '| --- | --- | --- | --- |',
      ...summary.idMapping.map((item) => `| ${item.sourceId} | ${item.uatId} | ${item.status} | ${item.initiativeName} |`),
      '',
    ] : []),
    '## Validation Failures',
    '',
    summary.validationFailures.length ? summary.validationFailures.map((item) => `- ${item}`).join('\n') : '- None',
    section('changeDescription Placeholder Warnings', summary.changeDescriptionPlaceholderWarnings),
    section('Expected Benefits Placeholder Warnings', summary.expectedBenefitsPlaceholderWarnings.map((item) => `${item.uatInitiativeId} | ${item.initiativeName}`)),
    section('Mapping Warnings', summary.mappingWarnings),
    section('Classification Warnings', summary.classificationWarnings),
    section('Date and Lifecycle Warnings', summary.dateWarnings),
    '',
    '## Reconciliation Checks',
    '',
    '- Confirm each valid `initiativeId` exists exactly once after import.',
    '- Compare the final payload in the manifest with the Initiative projection for name, status, type, stage, scale, classifications, owners, leads, narratives, and dates.',
    '- Confirm audit fields were assigned by Rayfin to the authenticated import identity.',
    '- Confirm dashboard total and status counts equal the reconciled records.',
    '',
    '### Import Reconciliation',
    '',
    '| initiativeId | status | action |',
    '| --- | --- | --- |',
    summary.reconciliation.length
      ? summary.reconciliation.map((item) => `| ${item.initiativeId} | ${item.status} | ${item.action} |`).join('\n')
      : '| None | Not queried in dry-run | validation-only |',
    '',
    '## Rollback',
    '',
    'This importer does not issue delete operations. For a failed pilot, use the approved UAT dataset reset/removal procedure with the manifest IDs, or discard the isolated UAT target and create a fresh one. Do not retry successful rows blindly.',
    '',
  ].join('\n');
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.mode === 'rollback') {
    const manifest = JSON.parse(await readFile(resolve(options.manifest), 'utf8'));
    const created = (manifest.records ?? []).filter((record) => record.result?.status === 'created');
    console.log('No automatic deletion is available through the current Initiative contract.');
    console.log(`Use the approved UAT reset/removal procedure for ${created.length} created record(s):`);
    console.log(created.map((record) => `- ${record.result.initiativeId ?? record.payload?.initiativeId ?? record.initiativeId} (Rayfin id: ${record.result.id})`).join('\n') || '- No created records recorded.');
    console.log('Do not retry successful rows blindly; retain the manifest as the rollback handoff.');
    return;
  }
  const inputPath = resolve(options.input);
  const reportPath = resolve(options.report);
  const manifestPath = resolve(options.manifest);
  const sourceHash = createHash('sha256').update(await readFile(inputPath)).digest('hex');
  const { workbook, rows } = loadRows(inputPath, options.uat);
  const mappingWarnings = [];
  const enrichment = buildEnrichment(workbook, mappingWarnings);
  const records = rows.map(({ row, rowNumber }, index) => validateAndTransform(row, rowNumber, enrichment, options.uat ? `PRJ-${UAT_ID_START + index}` : undefined));
  const validationFailures = records.flatMap((record) => record.errors.map((error) => `${record.initiativeId || `row ${record.rowNumber}`}: ${error}`));
  const classificationWarnings = records.flatMap((record) => record.warnings.filter((warning) => /classification/iu.test(warning)).map((warning) => `${record.initiativeId}: ${warning}`));
  const dateWarnings = records.flatMap((record) => record.warnings.filter((warning) => /Date|date|Completed|Cancelled|Active|Backlog|On-hold/iu.test(warning)).map((warning) => `${record.initiativeId}: ${warning}`));
  const validRecords = records.filter((record) => record.errors.length === 0);
  const changeDescriptionPlaceholderWarnings = records
    .filter((record) => record.changeDescriptionPlaceholderApplied)
    .map((record) => `${record.initiativeId}: ${changeDescriptionPlaceholder}`);
  const expectedBenefitsPlaceholderWarnings = records
    .filter((record) => record.payload.expectedBenefits === expectedBenefitsPlaceholder)
    .map((record) => ({
      sourceInitiativeId: record.initiativeId,
      uatInitiativeId: record.payload.initiativeId,
      initiativeName: record.payload.initiativeName,
    }));
  const summary = {
    mode: options.mode,
    pilotMode: options.uat ? 'uat' : 'production',
    input: options.input,
    sourceHash,
    recordsProcessed: records.length,
    recordsValid: validRecords.length,
    recordsRejected: records.length - validRecords.length,
    recordsCreated: 0,
    recordsSkipped: 0,
    recordsSkippedExisting: 0,
    recordsSkippedArchived: 0,
    reconciliation: [],
    idMapping: options.uat ? records.map((record) => ({ sourceId: record.initiativeId, uatId: record.uatInitiativeId, status: record.payload.status, initiativeName: record.payload.initiativeName })) : [],
    changeDescriptionPlaceholderCount: changeDescriptionPlaceholderWarnings.length,
    changeDescriptionPlaceholderWarnings,
    expectedBenefitsPlaceholderCount: expectedBenefitsPlaceholderWarnings.length,
    expectedBenefitsPlaceholderWarnings,
    validationFailures,
    mappingWarnings: [...mappingWarnings, ...records.flatMap((record) => record.warnings.filter((warning) => /Normalized|placeholder/iu.test(warning) && !warning.startsWith('changeDescription placeholder assigned')).map((warning) => `${record.initiativeId}: ${warning}`))],
    classificationWarnings,
    dateWarnings,
  };
  const manifest = { generatedAt: new Date().toISOString(), ...summary, records };

  if (options.mode === 'import') {
    const accessToken = requiredEnvironment('RAYFIN_ACCESS_TOKEN');
    const configuration = await getClientConfiguration();
    const client = new RayfinServerClient({ ...configuration, accessToken });
    const existing = await client.data.Initiative.select(['id', 'initiativeId', 'status']).where({ initiativeId: { in: validRecords.map((record) => record.payload.initiativeId) } }).first(PILOT_LIMIT).execute();
    const existingByInitiativeId = new Map(existing.map((record) => [record.initiativeId, record]));
    for (const record of validRecords) {
      const existingRecord = existingByInitiativeId.get(record.payload.initiativeId);
      if (existingRecord) {
        const action = existingRecord.status === 'Archived' ? 'skipped-archived' : 'skipped-existing';
        summary.recordsSkipped += 1;
        if (action === 'skipped-archived') summary.recordsSkippedArchived += 1;
        else summary.recordsSkippedExisting += 1;
        summary.reconciliation.push({ initiativeId: record.payload.initiativeId, status: existingRecord.status, action });
        record.result = { status: 'skipped', action, reason: 'Already exists' };
        continue;
      }
      try {
        const result = await client.functions.createInitiative.invoke({ input: record.payload });
        record.result = { status: 'created', id: result.id, initiativeId: result.initiativeId };
        summary.recordsCreated += 1;
        summary.reconciliation.push({ initiativeId: record.payload.initiativeId, status: record.payload.status, action: 'created' });
      } catch (error) {
        record.result = { status: 'failed', error: error instanceof Error ? error.message : String(error) };
        summary.recordsRejected += 1;
        summary.reconciliation.push({ initiativeId: record.payload.initiativeId, status: record.payload.status, action: 'failed' });
        summary.validationFailures.push(`${record.initiativeId}: import failed: ${record.result.error}`);
      }
    }
  }
  manifest.summary = { ...summary };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  await writeFile(reportPath, createReport(summary));
  console.log(createReport(summary));
  if (summary.recordsRejected > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Projects_Core pilot importer failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});