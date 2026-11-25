import { readFile } from 'node:fs/promises';
import { createFunctionsApi } from '@microsoft/rayfin-functions';
import { ApiClient } from '@microsoft/rayfin-lib';

const deploymentFile = new URL('../.deployments.json', import.meta.url);
const failedSteps = [];

function requiredEnvironment(name) {
	const value = process.env[name]?.trim();
	if (!value) {
		throw new Error(`${name} is required.`);
	}
	return value;
}

function optionalEnvironment(name, fallback) {
	return process.env[name]?.trim() || fallback;
}

async function getClientConfiguration() {
	if (process.env.RAYFIN_PUBLIC_API_URL && process.env.RAYFIN_PUBLIC_PUBLISHABLE_KEY) {
		return {
			baseUrl: requiredEnvironment('RAYFIN_PUBLIC_API_URL'),
			publishableKey: requiredEnvironment('RAYFIN_PUBLIC_PUBLISHABLE_KEY'),
		};
	}

	const deployments = JSON.parse(await readFile(deploymentFile, 'utf8'));
	const activeName = deployments.active;
	const active = deployments.deployments?.[activeName];
	if (!active?.fabricApiUrl || !active.publishableKey) {
		throw new Error('Rayfin client configuration is missing. Set RAYFIN_PUBLIC_API_URL and RAYFIN_PUBLIC_PUBLISHABLE_KEY.');
	}

	return { baseUrl: active.fabricApiUrl, publishableKey: active.publishableKey };
}

function displayValue(value) {
	return value instanceof Error ? value.message : String(value);
}

function classifyFailure(error) {
	const message = displayValue(error);
	const normalized = message.toLowerCase();
	if (normalized.includes('unauthorized') || normalized.includes('forbidden') || normalized.includes('not authorized')) {
		return 'authorization failure';
	}
	if (normalized.includes('valid') || normalized.includes('unique') || normalized.includes('approved') || normalized.includes('duplicate')) {
		return 'validation failure';
	}
	if (normalized.includes('network') || normalized.includes('timeout') || normalized.includes('fetch')) {
		return 'network failure';
	}
	return 'request failure';
}

function printBlock(label, value) {
	console.log(`\n${label}`);
	console.log(JSON.stringify(value, null, 2));
}

function printRequest(step, request) {
	printBlock(`[${step}] request`, request);
}

function printResponse(step, response) {
	printBlock(`[${step}] response`, response);
}

async function invokeStep(step, request, invoke) {
	printRequest(step, request);
	try {
		const response = await invoke();
		printResponse(step, response);
		console.log(`[${step}] success`);
		return response;
	} catch (error) {
		const category = classifyFailure(error);
		const detail = displayValue(error);
		console.error(`[${step}] ${category}: ${detail}`);
		failedSteps.push({ step, category, error: detail });
		return null;
	}
}

function printSkipped(step, reason) {
	console.log(`\n[${step}] skipped: ${reason}`);
}

const invokeObjectInputFunction = (functionClient, input) => functionClient.invoke({ input });

