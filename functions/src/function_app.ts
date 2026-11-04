import {
	UserDataFunctionInvalidInputError,
	UserDataFunctions,
	type RayfinContext,
} from '@microsoft/fabric-user-data-functions';

type IdentifierRecord = { id: string };
type InitiativeRecord = IdentifierRecord & { initiativeId: string };
type ExternalInitiativeRecord = IdentifierRecord & { externalInitiativeId: string };
type DependencyRecord = IdentifierRecord & { dependencyId: string };
type MonthlyUpdateRecord = IdentifierRecord & {
	initiative_id: string;
	reportingMonth: string;
};

type IdentifierDataSchema = {
	Initiative: InitiativeRecord;
	ExternalInitiative: ExternalInitiativeRecord;
	Dependency: DependencyRecord;
	MonthlyUpdate: MonthlyUpdateRecord;
};

type IdentifierResult = { valid: true };

type InitiativeIdentifierInput = {
	initiativeId: string;
	initiativeRecordId?: string;
};

type ExternalInitiativeIdentifierInput = {
	externalInitiativeId: string;
	externalInitiativeRecordId?: string;
};

type DependencyIdentifierInput = {
	dependencyId: string;
	dependencyRecordId?: string;
};

type DependencyValidationInput = {
	initiative_id: string;
	target_initiative_id?: string;
	target_external_initiative_id?: string;
	target_type: 'Initiative' | 'External Initiative';
	dependencyType: 'Schedule' | 'Data' | 'Technology' | 'Policy' | 'Decision' | 'Funding' | 'Resource' | 'Capability' | 'External';
	criticality: 'Low' | 'Medium' | 'High' | 'Blocking';
	status: 'Open' | 'Resolved' | 'Archived';
};

type StageHistoryValidationInput = {
	initiative_id: string;
	stage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
	startDate: string;
	endDate?: string;
	actualDate?: string;
};

type InitiativeClassificationValidationInput = {
	serviceCategory: string;
	pcCategory: string;
	theme: string;
	peopleOutcome: string;
};

type InitiativeClassificationValidationResult = {
	valid: true;
	serviceCategory: string;
	pcCategory: string;
	theme: string;
	peopleOutcome: string;
};

type MonthlyUpdateValidationInput = {
	initiative_id: string;
	reportingMonth: string;
	deliveryConfidence: string;
	resourcingCapacity: string;
	dependenciesDecisions: string;
	benefitsChangeImpact: string;
	overallRAG?: string;
	monthlyUpdateRecordId?: string;
};

type MonthlyUpdateValidationResult = {
	valid: true;
	reportingMonth: string;
	overallRAG: 'Green' | 'Amber' | 'Red';
};

const dependencyTypes = [
	'Schedule',
	'Data',
	'Technology',
	'Policy',
	'Decision',
	'Funding',
	'Resource',
	'Capability',
	'External',
] as const;
const criticalities = ['Low', 'Medium', 'High', 'Blocking'] as const;
const dependencyStatuses = ['Open', 'Resolved', 'Archived'] as const;
const lifecycleStages = ['Explore', 'Design', 'Deliver', 'Closure'] as const;
const serviceCategories = [
	'Manage Workforce Capacity',
	'Build Workforce Capability',
	'Enable People Management',
	'Enable a Positive Workplace',
	'Manage Pay and Recognition',
	'Enable and Assure the People System',
	'Communications and Government Services',
] as const;
const pcCategories = [
	'People Policies & Protocols Uplift',
	'P&C Digital Enablement Modernisation',
	'People Data Uplift In corporate people services',
	'P&C Change',
	'Management Information Reporting',
	'Bargaining',
	'Talent Management Service Enhancement',
	'I&D Service Review',
	'Support Org Change and Org Change Uplift',
	'TFR (Toal Fix REM)',
	'Updating Job Descriptions Is up to JDs a P&C Responsibility',
	'Capability Uplift',
	'Miscellaneous',
] as const;
const themes = [
	'Clear, Connected & Effective Services',
	'Fair, Equitable and Sustainable Employment Conditions',
	'Safe, Positive & Respectful Workplaces',
	'Workforce, Mobility, Progression & Talent',
	'Capability & Leadership Development',
] as const;
const peopleOutcomes = [
	'Improved Workforce Capacity Resilience',
	'Decreased Reliance on Overtime',
	'Increased Workforce Professionalism',
	'Improved Workforce Capability',
	'Improved Employee Engagement',
	'Improved NPS',
	'Decrease in Staff Inappropriate Behavior',
] as const;
const ragValues = ['Green', 'Amber', 'Red'] as const;

const udf = new UserDataFunctions();

function reject(message: string): never {
	throw new UserDataFunctionInvalidInputError(message);
}

