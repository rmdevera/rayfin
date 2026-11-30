import {
	UserDataFunctionInvalidInputError,
	UserDataFunctions,
	type RayfinContext,
} from '@microsoft/fabric-user-data-functions';
import { uatPilotPayloadById, type UatPilotPayload } from './uat_pilot.js';

type IdentifierRecord = { id: string };
type InitiativeRecord = IdentifierRecord & {
	initiativeId: string;
	initiativeName: string;
	status: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
	type: 'Change Initiative' | 'Service Uplift';
	currentStage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
	changeScale: 'Small' | 'Medium' | 'Large';
	serviceCategory: string;
	pcCategory: string;
	theme: string;
	peopleOutcome: string;
	commissionedDate?: Date;
	closureDate?: Date;
	businessOwner: string;
	lead: string;
	description: string;
	problemOpportunity: string;
	changeDescription: string;
	expectedBenefits: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type ExternalInitiativeRecord = IdentifierRecord & { externalInitiativeId: string };
type DependencyRecord = IdentifierRecord & {
	dependencyId: string;
	initiative_id: string;
	target_initiative_id?: string;
	target_external_initiative_id?: string;
	target_type: 'Initiative' | 'External Initiative';
	dependencyType: 'Schedule' | 'Data' | 'Technology' | 'Policy' | 'Decision' | 'Funding' | 'Resource' | 'Capability' | 'External';
	criticality: 'Low' | 'Medium' | 'High' | 'Blocking';
	status: 'Open' | 'Resolved' | 'Archived';
	notes: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type StageHistoryRecord = IdentifierRecord & {
	initiative_id: string;
	stage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
	startDate: Date;
	endDate?: Date;
	actualDate?: Date;
	notes: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type MonthlyUpdateRecord = IdentifierRecord & {
	initiative_id: string;
	reportingMonth: string;
	deliveryConfidence: 'Green' | 'Amber' | 'Red';
	resourcingCapacity: 'Green' | 'Amber' | 'Red';
	dependenciesDecisions: 'Green' | 'Amber' | 'Red';
	benefitsChangeImpact: 'Green' | 'Amber' | 'Red';
	overallRAG: 'Green' | 'Amber' | 'Red';
	commentary: string;
	nextActions: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type StatusHistoryRecord = IdentifierRecord & {
	initiative_id: string;
	oldStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
	newStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
	changedAt: Date;
	changedByObjectId: string;
	changedByDisplayName: string;
	changedByUPN: string;
	reason?: string;
	notes?: string;
};
type IdentifierDataSchema = {
	Initiative: InitiativeRecord;
	ExternalInitiative: ExternalInitiativeRecord;
	Dependency: DependencyRecord;
	StageHistory: StageHistoryRecord;
	MonthlyUpdate: MonthlyUpdateRecord;
	StatusHistory: StatusHistoryRecord;
	UserRole: UserRoleRecord;
	UserRoleChangeHistory: UserRoleChangeHistoryRecord;
	EmployeeRole: EmployeeRoleRecord;
	InitiativeAssignment: InitiativeAssignmentRecord;
	AuthorizationBootstrap: AuthorizationBootstrapRecord;
};

type UserRoleRecord = IdentifierRecord & {
	email: string;
	role: AuthorizationRole;
	active: boolean;
	principalId?: string;
	displayName?: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type UserRoleChangeHistoryRecord = IdentifierRecord & {
	targetEmail: string;
	targetRole: AuthorizationRole;
	operation: 'grant' | 'reactivate' | 'revoke';
	actorEmail: string;
	actorPrincipalId: string;
	actorEmployeeRole: string;
	timestamp: Date;
	previousActive: boolean;
	newActive: boolean;
};
type EmployeeRoleRecord = IdentifierRecord & {
	email: string;
	role: string;
	active: boolean;
	principalId?: string;
	displayName?: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
};
type InitiativeAssignmentRecord = IdentifierRecord & {
	initiative_id: string;
	email: string;
	active: boolean;
	assignmentRole: 'Owner';
	principalId?: string;
};
type AuthorizationBootstrapRecord = IdentifierRecord & {
	key: string;
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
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

type AuthorizationRole = 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
type EscalatedRole = string;
type AuthorizationResource =
	| 'Initiative'
	| 'ExternalInitiative'
	| 'StageHistory'
	| 'Dependency'
	| 'MonthlyUpdate';
type AuthorizationAction = 'Create' | 'Read' | 'Update' | 'Archive' | 'Delete';

type MvpAuthorizationInput = {
	resource: AuthorizationResource;
	action: AuthorizationAction;
	initiative_id?: string;
};

type MvpAuthorizationResult = {
	valid: true;
	allowed: true;
	role: AuthorizationRole;
	principalId: string;
};

type InitiativeFields = Pick<InitiativeRecord,
	'initiativeId' | 'initiativeName' | 'status' | 'type' | 'currentStage' | 'changeScale'
	| 'serviceCategory' | 'pcCategory' | 'theme' | 'peopleOutcome' | 'commissionedDate'
	| 'closureDate' | 'businessOwner' | 'lead' | 'description' | 'problemOpportunity'
	| 'changeDescription' | 'expectedBenefits'>;
type InitiativeCreateInput = InitiativeFields;
type InitiativeUpdateInput = Partial<InitiativeFields> & { initiativeRecordId: string };
type InitiativeStatusChangeInput = {
	initiativeRecordId: string;
	newStatus: InitiativeRecord['status'];
	reason?: string;
	notes?: string;
};
type InitiativeArchiveInput = {
	initiativeRecordId: string;
	reason?: string;
	notes?: string;
};
type InitiativeDeleteInput = {
	initiativeRecordId: string;
	confirmation: 'DELETE';
};
type InitiativeStatusChangeResult = {
	valid: true;
	noOp: boolean;
	initiative: InitiativeRecord;
	statusHistory?: StatusHistoryRecord;
};
type InitiativeMutationResult = {
	valid: true;
	initiative: { id: string; initiativeId: string; status: InitiativeRecord['status'] };
	statusHistory?: StatusHistoryRecord;
};
type InitiativeDeleteResult = {
	valid: true;
	initiativeId: string;
	deleted: {
		StatusHistory: number;
		InitiativeAssignment: number;
		Dependency: number;
		MonthlyUpdate: number;
		StageHistory: number;
		Initiative: number;
	};
};
type DependencyFields = Pick<DependencyRecord,
	'dependencyId' | 'initiative_id' | 'target_initiative_id' | 'target_external_initiative_id'
	| 'target_type' | 'dependencyType' | 'criticality' | 'status' | 'notes'>;
type DependencyCreateInput = DependencyFields;
type DependencyUpdateInput = Partial<DependencyFields> & { dependencyRecordId: string; initiative_id: string };
type StageHistoryFields = Pick<StageHistoryRecord, 'initiative_id' | 'stage' | 'startDate' | 'endDate' | 'actualDate' | 'notes'>;
type StageHistoryCreateInput = {
	initiative_id: string;
	stage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
	notes: string;
	startDate: string;
	endDate?: string;
	actualDate?: string;
};
type StageHistoryUpdateInput = Partial<Omit<StageHistoryCreateInput, 'initiative_id'>> & {
	stageHistoryRecordId: string;
	initiative_id: string;
};
type MonthlyUpdateFields = Pick<MonthlyUpdateRecord,
	'initiative_id' | 'reportingMonth' | 'deliveryConfidence' | 'resourcingCapacity'
	| 'dependenciesDecisions' | 'benefitsChangeImpact' | 'commentary' | 'nextActions'>;
type MonthlyUpdateUpsertInput = Omit<MonthlyUpdateFields, 'reportingMonth'> & {
	reportingMonth: string;
};

type AuthorizationConfiguration = {
	issuer: string;
	audience: string;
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
const initiativeStatuses = ['Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed', 'Archived'] as const;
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

function decodeJwtPayload(accessToken: string): Record<string, unknown> {
	const tokenParts = accessToken.split('.');
	const payload = tokenParts[1];
	if (tokenParts.length !== 3 || !payload) {
		reject('The authenticated token does not contain a claims payload.');
	}

	try {
		const decoded = Buffer.from(payload, 'base64url').toString('utf8');
		const claims: unknown = JSON.parse(decoded);
		if (!claims || typeof claims !== 'object' || Array.isArray(claims)) {
			reject('The authenticated token claims are invalid.');
		}

		return claims as Record<string, unknown>;
	} catch {
		reject('The authenticated token claims are invalid.');
	}
}

function getStringClaim(claims: Record<string, unknown>, claimName: string): string {
	const value = claims[claimName];
	if (typeof value !== 'string' || value.trim().length === 0) {
		reject(`The authenticated token is missing ${claimName}.`);
	}

	return value.trim();
}

function getOptionalFirstStringClaim(claims: Record<string, unknown>, claimNames: string[]): string | undefined {
	for (const claimName of claimNames) {
		const value = claims[claimName];
		if (typeof value === 'string' && value.trim().length > 0) {
			return value.trim();
		}
	}

	return undefined;
}

function getAuthenticatedEmail(claims: Record<string, unknown>): string {
	const directEmail = typeof claims.email === 'string' ? claims.email : undefined;
	if (directEmail?.trim()) {
		const email = directEmail.trim().toLocaleLowerCase();
		if (email !== 'unknown') return email;
	}

	const attributes = claims.xms_attr;
	if (attributes && typeof attributes === 'object' && !Array.isArray(attributes)) {
		for (const value of Object.values(attributes as Record<string, unknown>)) {
			if (value && typeof value === 'object' && !Array.isArray(value)) {
				const managedEmail = (value as Record<string, unknown>).rfn_email;
				if (typeof managedEmail === 'string' && managedEmail.trim()) {
					const email = managedEmail.trim().toLocaleLowerCase();
					if (email !== 'unknown') return email;
				}
			}
		}
	}

	reject('The authenticated token is missing a trusted email claim.');
}

function getConfiguredSecret(
	context: RayfinContext<IdentifierDataSchema>,
	name: 'RAYFIN_ENTRA_ISSUER' | 'RAYFIN_ENTRA_AUDIENCE',
): string | undefined {
	try {
		const value = context.Secrets?.[name];
		return typeof value === 'string' ? value.trim() : undefined;
	} catch (error) {
		if (!(error instanceof UserDataFunctionInvalidInputError)) throw error;
		return undefined;
	}
}

function getConfiguredAuthorization(context: RayfinContext<IdentifierDataSchema>): AuthorizationConfiguration {
	const issuer = getConfiguredSecret(context, 'RAYFIN_ENTRA_ISSUER') ?? process.env.RAYFIN_ENTRA_ISSUER?.trim();
	const audience = getConfiguredSecret(context, 'RAYFIN_ENTRA_AUDIENCE') ?? process.env.RAYFIN_ENTRA_AUDIENCE?.trim();
	console.info('[authorization] configuration presence', {
		issuerPresent: Boolean(issuer),
		audiencePresent: Boolean(audience),
	});
	if (!issuer || !audience) {
		reject('Authorization configuration is incomplete. RAYFIN_ENTRA_ISSUER and RAYFIN_ENTRA_AUDIENCE are required.');
	}

	try {
		const issuerUrl = new URL(issuer);
		if (issuerUrl.protocol !== 'https:') {
			reject('RAYFIN_ENTRA_ISSUER must be an HTTPS URL.');
		}
	} catch {
		reject('RAYFIN_ENTRA_ISSUER must be a valid HTTPS URL.');
	}

	return { issuer, audience };
}

function validateAuthenticatedToken(context: RayfinContext<IdentifierDataSchema>): {
	email: string;
	principalId?: string;
	displayName?: string;
	upn: string;
} {
	const claims = decodeJwtPayload(context.accessToken);
	const authorization = getConfiguredAuthorization(context);
	if (claims.iss !== authorization.issuer) {
		reject('The authenticated token issuer is not trusted.');
	}

	const audienceClaim = claims.aud;
	const audiences = typeof audienceClaim === 'string'
		? [audienceClaim]
		: Array.isArray(audienceClaim) && audienceClaim.every((value) => typeof value === 'string')
			? audienceClaim
			: [];
	if (!audiences.includes(authorization.audience)) {
		reject('The authenticated token audience is not trusted.');
	}

	if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp) || claims.exp <= Math.floor(Date.now() / 1000)) {
		reject('The authenticated token is expired or has no valid expiration.');
	}

	const email = getAuthenticatedEmail(claims);
	return {
		email,
		principalId: getOptionalFirstStringClaim(claims, ['sub']),
		displayName: getOptionalFirstStringClaim(claims, ['name', 'preferred_username', 'upn']),
		upn: getOptionalFirstStringClaim(claims, ['preferred_username', 'upn']) ?? email,
	};
}

async function getCallerAuthorization(context: RayfinContext<IdentifierDataSchema>): Promise<{
	email: string;
	principalId?: string;
	displayName?: string;
	upn?: string;
	roles: Set<AuthorizationRole>;
	escalatedRoles: Set<EscalatedRole>;
	}> {
	const identity = validateAuthenticatedToken(context);
	const { email, principalId, displayName, upn } = identity;
	const data = context.getDataClient();
	const roleRows = (await data.UserRole
		.select(['email', 'role', 'active'])
		.first(1000)
		.execute())
		.filter((row) => row.active && typeof row.email === 'string' && normalizeEmployeeRoleEmail(row.email) === email);
	const employeeRoleRows = data.EmployeeRole
		? (await data.EmployeeRole
			.select(['email', 'role', 'active'])
			.first(1000)
			.execute())
			.filter((row) => row.active && typeof row.email === 'string' && normalizeEmployeeRoleEmail(row.email) === email)
		: [];

	const roles = new Set<AuthorizationRole>();
	const escalatedRoles = new Set<EscalatedRole>();
	for (const row of roleRows) {
		if (row.active && (row.role === 'Portfolio Administrator' || row.role === 'Initiative Owner' || row.role === 'Viewer')) {
			roles.add(row.role);
		}
	}
	for (const row of employeeRoleRows) {
		if (row.active && typeof row.role === 'string' && row.role.trim()) escalatedRoles.add(row.role.trim().toLowerCase());
	}

	if (roles.size === 0 && escalatedRoles.size === 0) {
		reject('No active application role is assigned to the authenticated email.');
	}

return { email, principalId, displayName, upn, roles, escalatedRoles };
}

const bootstrapAdministratorEmail = 'raymond.devera@corrections.govt.nz';
const bootstrapAdministratorKey = 'initial-portfolio-administrator';

export const bootstrapAdministrator = async (
	_contextInput: Record<string, never>,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<{ valid: true; userRole: UserRoleRecord }> => {
	const identity = validateAuthenticatedToken(context);
	if (identity.email !== bootstrapAdministratorEmail) {
		reject('Bootstrap is restricted to the approved administrator email.');
	}

	const existingAdministrators = await context.getDataClient().UserRole
		.where({ role: { eq: 'Portfolio Administrator' }, active: { eq: true } })
		.first(1)
		.execute();
	if (existingAdministrators.length > 0) {
		reject('Bootstrap is already complete because an active Portfolio Administrator exists.');
	}

	const timestamp = new Date();
	try {
		await context.getDataClient().AuthorizationBootstrap.create({
			key: bootstrapAdministratorKey,
			...auditFields(identity.principalId ?? identity.email, timestamp),
		});
	} catch (error) {
		console.error('[bootstrapAdministrator] AuthorizationBootstrap.create failed', {
			name: error instanceof Error ? error.name : typeof error,
			message: error instanceof Error ? error.message : String(error),
			code: error && typeof error === 'object' && 'code' in error ? error.code : undefined,
		});
		reject('Bootstrap is already in progress or has already completed.');
	}

	const userRole = await context.getDataClient().UserRole.create({
		email: bootstrapAdministratorEmail,
		role: 'Portfolio Administrator',
		active: true,
		principalId: identity.principalId,
		displayName: identity.displayName,
		...auditFields(identity.principalId ?? identity.email, timestamp),
	});
	console.info('[bootstrapAdministrator] created first Portfolio Administrator', {
		email: bootstrapAdministratorEmail,
		principalId: identity.principalId ?? null,
	});
	return { valid: true, userRole };
};

export const temporaryRepairAdministrator = async (
	_contextInput: Record<string, never>,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<{ valid: true; userRole: UserRoleRecord }> => {
	const identity = validateAuthenticatedToken(context);
	if (identity.email !== bootstrapAdministratorEmail) {
		reject('Temporary administrator repair is restricted to the approved administrator email.');
	}

	const existingAdministrators = await context.getDataClient().UserRole
		.where({ role: { eq: 'Portfolio Administrator' }, active: { eq: true } })
		.first(1)
		.execute();
	if (existingAdministrators.length > 0) {
		reject('Temporary administrator repair refused because an active Portfolio Administrator exists.');
	}

	const timestamp = new Date();
	const userRole = await context.getDataClient().UserRole.create({
		email: bootstrapAdministratorEmail,
		role: 'Portfolio Administrator',
		active: true,
		principalId: identity.principalId,
		displayName: identity.displayName,
		...auditFields(identity.principalId ?? identity.email, timestamp),
	});
	console.info('[temporaryRepairAdministrator] temporary repair created Portfolio Administrator', {
		email: bootstrapAdministratorEmail,
		principalId: identity.principalId ?? null,
	});
	return { valid: true, userRole };
};

export const getBootstrapStatus = async (
	_input: Record<string, never>,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<{
	authorizationBootstrapCount: number;
	authorizationBootstrapRecords: AuthorizationBootstrapRecord[];
	raymondUserRoleRecords: UserRoleRecord[];
	activePortfolioAdministratorCount: number;
}> => {
	const data = context.getDataClient();
	const authorizationBootstrapAllRecords = await data.AuthorizationBootstrap.where({}).execute();
	const authorizationBootstrapRecords = await data.AuthorizationBootstrap
		.where({ key: { eq: 'initial-portfolio-administrator' } })
		.execute();
	const raymondUserRoleRecords = await data.UserRole
		.where({ email: { eq: 'raymond.devera@corrections.govt.nz' } })
		.execute();
	const activePortfolioAdministrators = await data.UserRole
		.where({ role: { eq: 'Portfolio Administrator' }, active: { eq: true } })
		.execute();

	return {
		authorizationBootstrapCount: authorizationBootstrapAllRecords.length,
		authorizationBootstrapRecords,
		raymondUserRoleRecords,
		activePortfolioAdministratorCount: activePortfolioAdministrators.length,
	};
};

async function isOwnedInitiative(
	context: RayfinContext<IdentifierDataSchema>,
	email: string,
	initiativeId: string | undefined,
): Promise<boolean> {
	if (!initiativeId) return false;
	const assignments = await context.getDataClient().InitiativeAssignment
		.where({ initiative_id: { eq: initiativeId }, email: { eq: email }, active: { eq: true }, assignmentRole: { eq: 'Owner' } })
		.first(1)
		.execute();
	return assignments.length > 0;
}

async function isActionAllowed(
	context: RayfinContext<IdentifierDataSchema>,
	caller: { email: string; roles: Set<AuthorizationRole> },
	input: MvpAuthorizationInput,
): Promise<boolean> {
	if (caller.roles.has('Portfolio Administrator')) {
		return true;
	}

	if (input.action === 'Read') {
		return true;
	}

	if (caller.roles.has('Initiative Owner') && input.resource === 'Initiative' && input.action === 'Create') {
		return true;
	}

	if (!caller.roles.has('Initiative Owner') || !await isOwnedInitiative(context, caller.email, input.initiative_id)) {
		return false;
	}

	return input.resource === 'Initiative'
		? input.action === 'Update'
		: input.resource === 'ExternalInitiative'
			? input.action === 'Update'
			: input.resource === 'StageHistory'
				? input.action === 'Create' || input.action === 'Update'
				: input.resource === 'Dependency'
					? input.action === 'Create' || input.action === 'Update' || input.action === 'Archive'
					: input.resource === 'MonthlyUpdate'
						? input.action === 'Create' || input.action === 'Update'
						: false;
}

type AuthorizedWrite = {
	email: string;
	principalId?: string;
	displayName?: string;
	upn?: string;
	roles: Set<AuthorizationRole>;
	escalatedRoles: Set<EscalatedRole>;
};

type EmployeeRoleGrantInput = { email: string; role: string };
type EmployeeRoleRevokeInput = { employeeRoleRecordId: string };
type UserRoleGrantInput = { email: string; role: AuthorizationRole };
type UserRoleRevokeInput = { userRoleRecordId: string };

function normalizeEmployeeRoleEmail(email: string): string {
	const normalized = email.trim().toLowerCase();
	if (!normalized || !normalized.includes('@') || normalized.length > 320) reject('email must be a valid email address.');
	return normalized;
}

function normalizeEmployeeRoleName(role: string): string {
	const normalized = role.trim().toLowerCase();
	if (!normalized || normalized.length > 100 || !/^[a-z][a-z0-9-]*$/.test(normalized)) reject('role must use lowercase letters, numbers, and hyphens.');
	if (normalized === 'system-admin') reject('system-admin may only be granted through the approved SQL administration process.');
	return normalized;
}

async function authorizeEmployeeRoleAdministration(context: RayfinContext<IdentifierDataSchema>): Promise<AuthorizedWrite> {
	const caller = await getCallerAuthorization(context);
	if (!caller.escalatedRoles.has('business-admin') && !caller.escalatedRoles.has('system-admin')) {
		reject('Employee role administration requires business-admin or system-admin.');
	}
	return caller;
}

async function authorizeUserRoleAdministration(
	context: RayfinContext<IdentifierDataSchema>,
	operation: 'list' | 'mutate',
): Promise<AuthorizedWrite> {
	const caller = await getCallerAuthorization(context);
	if (operation === 'mutate' && !caller.escalatedRoles.has('system-admin')) {
		reject('UserRole grants and revocations require system-admin.');
	}
	if (operation === 'list' && !caller.escalatedRoles.has('business-admin') && !caller.escalatedRoles.has('system-admin')) {
		reject('UserRole administration requires business-admin or system-admin.');
	}
	return caller;
}

function normalizeUserRoleName(role: string): AuthorizationRole {
	if (role === 'Portfolio Administrator' || role === 'Initiative Owner' || role === 'Viewer') return role;
	reject('role must be Portfolio Administrator, Initiative Owner, or Viewer.');
}

async function writeUserRoleChangeHistory(
	context: RayfinContext<IdentifierDataSchema>,
	caller: AuthorizedWrite,
	change: Omit<UserRoleChangeHistoryRecord, 'id' | 'actorEmail' | 'actorPrincipalId' | 'actorEmployeeRole' | 'timestamp'>,
): Promise<void> {
	await context.getDataClient().UserRoleChangeHistory.create({
		...change,
		actorEmail: caller.email,
		actorPrincipalId: caller.principalId ?? caller.email,
		actorEmployeeRole: caller.escalatedRoles.has('system-admin') ? 'system-admin' : 'business-admin',
		timestamp: new Date(),
	});
}

async function authorizeWrite(
	context: RayfinContext<IdentifierDataSchema>,
	resource: AuthorizationResource,
	action: AuthorizationAction,
	initiative_id?: string,
): Promise<AuthorizedWrite> {
	const caller = await getCallerAuthorization(context);
	if (!await isActionAllowed(context, caller, { resource, action, initiative_id })) {
		reject(`${action} is not permitted for ${resource}.`);
	}

	return caller;
}

function auditFields(actor: string, timestamp: Date): {
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
	updatedBy: string;
} {
	return { createdAt: timestamp, updatedAt: timestamp, createdBy: actor, updatedBy: actor };
}

function auditActor(caller: Pick<AuthorizedWrite, 'email' | 'upn' | 'principalId'>): string {
	return caller.email ?? caller.upn ?? caller.principalId ?? 'Unknown user';
}

function parseOptionalDate(value: string | undefined, fieldName: string): Date | undefined {
	const timestamp = parseDate(value, fieldName);
	return timestamp === undefined ? undefined : new Date(timestamp);
}

function normalizeInitiativeClassification(input: {
	serviceCategory: string;
	pcCategory: string;
	theme: string;
	peopleOutcome: string;
}): Pick<InitiativeRecord, 'serviceCategory' | 'pcCategory' | 'theme' | 'peopleOutcome'> {
	return {
		serviceCategory: normalizeLookupValue(input.serviceCategory, 'serviceCategory', serviceCategories, {
			'enable an positive workplace': 'Enable a Positive Workplace',
		}),
		pcCategory: normalizeLookupValue(input.pcCategory, 'pcCategory', pcCategories),
		theme: normalizeLookupValue(input.theme, 'theme', themes, {
			'clear, connected and effective p&c services': 'Clear, Connected & Effective Services',
			'fair, equitable and sustainable employment conditions.': 'Fair, Equitable and Sustainable Employment Conditions',
			'safe, positive and respectful workplaces': 'Safe, Positive & Respectful Workplaces',
			'workforce, mobility, progression and talent': 'Workforce, Mobility, Progression & Talent',
			'capability and leadership development': 'Capability & Leadership Development',
			'capability and leadership development (also teal)': 'Capability & Leadership Development',
		}),
		peopleOutcome: normalizeLookupValue(input.peopleOutcome, 'peopleOutcome', peopleOutcomes),
	};
}

const initiativeEditableFields = [
	'initiativeName',
	'type',
	'currentStage',
	'changeScale',
	'serviceCategory',
	'pcCategory',
	'theme',
	'peopleOutcome',
	'commissionedDate',
	'closureDate',
	'businessOwner',
	'lead',
	'description',
	'problemOpportunity',
	'changeDescription',
	'expectedBenefits',
] as const;

const initiativeRequiredFields = [
	'initiativeName',
	'status',
	'type',
	'currentStage',
	'changeScale',
	'serviceCategory',
	'pcCategory',
	'theme',
	'peopleOutcome',
] as const;

const initiativeEnumFields = {
	status: initiativeStatuses,
	type: ['Change Initiative', 'Service Uplift'] as const,
	currentStage: lifecycleStages,
	changeScale: ['Small', 'Medium', 'Large'] as const,
} as const;

function validationError(code: string, field: string, detail: string): never {
	reject(`VALIDATION_${code}:${field}:${detail}`);
}

function hasOwnProperty(input: object, field: PropertyKey): boolean {
	return Object.prototype.hasOwnProperty.call(input, field);
}

function validateInitiativeInput(
	input: Partial<InitiativeFields>,
	options: { requireIdentifier: boolean },
): Pick<InitiativeRecord, 'serviceCategory' | 'pcCategory' | 'theme' | 'peopleOutcome'> {
	const values = input as Record<string, unknown>;
	if (options.requireIdentifier && (!hasOwnProperty(values, 'initiativeId') || typeof values.initiativeId !== 'string' || !values.initiativeId.trim())) {
		validationError('REQUIRED', 'initiativeId', 'is required');
	}
	if (typeof values.initiativeId === 'string' && !/^PRJ-\d{3}$/.test(values.initiativeId)) {
		validationError('FORMAT', 'initiativeId', 'must match PRJ-###');
	}

	for (const field of initiativeRequiredFields) {
		if (typeof values[field] !== 'string' || !values[field].trim()) {
			validationError('REQUIRED', field, 'is required');
		}
	}

	for (const [field, approvedValues] of Object.entries(initiativeEnumFields)) {
		const value = values[field];
		if (typeof value !== 'string' || !approvedValues.includes(value as never)) {
			validationError('ENUM', field, 'is not an approved value');
		}
	}

	for (const field of ['commissionedDate', 'closureDate'] as const) {
		const value = values[field];
		if (value !== undefined && value !== null) {
			const timestamp = value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : Number.NaN;
			if (!Number.isFinite(timestamp)) validationError('DATE', field, 'must be a valid date');
		}
	}

	const commissionedDate = values.commissionedDate;
	const closureDate = values.closureDate;
	const commissionedTimestamp = commissionedDate instanceof Date
		? commissionedDate.getTime()
		: typeof commissionedDate === 'string' ? Date.parse(commissionedDate) : undefined;
	const closureTimestamp = closureDate instanceof Date
		? closureDate.getTime()
		: typeof closureDate === 'string' ? Date.parse(closureDate) : undefined;
	if (commissionedTimestamp !== undefined && closureTimestamp !== undefined && closureTimestamp < commissionedTimestamp) {
		validationError('DATE_ORDER', 'closureDate', 'must not be before commissionedDate');
	}

	const classificationInput = {
		serviceCategory: values.serviceCategory as string,
		pcCategory: values.pcCategory as string,
		theme: values.theme as string,
		peopleOutcome: values.peopleOutcome as string,
	};
	const classificationChecks = [
		['serviceCategory', serviceCategories, { 'enable an positive workplace': 'Enable a Positive Workplace' }],
		['pcCategory', pcCategories, {}],
		['theme', themes, {
			'clear, connected and effective p&c services': 'Clear, Connected & Effective Services',
			'fair, equitable and sustainable employment conditions.': 'Fair, Equitable and Sustainable Employment Conditions',
			'safe, positive and respectful workplaces': 'Safe, Positive & Respectful Workplaces',
			'workforce, mobility, progression and talent': 'Workforce, Mobility, Progression & Talent',
			'capability and leadership development': 'Capability & Leadership Development',
			'capability and leadership development (also teal)': 'Capability & Leadership Development',
		}],
		['peopleOutcome', peopleOutcomes, {}],
	] as const;
	for (const [field, approvedValues, knownVariants] of classificationChecks) {
		const normalized = classificationInput[field as keyof typeof classificationInput].trim().replace(/\s+/g, ' ').toLocaleLowerCase();
		if (!(knownVariants as Record<string, string>)[normalized] && !approvedValues.some((value) => value.toLocaleLowerCase() === normalized)) {
			validationError('CLASSIFICATION', field, 'must be an approved value');
		}
	}
	return normalizeInitiativeClassification(classificationInput);
}

function rejectImmutableInitiativeFields(input: InitiativeUpdateInput): void {
	const values = input as unknown as Record<string, unknown>;
	for (const field of ['id', 'initiativeId', 'createdAt', 'createdBy', 'status']) {
		if (hasOwnProperty(values, field)) {
			validationError('IMMUTABLE', field, 'cannot be updated through updateInitiative');
		}
	}
}

function getEditableInitiativeData(input: InitiativeUpdateInput): Partial<InitiativeFields> {
	const values = input as unknown as Record<string, unknown>;
	return Object.fromEntries(
		initiativeEditableFields
			.filter((field) => hasOwnProperty(values, field))
			.map((field) => [field, values[field]]),
	) as Partial<InitiativeFields>;
}

async function validateDependencyInput(
	input: DependencyValidationInput,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<void> {
	const data = context.getDataClient();
	if (!await data.Initiative.findById(input.initiative_id)) {
		reject('initiative_id must identify an existing Initiative.');
	}

	const hasInitiativeTarget = Boolean(input.target_initiative_id);
	const hasExternalTarget = Boolean(input.target_external_initiative_id);
	if (Number(hasInitiativeTarget) + Number(hasExternalTarget) !== 1) {
		reject('Exactly one dependency target must be populated.');
	}
	if (input.target_type === 'Initiative' && !hasInitiativeTarget) {
		reject('target_type Initiative requires target_initiative_id.');
	}
	if (input.target_type === 'External Initiative' && !hasExternalTarget) {
		reject('target_type External Initiative requires target_external_initiative_id.');
	}
	if (!dependencyTypes.includes(input.dependencyType) || !criticalities.includes(input.criticality) || !dependencyStatuses.includes(input.status)) {
		reject('Dependency type, criticality, and status must be approved values.');
	}
	if (input.target_initiative_id) {
		if (input.target_initiative_id === input.initiative_id) {
			reject('An Initiative cannot depend on itself.');
		}
		if (!await data.Initiative.findById(input.target_initiative_id)) {
			reject('target_initiative_id must identify an existing Initiative.');
		}
	}
	if (input.target_external_initiative_id && !await data.ExternalInitiative.findById(input.target_external_initiative_id)) {
		reject('target_external_initiative_id must identify an existing External Initiative.');
	}
}

function validateStageHistoryInput(input: StageHistoryValidationInput): {
	startDate: Date;
	endDate?: Date;
	actualDate?: Date;
} {
	if (!lifecycleStages.includes(input.stage)) {
		reject('stage must be Explore, Design, Deliver, or Closure.');
	}
	const startDate = parseOptionalDate(input.startDate, 'startDate');
	const endDate = parseOptionalDate(input.endDate, 'endDate');
	const actualDate = parseOptionalDate(input.actualDate, 'actualDate');
	if (!startDate) {
		reject('startDate is required and must be a valid date.');
	}
	if (endDate && endDate < startDate) {
		reject('endDate must not be before startDate.');
	}
	if (actualDate && actualDate < startDate) {
		reject('actualDate must not be before startDate.');
	}
	return { startDate, endDate, actualDate };
}

udf.func(
	'bootstrapAdministrator',
	async (_input: Record<string, never>, context: RayfinContext<IdentifierDataSchema>): Promise<{ valid: true; userRole: UserRoleRecord }> =>
		bootstrapAdministrator(_input, context),
	[],
);

udf.func(
	'temporaryRepairAdministrator',
	async (_input: Record<string, never>, context: RayfinContext<IdentifierDataSchema>): Promise<{ valid: true; userRole: UserRoleRecord }> =>
		temporaryRepairAdministrator(_input, context),
	[],
);

udf.func(
	'getBootstrapStatus',
	async (_input: Record<string, never>, context: RayfinContext<IdentifierDataSchema>) =>
		getBootstrapStatus(_input, context),
	[],
);

udf.func(
	'listEmployeeRoles',
	async (context: RayfinContext<IdentifierDataSchema>): Promise<EmployeeRoleRecord[]> => {
		await authorizeEmployeeRoleAdministration(context);
		return context.getDataClient().EmployeeRole
			.select(['id', 'email', 'role', 'active', 'principalId', 'displayName', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'])
			.where({ active: { eq: true } })
			.execute();
	},
	[],
);

udf.func(
	'listUserRoles',
	async (context: RayfinContext<IdentifierDataSchema>): Promise<UserRoleRecord[]> => {
		await authorizeUserRoleAdministration(context, 'list');
		return context.getDataClient().UserRole
			.select(['id', 'email', 'role', 'active', 'principalId', 'displayName', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy'])
			.where({ active: { eq: true } })
			.execute();
	},
	[],
);

udf.func(
	'grantUserRole',
	async (email: string, role: UserRoleGrantInput['role'], context: RayfinContext<IdentifierDataSchema>): Promise<UserRoleRecord> => {
		const caller = await authorizeUserRoleAdministration(context, 'mutate');
		const normalizedEmail = normalizeEmployeeRoleEmail(email);
		const normalizedRole = normalizeUserRoleName(role);
		const existing = await context.getDataClient().UserRole
			.select(['id', 'email', 'role', 'active', 'principalId', 'displayName'])
			.where({ email: { eq: normalizedEmail }, role: { eq: normalizedRole } })
			.first(2)
			.execute();
		if (existing.some((record) => record.active)) reject('This user already has the requested active role.');

		const timestamp = new Date();
		const actor = auditActor(caller);
		if (existing[0]) {
			const userRole = await context.getDataClient().UserRole.update(
				{ id: existing[0].id },
				{
					active: true,
					principalId: existing[0].principalId ?? caller.principalId,
					displayName: existing[0].displayName,
					updatedAt: timestamp,
					updatedBy: actor,
				},
			);
			await writeUserRoleChangeHistory(context, caller, {
				targetEmail: normalizedEmail,
				targetRole: normalizedRole,
				operation: 'reactivate',
				previousActive: false,
				newActive: true,
			});
			return userRole;
		}

		const userRole = await context.getDataClient().UserRole.create({
			email: normalizedEmail,
			role: normalizedRole,
			active: true,
			...auditFields(actor, timestamp),
		});
		await writeUserRoleChangeHistory(context, caller, {
			targetEmail: normalizedEmail,
			targetRole: normalizedRole,
			operation: 'grant',
			previousActive: false,
			newActive: true,
		});
		return userRole;
	},
	[],
);

udf.func(
	'revokeUserRole',
	async (userRoleRecordId: string, context: RayfinContext<IdentifierDataSchema>): Promise<UserRoleRecord> => {
		const caller = await authorizeUserRoleAdministration(context, 'mutate');
		const current = await context.getDataClient().UserRole
			.select(['id', 'email', 'role', 'active'])
			.where({ id: { eq: userRoleRecordId } })
			.first(1)
			.execute()
			.then((records) => records[0]);
		if (!current || !current.active) reject('userRoleRecordId does not identify an active UserRole.');
		if (current.role === 'Portfolio Administrator') {
			const activeAdministrators = await context.getDataClient().UserRole
				.where({ role: { eq: 'Portfolio Administrator' }, active: { eq: true } })
				.execute();
			if (activeAdministrators.length <= 1) reject('The final active Portfolio Administrator cannot be revoked.');
		}

		const timestamp = new Date();
		const userRole = await context.getDataClient().UserRole.update(
			{ id: current.id },
			{ active: false, updatedAt: timestamp, updatedBy: auditActor(caller) },
		);
		await writeUserRoleChangeHistory(context, caller, {
			targetEmail: current.email,
			targetRole: current.role,
			operation: 'revoke',
			previousActive: true,
			newActive: false,
		});
		return userRole;
	},
	[],
);

udf.func(
	'grantEmployeeRole',
	async (email: string, role: string, context: RayfinContext<IdentifierDataSchema>): Promise<EmployeeRoleRecord> => {
		const caller = await authorizeEmployeeRoleAdministration(context);
		const normalizedEmail = normalizeEmployeeRoleEmail(email);
		const normalizedRole = normalizeEmployeeRoleName(role);
		const existing = await context.getDataClient().EmployeeRole
			.select(['id', 'email', 'role', 'active', 'principalId', 'displayName'])
			.where({ email: { eq: normalizedEmail }, role: { eq: normalizedRole } })
			.first(2)
			.execute();
		if (existing.some((record) => record.active)) reject('This employee already has the requested role.');
		const timestamp = new Date();
		if (existing[0]) {
			return context.getDataClient().EmployeeRole.update(
				{ id: existing[0].id },
				{ active: true, updatedAt: timestamp, updatedBy: auditActor(caller) },
			);
		}
		return context.getDataClient().EmployeeRole.create({
			email: normalizedEmail,
			role: normalizedRole,
			active: true,
			...auditFields(auditActor(caller), timestamp),
		});
	},
	[],
);

udf.func(
	'revokeEmployeeRole',
	async (employeeRoleRecordId: string, context: RayfinContext<IdentifierDataSchema>): Promise<EmployeeRoleRecord> => {
		const caller = await authorizeEmployeeRoleAdministration(context);
		const current = await context.getDataClient().EmployeeRole
			.select(['id', 'email', 'role', 'active'])
			.where({ id: { eq: employeeRoleRecordId } })
			.first(1)
			.execute()
			.then((records) => records[0]);
		if (!current || !current.active) reject('employeeRoleRecordId does not identify an active employee role.');
		if (current.role === 'system-admin') reject('system-admin grants may only be changed through the approved SQL administration process.');
		const timestamp = new Date();
		return context.getDataClient().EmployeeRole.update(
			{ id: current.id },
			{ active: false, updatedAt: timestamp, updatedBy: auditActor(caller) },
		);
	},
	[],
);

async function createInitiativeRecord(
	input: InitiativeCreateInput,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<InitiativeRecord> {
	const caller = await authorizeWrite(context, 'Initiative', 'Create');
	const classification = validateInitiativeInput(input, { requireIdentifier: true });
	const timestamp = new Date();
	return context.getDataClient().Initiative.create({
		...input,
		...classification,
		...auditFields(auditActor(caller), timestamp),
	});
}

function getUatPilotWarnings(payload: UatPilotPayload): string[] {
	const warnings = ['expectedBenefits uses the explicit UAT placeholder and requires business confirmation.'];
	if (payload.initiativeId === 'PRJ-913' || payload.initiativeId === 'PRJ-914' || payload.initiativeId === 'PRJ-915') {
		warnings.push('changeDescription placeholder requires business review.');
	}
	if (!payload.commissionedDate) warnings.push('CommissionedDate is blank.');
	if (!payload.closureDate) warnings.push('ClosureDate is blank.');
	if ((payload.status === 'Active' || payload.status === 'On-hold') && payload.closureDate) warnings.push(`${payload.status} record has a ClosureDate.`);
	return warnings;
}

udf.func(
	'importUatPilotInitiative',
	async (initiativeId: string, context: RayfinContext<IdentifierDataSchema>) => {
		const payload = uatPilotPayloadById.get(initiativeId);
		if (!payload) reject('initiativeId must identify one of the approved UAT pilot records.');
		await authorizeWrite(context, 'Initiative', 'Create');
		const existing = await context.getDataClient().Initiative
			.select(['id', 'initiativeId', 'status'])
			.where({ initiativeId: { eq: payload.initiativeId } })
			.first(1)
			.execute();
		const warnings = getUatPilotWarnings(payload);
		if (existing[0]) {
			return { initiativeId: payload.initiativeId, initiativeName: payload.initiativeName, status: 'skipped' as const, warningCount: warnings.length, warnings };
		}
		try {
			const result = await createInitiativeRecord({
				...payload,
				commissionedDate: payload.commissionedDate ? new Date(payload.commissionedDate) : undefined,
				closureDate: payload.closureDate ? new Date(payload.closureDate) : undefined,
			}, context);
			return { initiativeId: payload.initiativeId, initiativeName: payload.initiativeName, status: 'created' as const, warningCount: warnings.length, warnings, id: result.id };
		} catch (error) {
			return { initiativeId: payload.initiativeId, initiativeName: payload.initiativeName, status: 'failed' as const, warningCount: warnings.length, warnings, error: error instanceof Error ? error.message : String(error) };
		}
	},
	[],
);

udf.func(
	'createInitiative',
	async (input: InitiativeCreateInput, context: RayfinContext<IdentifierDataSchema>): Promise<InitiativeRecord> => createInitiativeRecord(input, context),
	[],
);

export const updateInitiative = async (
	input: InitiativeUpdateInput,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<InitiativeRecord> => {
	const caller = await authorizeWrite(context, 'Initiative', 'Update', input.initiativeRecordId);
	const current = await context.getDataClient().Initiative
		.select([
			'id',
			'initiativeId',
			'initiativeName',
			'status',
			'businessOwner',
			'lead',
			'type',
			'currentStage',
			'changeScale',
			'serviceCategory',
			'pcCategory',
			'theme',
			'peopleOutcome',
			'commissionedDate',
			'closureDate',
			'description',
			'problemOpportunity',
			'changeDescription',
			'expectedBenefits',
			'createdAt',
			'createdBy',
			'updatedAt',
			'updatedBy',
		])
		.where({ id: { eq: input.initiativeRecordId } })
		.first(1)
		.execute()
		.then((records) => records[0]);
	if (!current) {
		reject('initiativeRecordId does not identify an existing Initiative.');
	}
	rejectImmutableInitiativeFields(input);
	const effectiveInitiative = { ...current, ...input };
	const classification = validateInitiativeInput(effectiveInitiative, { requireIdentifier: true });
	const initiativeData = getEditableInitiativeData(input);
	return context.getDataClient().Initiative.update(
		{ id: input.initiativeRecordId },
		{ ...initiativeData, ...classification, updatedAt: new Date(), updatedBy: auditActor(caller) },
	);
};

udf.func(
	'updateInitiative',
	async (
		input: InitiativeUpdateInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<InitiativeRecord> => updateInitiative(input, context),
	[],
);

export const changeInitiativeStatus = async (
	input: InitiativeStatusChangeInput,
	context: RayfinContext<IdentifierDataSchema>,
): Promise<InitiativeStatusChangeResult> => {
	const caller = await authorizeWrite(context, 'Initiative', 'Update', input.initiativeRecordId);
	if (!initiativeStatuses.includes(input.newStatus)) {
		reject('newStatus must be a valid Initiative status.');
	}
	const current = await context.getDataClient().Initiative
		.select(['id', 'initiativeId', 'status'])
		.where({ id: { eq: input.initiativeRecordId } })
		.first(1)
		.execute()
		.then((records) => records[0]);
	if (!current) {
		reject('initiativeRecordId does not identify an existing Initiative.');
	}
	if (current.status === input.newStatus) {
		return { valid: true, noOp: true, initiative: current };
	}
	const changedAt = new Date();
	const initiative = await context.getDataClient().Initiative.update(
		{ id: current.id },
		{ status: input.newStatus, updatedAt: changedAt, updatedBy: auditActor(caller) },
	);
	const statusHistory = await context.getDataClient().StatusHistory.create({
		initiative_id: current.id,
		oldStatus: current.status,
		newStatus: input.newStatus,
		changedAt,
		changedByObjectId: caller.principalId ?? caller.email,
		changedByDisplayName: caller.displayName ?? caller.email,
		changedByUPN: caller.upn ?? caller.email,
		reason: input.reason,
		notes: input.notes,
	});
	return { valid: true, noOp: false, initiative, statusHistory };
};

const requirePortfolioAdministrator = (caller: AuthorizedWrite): void => {
	if (!caller.roles.has('Portfolio Administrator')) {
		reject('Archive and delete actions require the Portfolio Administrator role.');
	}
};

udf.func(
	'archiveInitiative',
	async (input: InitiativeArchiveInput, context: RayfinContext<IdentifierDataSchema>): Promise<InitiativeMutationResult> => {
		const caller = await authorizeWrite(context, 'Initiative', 'Archive', input.initiativeRecordId);
		requirePortfolioAdministrator(caller);
		const current = await context.getDataClient().Initiative
			.select(['id', 'initiativeId', 'status'])
			.where({ id: { eq: input.initiativeRecordId } })
			.first(1)
			.execute()
			.then((records) => records[0]);
		if (!current) reject('initiativeRecordId does not identify an existing Initiative.');
		if (current.status === 'Archived') return { valid: true, initiative: current };
		const changedAt = new Date();
		const initiative = await context.getDataClient().Initiative.update(
			{ id: current.id },
			{ status: 'Archived', updatedAt: changedAt, updatedBy: auditActor(caller) },
		);
		const statusHistory = await context.getDataClient().StatusHistory.create({
			initiative_id: current.id,
			oldStatus: current.status,
			newStatus: 'Archived',
			changedAt,
			changedByObjectId: caller.principalId ?? caller.email,
			changedByDisplayName: caller.displayName ?? caller.email,
			changedByUPN: caller.upn ?? caller.email,
			reason: input.reason ?? 'Archived by Portfolio Administrator.',
			notes: input.notes,
		});
		return { valid: true, initiative, statusHistory };
	},
	[],
);

udf.func(
	'deleteInitiative',
	async (input: InitiativeDeleteInput, context: RayfinContext<IdentifierDataSchema>): Promise<InitiativeDeleteResult> => {
		const caller = await authorizeWrite(context, 'Initiative', 'Delete', input.initiativeRecordId);
		requirePortfolioAdministrator(caller);
		if (input.confirmation !== 'DELETE') reject('confirmation must be DELETE.');
		const data = context.getDataClient();
		const current = await data.Initiative
			.select(['id', 'initiativeId'])
			.where({ id: { eq: input.initiativeRecordId } })
			.first(1)
			.execute()
			.then((records) => records[0]);
		if (!current) reject('initiativeRecordId does not identify an existing Initiative.');
		const deleted = {
			StatusHistory: 0,
			InitiativeAssignment: 0,
			Dependency: 0,
			MonthlyUpdate: 0,
			StageHistory: 0,
			Initiative: 0,
		};
		const statusHistory = await data.StatusHistory.where({ initiative_id: { eq: current.id } }).select(['id']).execute();
		for (const record of statusHistory) {
			await data.StatusHistory.delete({ id: record.id });
			deleted.StatusHistory += 1;
		}
		const assignments = await data.InitiativeAssignment.where({ initiative_id: { eq: current.id } }).select(['id']).execute();
		for (const record of assignments) {
			await data.InitiativeAssignment.delete({ id: record.id });
			deleted.InitiativeAssignment += 1;
		}
		const dependencies = await data.Dependency.select(['id', 'initiative_id', 'target_initiative_id']).execute();
		for (const record of dependencies.filter((item) => item.initiative_id === current.id || item.target_initiative_id === current.id)) {
			await data.Dependency.delete({ id: record.id });
			deleted.Dependency += 1;
		}
		const monthlyUpdates = await data.MonthlyUpdate.where({ initiative_id: { eq: current.id } }).select(['id']).execute();
		for (const record of monthlyUpdates) {
			await data.MonthlyUpdate.delete({ id: record.id });
			deleted.MonthlyUpdate += 1;
		}
		const stageHistory = await data.StageHistory.where({ initiative_id: { eq: current.id } }).select(['id']).execute();
		for (const record of stageHistory) {
			await data.StageHistory.delete({ id: record.id });
			deleted.StageHistory += 1;
		}
		await data.Initiative.delete({ id: current.id });
		deleted.Initiative = 1;
		return { valid: true, initiativeId: current.initiativeId, deleted };
	},
	[],
);

udf.func(
	'changeInitiativeStatus',
	async (
		input: InitiativeStatusChangeInput,
		context: RayfinContext<IdentifierDataSchema>,
	): Promise<InitiativeStatusChangeResult> => changeInitiativeStatus(input, context),
	[],
);

udf.func(
	'createDependency',
	async (input: DependencyCreateInput, context: RayfinContext<IdentifierDataSchema>): Promise<DependencyRecord> => {
		const caller = await authorizeWrite(context, 'Dependency', 'Create', input.initiative_id);
		await validateDependencyInput(input, context);
		return context.getDataClient().Dependency.create({ ...input, ...auditFields(auditActor(caller), new Date()) });
	},
	[],
);

udf.func(
	'updateDependency',
	async (input: DependencyUpdateInput, context: RayfinContext<IdentifierDataSchema>): Promise<DependencyRecord> => {
		const current = await context.getDataClient().Dependency.findById(input.dependencyRecordId);
		if (!current) {
			reject('dependencyRecordId does not identify an existing Dependency.');
		}
		const caller = await authorizeWrite(context, 'Dependency', 'Update', current.initiative_id);
		if (input.initiative_id !== current.initiative_id) {
			reject('initiative_id cannot be changed for an existing Dependency.');
		}
		if (!input.target_type || !input.dependencyType || !input.criticality || !input.status || !input.dependencyId || !input.notes) {
			reject('Dependency updates require all dependency fields.');
		}
		await validateDependencyInput(input as DependencyValidationInput, context);
		const { dependencyRecordId, ...dependencyData } = input;
		return context.getDataClient().Dependency.update(
			{ id: dependencyRecordId },
			{ ...dependencyData, updatedAt: new Date(), updatedBy: auditActor(caller) },
		);
	},
	[],
);

udf.func(
	'createStageHistory',
	async (input: StageHistoryCreateInput, context: RayfinContext<IdentifierDataSchema>): Promise<StageHistoryRecord> => {
		const caller = await authorizeWrite(context, 'StageHistory', 'Create', input.initiative_id);
		const dates = validateStageHistoryInput(input);
		if (!await context.getDataClient().Initiative.findById(input.initiative_id)) {
			reject('initiative_id must identify an existing Initiative.');
		}
		const { startDate: _startDate, endDate: _endDate, actualDate: _actualDate, ...stageData } = input;
		return context.getDataClient().StageHistory.create({ ...stageData, ...dates, ...auditFields(auditActor(caller), new Date()) });
	},
	[],
);

udf.func(
	'updateStageHistory',
	async (input: StageHistoryUpdateInput, context: RayfinContext<IdentifierDataSchema>): Promise<StageHistoryRecord> => {
		const current = await context.getDataClient().StageHistory.findById(input.stageHistoryRecordId);
		if (!current) {
			reject('stageHistoryRecordId does not identify an existing StageHistory record.');
		}
		const caller = await authorizeWrite(context, 'StageHistory', 'Update', current.initiative_id);
		if (input.initiative_id !== current.initiative_id) {
			reject('initiative_id cannot be changed for an existing StageHistory record.');
		}
		if (!input.stage || !input.startDate || !input.notes) {
			reject('StageHistory updates require stage, startDate, and notes.');
		}
		const dates = validateStageHistoryInput(input as StageHistoryValidationInput);
		const {
			stageHistoryRecordId,
			startDate: _startDate,
			endDate: _endDate,
			actualDate: _actualDate,
			...stageData
		} = input;
		return context.getDataClient().StageHistory.update(
			{ id: stageHistoryRecordId },
			{ ...stageData, ...dates, updatedAt: new Date(), updatedBy: auditActor(caller) },
		);
	},
	[],
);

udf.func(
	'upsertMonthlyUpdate',
	async (input: MonthlyUpdateUpsertInput, context: RayfinContext<IdentifierDataSchema>): Promise<MonthlyUpdateRecord> => {
		const createCaller = await authorizeWrite(context, 'MonthlyUpdate', 'Create', input.initiative_id);
		const reportingMonth = normalizeReportingMonth(input.reportingMonth);
		const existing = await context.getDataClient().MonthlyUpdate.where({
			initiative_id: { eq: input.initiative_id },
			reportingMonth: { eq: reportingMonth },
		}).first(1).execute();
		const action = existing[0] ? 'Update' : 'Create';
		const caller = action === 'Update'
			? await authorizeWrite(context, 'MonthlyUpdate', 'Update', input.initiative_id)
			: createCaller;
		const componentRAG = [
			normalizeLookupValue(input.deliveryConfidence, 'deliveryConfidence', ragValues),
			normalizeLookupValue(input.resourcingCapacity, 'resourcingCapacity', ragValues),
			normalizeLookupValue(input.dependenciesDecisions, 'dependenciesDecisions', ragValues),
			normalizeLookupValue(input.benefitsChangeImpact, 'benefitsChangeImpact', ragValues),
		] as ('Green' | 'Amber' | 'Red')[];
		const timestamp = new Date();
		const data = {
			...input,
			reportingMonth,
			overallRAG: calculateOverallRAG(componentRAG),
			...auditFields(auditActor(caller), timestamp),
		};
		return existing[0]
			? context.getDataClient().MonthlyUpdate.update({ id: existing[0].id }, data)
			: context.getDataClient().MonthlyUpdate.create(data);
	},
	[],
);

udf.func(
	'authorizeMvpAction',
	async (input: MvpAuthorizationInput, context: RayfinContext<IdentifierDataSchema>): Promise<MvpAuthorizationResult> => {
		const caller = await getCallerAuthorization(context);
		if (!await isActionAllowed(context, caller, input)) {
			reject(`${input.action} is not permitted for ${input.resource}.`);
		}

		const role = caller.roles.has('Portfolio Administrator')
			? 'Portfolio Administrator'
			: caller.roles.has('Initiative Owner')
				? 'Initiative Owner'
				: 'Viewer';

		return { valid: true, allowed: true, role, principalId: caller.principalId ?? caller.email };
	},
	[],
);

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