async function main() {
	const accessToken = requiredEnvironment('RAYFIN_ACCESS_TOKEN');
	const configuration = await getClientConfiguration();
	const apiClient = new ApiClient({
		...configuration,
		getAccessToken: () => accessToken,
	});
	const functions = createFunctionsApi(apiClient);

	const initiativeId = optionalEnvironment('RAYFIN_INITIATIVE_ID', 'PRJ-990');
	const newStatus = optionalEnvironment('RAYFIN_NEW_STATUS', 'Active');
	const skipCreate = process.env.RAYFIN_SKIP_CREATE?.trim().toLowerCase() === 'true';
	const classification = {
		serviceCategory: optionalEnvironment('RAYFIN_SERVICE_CATEGORY', 'Manage Workforce Capacity'),
		pcCategory: optionalEnvironment('RAYFIN_PC_CATEGORY', 'P&C Change'),
		theme: optionalEnvironment('RAYFIN_THEME', 'Clear, Connected & Effective Services'),
		peopleOutcome: optionalEnvironment('RAYFIN_PEOPLE_OUTCOME', 'Improved Workforce Capacity Resilience'),
	};
	const createPayload = {
		initiativeId,
		initiativeName: optionalEnvironment('RAYFIN_INITIATIVE_NAME', `Developer workflow test ${initiativeId}`),
		status: optionalEnvironment('RAYFIN_STATUS', 'Backlog'),
		type: optionalEnvironment('RAYFIN_TYPE', 'Change Initiative'),
		currentStage: optionalEnvironment('RAYFIN_CURRENT_STAGE', 'Explore'),
		changeScale: optionalEnvironment('RAYFIN_CHANGE_SCALE', 'Small'),
		...classification,
		businessOwner: optionalEnvironment('RAYFIN_BUSINESS_OWNER', 'Developer Workflow Test'),
		lead: optionalEnvironment('RAYFIN_LEAD', 'Developer Workflow Test'),
		description: optionalEnvironment('RAYFIN_DESCRIPTION', 'Local developer workflow harness test.'),
		problemOpportunity: optionalEnvironment('RAYFIN_PROBLEM_OPPORTUNITY', 'Validate Initiative Function workflows without the browser UI.'),
		changeDescription: optionalEnvironment('RAYFIN_CHANGE_DESCRIPTION', 'Exercise validation, authorization, creation, and status change contracts.'),
		expectedBenefits: optionalEnvironment('RAYFIN_EXPECTED_BENEFITS', 'Fast repeatable developer verification of deployed Initiative Functions.'),
	};
	const optionalCommissionedDate = process.env.RAYFIN_COMMISSIONED_DATE?.trim();
	const optionalClosureDate = process.env.RAYFIN_CLOSURE_DATE?.trim();
	if (optionalCommissionedDate) createPayload.commissionedDate = optionalCommissionedDate;
	if (optionalClosureDate) createPayload.closureDate = optionalClosureDate;

	console.log('Initiative workflow harness');
	console.log(`Using deployment configuration from ${deploymentFile.pathname}`);
	console.log('The access token is read from RAYFIN_ACCESS_TOKEN and is never printed.');

	await invokeStep(
		'validate Initiative identifier',
		{ initiativeId },
		() => invokeObjectInputFunction(functions.validateInitiativeIdentifier, { initiativeId }),
	);

	await invokeStep(
		'validate Initiative classification',
		classification,
		() => invokeObjectInputFunction(functions.validateInitiativeClassification, classification),
	);

	const createAuthorization = await invokeStep(
		'authorize Initiative create',
		{ resource: 'Initiative', action: 'Create' },
		() => invokeObjectInputFunction(functions.authorizeMvpAction, { resource: 'Initiative', action: 'Create' }),
	);

	let createdInitiative = null;
	if (skipCreate) {
		printSkipped('create Initiative', 'RAYFIN_SKIP_CREATE=true');
	} else if (createAuthorization) {
		createdInitiative = await invokeStep(
			'create Initiative',
			createPayload,
			() => invokeObjectInputFunction(functions.createInitiative, createPayload),
		);
	} else {
		printSkipped('create Initiative', 'create authorization did not succeed');
	}

	const initiativeRecordId = createdInitiative?.id ?? process.env.RAYFIN_INITIATIVE_RECORD_ID?.trim();
	if (!initiativeRecordId) {
		printSkipped('authorize Initiative status change', 'no created record ID; set RAYFIN_INITIATIVE_RECORD_ID to test an existing Initiative');
		printSkipped('change Initiative status', 'no Initiative record ID available');
	} else {
		const updateAuthorization = await invokeStep(
			'authorize Initiative status change',
			{ resource: 'Initiative', action: 'Update', initiative_id: initiativeRecordId },
			() => invokeObjectInputFunction(functions.authorizeMvpAction, { resource: 'Initiative', action: 'Update', initiative_id: initiativeRecordId }),
		);
		if (updateAuthorization) {
			await invokeStep(
				'change Initiative status',
				{ initiativeRecordId, newStatus },
				() => invokeObjectInputFunction(functions.changeInitiativeStatus, { initiativeRecordId, newStatus }),
			);
		} else {
			printSkipped('change Initiative status', 'status-change authorization did not succeed');
		}
	}

	console.log('\nWorkflow summary');
	if (failedSteps.length === 0) {
		console.log('All attempted Initiative workflow steps succeeded.');
	} else {
		console.log(JSON.stringify({ failedSteps }, null, 2));
		process.exitCode = 1;
	}
}

main().catch((error) => {
	console.error(`Initiative workflow harness failed: ${displayValue(error)}`);
	process.exitCode = 1;
});
