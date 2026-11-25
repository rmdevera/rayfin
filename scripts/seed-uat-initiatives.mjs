import { RayfinServerClient } from '@microsoft/rayfin-client';

const targetIds = ['PRJ-901', 'PRJ-902', 'PRJ-903', 'PRJ-904', 'PRJ-905'];

const payloads = [
	{
		initiativeId: 'PRJ-901',
		initiativeName: 'Test Initiative 1',
		status: 'Backlog',
		type: 'Change Initiative',
		currentStage: 'Explore',
		changeScale: 'Small',
		serviceCategory: 'Manage Workforce Capacity',
		pcCategory: 'P&C Change',
		theme: 'Clear, Connected & Effective Services',
		peopleOutcome: 'Improved Workforce Capacity Resilience',
		businessOwner: 'UAT Test Owner',
		lead: 'UAT Test Lead 1',
		description: 'UAT/Test data for frontend Initiative integration and StatusHistory testing.',
		problemOpportunity: 'UAT/Test scenario for a newly identified backlog opportunity.',
		changeDescription: 'Validate creation, display, and initial status handling for test data.',
		expectedBenefits: 'Confirms that Backlog and Explore records render correctly in the frontend.',
	},
	{
		initiativeId: 'PRJ-902',
		initiativeName: 'Test Initiative 2',
		status: 'Active',
		type: 'Service Uplift',
		currentStage: 'Design',
		changeScale: 'Medium',
		serviceCategory: 'Build Workforce Capability',
		pcCategory: 'Capability Uplift',
		theme: 'Capability & Leadership Development',
		peopleOutcome: 'Improved Workforce Capability',
		businessOwner: 'UAT Test Owner',
		lead: 'UAT Test Lead 2',
		description: 'UAT/Test data for frontend Initiative integration and StatusHistory testing.',
		problemOpportunity: 'UAT/Test scenario for improving workforce capability services.',
		changeDescription: 'Validate an active service uplift progressing through design.',
		expectedBenefits: 'Confirms Active status, Design stage, and Service Uplift classification.',
	},
	{
		initiativeId: 'PRJ-903',
		initiativeName: 'Test Initiative 3',
		status: 'On-hold',
		type: 'Change Initiative',
		currentStage: 'Deliver',
		changeScale: 'Large',
		serviceCategory: 'Enable People Management',
		pcCategory: 'People Policies & Protocols Uplift',
		theme: 'Fair, Equitable and Sustainable Employment Conditions',
		peopleOutcome: 'Improved Employee Engagement',
		businessOwner: 'UAT Test Owner',
		lead: 'UAT Test Lead 3',
		description: 'UAT/Test data for frontend Initiative integration and StatusHistory testing.',
		problemOpportunity: 'UAT/Test scenario for a policy and people-management improvement.',
		changeDescription: 'Validate an on-hold initiative in the delivery stage.',
		expectedBenefits: 'Confirms On-hold rendering and status transition test coverage.',
	},
	{
		initiativeId: 'PRJ-904',
		initiativeName: 'Test Initiative 4',
		status: 'Active',
		type: 'Change Initiative',
		currentStage: 'Explore',
		changeScale: 'Medium',
		serviceCategory: 'Enable a Positive Workplace',
		pcCategory: 'I&D Service Review',
		theme: 'Safe, Positive & Respectful Workplaces',
		peopleOutcome: 'Decrease in Staff Inappropriate Behavior',
		businessOwner: 'UAT Test Owner',
		lead: 'UAT Test Lead 4',
		description: 'UAT/Test data for frontend Initiative integration and StatusHistory testing.',
		problemOpportunity: 'UAT/Test scenario for reviewing workplace and inclusion services.',
		changeDescription: 'Validate a second active initiative with different classification values.',
		expectedBenefits: 'Provides duplicate-status coverage with distinct classification data.',
	},
	{
		initiativeId: 'PRJ-905',
		initiativeName: 'Test Initiative 5',
		status: 'Completed',
		type: 'Service Uplift',
		currentStage: 'Closure',
		changeScale: 'Small',
		serviceCategory: 'Communications and Government Services',
		pcCategory: 'Management Information Reporting',
		theme: 'Workforce, Mobility, Progression & Talent',
		peopleOutcome: 'Improved NPS',
		businessOwner: 'UAT Test Owner',
		lead: 'UAT Test Lead 5',
		description: 'UAT/Test data for frontend Initiative integration and StatusHistory testing.',
		problemOpportunity: 'UAT/Test scenario for validating completed reporting improvements.',
		changeDescription: 'Validate a completed service uplift at closure.',
		expectedBenefits: 'Confirms Completed status, Closure stage, and end-to-end display behavior.',
	},
];

