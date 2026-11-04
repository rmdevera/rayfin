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

const udf = new UserDataFunctions();

function reject(message: string): never {
	throw new UserDataFunctionInvalidInputError(message);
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
