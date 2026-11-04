import {
	UserDataFunctionInvalidInputError,
	UserDataFunctions,
	type RayfinContext,
} from '@microsoft/fabric-user-data-functions';

type IdentifierRecord = { id: string };
type InitiativeRecord = IdentifierRecord & { initiativeId: string };
type ExternalInitiativeRecord = IdentifierRecord & { externalInitiativeId: string };
type DependencyRecord = IdentifierRecord & { dependencyId: string };

type IdentifierDataSchema = {
	Initiative: InitiativeRecord;
	ExternalInitiative: ExternalInitiativeRecord;
	Dependency: DependencyRecord;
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