function requiredEnvironment(name) {
	const value = process.env[name]?.trim();
	if (!value) {
		throw new Error(`${name} is required.`);
	}
	return value;
}

function decodeTokenClaims(token) {
	const parts = token.split('.');
	if (parts.length !== 3 || !parts[1]) {
		throw new Error('RAYFIN_ACCESS_TOKEN must be a JWT with a claims payload.');
	}

	try {
		return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
	} catch {
		throw new Error('RAYFIN_ACCESS_TOKEN contains an invalid claims payload.');
	}
}

function validateAdministratorToken(token) {
	const claims = decodeTokenClaims(token);
	if (typeof claims.sub !== 'string' || claims.sub.trim() === '') {
		throw new Error('RAYFIN_ACCESS_TOKEN is missing the subject claim.');
	}
	if (typeof claims.exp !== 'number' || claims.exp <= Math.floor(Date.now() / 1000)) {
		throw new Error('RAYFIN_ACCESS_TOKEN is expired or has no valid expiration.');
	}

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

async function findTargetInitiatives(client) {
	return client.data.Initiative
		.select(['id', 'initiativeId', 'initiativeName', 'status', 'updatedAt'])
		.where({ initiativeId: { in: targetIds } })
		.first(targetIds.length)
		.execute();
}

function printSummary(summary) {
	console.log('\nUAT Initiative seed summary');
	console.log(JSON.stringify(summary, null, 2));
}

async function main() {
	const accessToken = requiredEnvironment('RAYFIN_ACCESS_TOKEN');
	const principal = validateAdministratorToken(accessToken);
	const client = createClient(accessToken);

	console.log(`Authenticated seed operator: ${principal.displayName} (${principal.principalId})`);

	const existing = await findTargetInitiatives(client);
	const existingById = new Map(existing.map((initiative) => [initiative.initiativeId, initiative]));
	const created = [];
	const skipped = [];
	const failed = [];

	for (const payload of payloads) {
		if (existingById.has(payload.initiativeId)) {
			skipped.push({ initiativeId: payload.initiativeId, reason: 'Already exists' });
			console.log(`Skipped ${payload.initiativeId}: already exists.`);
			continue;
		}

		try {
			const result = await client.functions.createInitiative.invoke({ input: payload });
			created.push({ initiativeId: result.initiativeId, id: result.id });
			console.log(`Created ${result.initiativeId}: ${result.id}`);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			failed.push({ initiativeId: payload.initiativeId, error: message });
			console.error(`Failed ${payload.initiativeId}: ${message}`);
		}
	}

	const verified = await findTargetInitiatives(client);
	const verifiedById = new Map(verified.map((initiative) => [initiative.initiativeId, initiative]));
	const missing = targetIds.filter((initiativeId) => !verifiedById.has(initiativeId));
	const summary = {
		operator: principal,
		targetIds,
		initialCount: existing.length,
		created,
		skipped,
		failed,
		verifiedCount: verified.length,
		verified: targetIds.map((initiativeId) => ({
			initiativeId,
			id: verifiedById.get(initiativeId)?.id ?? null,
			status: verifiedById.get(initiativeId)?.status ?? null,
		})),
		missing,
		allRecordsExist: missing.length === 0,
	};

	printSummary(summary);
	if (failed.length > 0 || missing.length > 0) {
		process.exitCode = 1;
	}
}

main().catch((error) => {
	console.error(`UAT Initiative seeding aborted: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
});