function parseDate(value: string | undefined, fieldName: string): number | undefined {
	if (value === undefined) {
		return undefined;
	}

	const timestamp = Date.parse(value);
	if (!Number.isFinite(timestamp)) {
		reject(`${fieldName} must be a valid date.`);
	}

	return timestamp;
}

function normalizeLookupValue(
	value: string,
	fieldName: string,
	approvedValues: readonly string[],
	knownVariants: Readonly<Record<string, string>> = {},
): string {
	const normalized = value.trim().replace(/\s+/g, ' ');
	const comparisonKey = normalized.toLocaleLowerCase();
	const canonical = knownVariants[comparisonKey] ?? approvedValues.find(
		(approvedValue) => approvedValue.toLocaleLowerCase() === comparisonKey,
	);

	if (!canonical) {
		reject(`${fieldName} is not an approved workbook value.`);
	}

	return canonical;
}

function normalizeReportingMonth(value: string): string {
	const timestamp = Date.parse(value);
	if (!Number.isFinite(timestamp)) {
		reject('reportingMonth must be a valid date.');
	}

	const date = new Date(timestamp);
	return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

function calculateOverallRAG(ragValuesForUpdate: readonly ('Green' | 'Amber' | 'Red')[]): 'Green' | 'Amber' | 'Red' {
	if (ragValuesForUpdate.includes('Red')) {
		return 'Red';
	}

	if (ragValuesForUpdate.includes('Amber')) {
		return 'Amber';
	}

	return 'Green';
}

udf.func(
	'validateInitiativeIdentifier',
	async (
		input: InitiativeIdentifierInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<IdentifierResult> => {
		if (!/^PRJ-\d{3}$/.test(input.initiativeId)) {
			reject('initiativeId must match PRJ-###.');
		}

		const existing = await context
			.getDataClient()
			.Initiative
			.where({ initiativeId: { eq: input.initiativeId } })
			.first(2)
			.execute();

		if (existing.some((record) => record.id !== input.initiativeRecordId)) {
			reject('initiativeId must be unique.');
		}

		if (input.initiativeRecordId) {
			const current = await context
				.getDataClient()
				.Initiative
				.findById(input.initiativeRecordId);

			if (!current) {
				reject('initiativeRecordId does not identify an existing Initiative.');
			}

			if (current.initiativeId !== input.initiativeId) {
				reject('Existing Initiative IDs cannot be changed after creation.');
			}
		}

		return { valid: true };
	},
	[],
);

udf.func(
	'validateExternalInitiativeIdentifier',
	async (
		input: ExternalInitiativeIdentifierInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<IdentifierResult> => {
		if (!/^EXT-\d{3}$/.test(input.externalInitiativeId)) {
			reject('externalInitiativeId must match EXT-###.');
		}

		const existing = await context
			.getDataClient()
			.ExternalInitiative
			.where({ externalInitiativeId: { eq: input.externalInitiativeId } })
			.first(2)
			.execute();

		if (existing.some((record) => record.id !== input.externalInitiativeRecordId)) {
			reject('externalInitiativeId must be unique.');
		}

		return { valid: true };
	},
	[],
);

udf.func(
	'validateDependencyIdentifier',
	async (
		input: DependencyIdentifierInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<IdentifierResult> => {
		if (!/^DEP-\d{3}$/.test(input.dependencyId)) {
			reject('dependencyId must match DEP-###.');
		}

		const existing = await context
			.getDataClient()
			.Dependency
			.where({ dependencyId: { eq: input.dependencyId } })
			.first(2)
			.execute();

		if (existing.some((record) => record.id !== input.dependencyRecordId)) {
			reject('dependencyId must be unique.');
		}

		return { valid: true };
	},
	[],
);

udf.func(
	'validateDependency',
	async (
		input: DependencyValidationInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<IdentifierResult> => {
		const data = context.getDataClient();
		const source = await data.Initiative.findById(input.initiative_id);

		if (!source) {
			reject('initiative_id must identify an existing Initiative.');
		}

		const hasInitiativeTarget = Boolean(input.target_initiative_id);
		const hasExternalTarget = Boolean(input.target_external_initiative_id);

		if (Number(hasInitiativeTarget) + Number(hasExternalTarget) !== 1) {
			reject('Exactly one dependency target must be populated.');
		}

		if (input.target_type !== 'Initiative' && input.target_type !== 'External Initiative') {
			reject('target_type must be Initiative or External Initiative.');
		}

		if (input.target_type === 'Initiative' && !hasInitiativeTarget) {
			reject('target_type Initiative requires target_initiative_id.');
		}

		if (input.target_type === 'External Initiative' && !hasExternalTarget) {
			reject('target_type External Initiative requires target_external_initiative_id.');
		}

		if (!dependencyTypes.includes(input.dependencyType)) {
			reject('dependencyType is not an approved value.');
		}

		if (!criticalities.includes(input.criticality)) {
			reject('criticality is not an approved value.');
		}

		if (!dependencyStatuses.includes(input.status)) {
			reject('status is not an approved value.');
		}

		if (input.target_initiative_id) {
			if (input.target_initiative_id === input.initiative_id) {
				reject('An Initiative cannot depend on itself.');
			}

			const target = await data.Initiative.findById(input.target_initiative_id);
			if (!target) {
				reject('target_initiative_id must identify an existing Initiative.');
			}
		}

		if (input.target_external_initiative_id) {
			const target = await data.ExternalInitiative.findById(input.target_external_initiative_id);
			if (!target) {
				reject('target_external_initiative_id must identify an existing External Initiative.');
			}
		}

		return { valid: true };
	},
	[],
);

udf.func(
	'validateStageHistory',
	async (
		input: StageHistoryValidationInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<IdentifierResult> => {
		if (!input.initiative_id) {
			reject('initiative_id is required and must identify exactly one Initiative.');
		}

		const initiative = await context.getDataClient().Initiative.findById(input.initiative_id);
		if (!initiative) {
			reject('initiative_id must identify an existing Initiative.');
		}

		if (!lifecycleStages.includes(input.stage)) {
			reject('stage must be Explore, Design, Deliver, or Closure.');
		}

		const startTimestamp = parseDate(input.startDate, 'startDate');
		const endTimestamp = parseDate(input.endDate, 'endDate');
		const actualTimestamp = parseDate(input.actualDate, 'actualDate');
		if (startTimestamp === undefined) {
			reject('startDate is required and must be a valid date.');
		}

		if (endTimestamp !== undefined && endTimestamp < startTimestamp) {
			reject('endDate must not be before startDate.');
		}

		if (actualTimestamp !== undefined && actualTimestamp < startTimestamp) {
			reject('actualDate must not be before startDate.');
		}

		return { valid: true };
	},
	[],
);

udf.func(
	'validateInitiativeClassification',
	(input: InitiativeClassificationValidationInput): InitiativeClassificationValidationResult => ({
		valid: true,
		serviceCategory: normalizeLookupValue(
			input.serviceCategory,
			'serviceCategory',
			serviceCategories,
			{
				'enable an positive workplace': 'Enable a Positive Workplace',
			},
		),
		pcCategory: normalizeLookupValue(input.pcCategory, 'pcCategory', pcCategories),
		theme: normalizeLookupValue(
			input.theme,
			'theme',
			themes,
			{
				'clear, connected and effective p&c services': 'Clear, Connected & Effective Services',
				'fair, equitable and sustainable employment conditions.': 'Fair, Equitable and Sustainable Employment Conditions',
				'safe, positive and respectful workplaces': 'Safe, Positive & Respectful Workplaces',
				'workforce, mobility, progression and talent': 'Workforce, Mobility, Progression & Talent',
				'capability and leadership development': 'Capability & Leadership Development',
				'capability and leadership development (also teal)': 'Capability & Leadership Development',
			},
		),
		peopleOutcome: normalizeLookupValue(input.peopleOutcome, 'peopleOutcome', peopleOutcomes),
	}),
	[],
);

udf.func(
	'validateMonthlyUpdate',
	async (
		input: MonthlyUpdateValidationInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<MonthlyUpdateValidationResult> => {
		if (!input.initiative_id) {
			reject('initiative_id is required.');
		}

		const reportingMonth = normalizeReportingMonth(input.reportingMonth);
		const componentRAG = [
			normalizeLookupValue(input.deliveryConfidence, 'deliveryConfidence', ragValues),
			normalizeLookupValue(input.resourcingCapacity, 'resourcingCapacity', ragValues),
			normalizeLookupValue(input.dependenciesDecisions, 'dependenciesDecisions', ragValues),
			normalizeLookupValue(input.benefitsChangeImpact, 'benefitsChangeImpact', ragValues),
		] as ('Green' | 'Amber' | 'Red')[];
		const overallRAG = calculateOverallRAG(componentRAG);

		const existing = await context
			.getDataClient()
			.MonthlyUpdate
			.where({
				initiative_id: { eq: input.initiative_id },
				reportingMonth: { eq: reportingMonth },
			})
			.first(2)
			.execute();

		if (existing.some((record) => record.id !== input.monthlyUpdateRecordId)) {
			reject('Only one Monthly Update is permitted per Initiative and reporting month.');
		}

		return { valid: true, reportingMonth, overallRAG };
	},
	[],
);
