import type {
	DateDimension,
	Dependency,
	ExternalInitiative,
	Initiative,
	InitiativeAlignment,
	InitiativeOutcome,
	Milestone,
	MonthlyUpdate,
	Person,
	StageHistory,
	StatusHistory,
	UserRole,
	UserRoleChangeHistory,
	EmployeeRole,
	InitiativeAssignment,
	AuthorizationBootstrap,
} from './entities.js';

export type PncPortfolioSchema = {
	Initiative: Initiative;
	StageHistory: StageHistory;
	StatusHistory: StatusHistory;
	UserRole: UserRole;
	UserRoleChangeHistory: UserRoleChangeHistory;
	EmployeeRole: EmployeeRole;
	InitiativeAssignment: InitiativeAssignment;
	AuthorizationBootstrap: AuthorizationBootstrap;
	ExternalInitiative: ExternalInitiative;
	Dependency: Dependency;
	Milestone: Milestone;
	MonthlyUpdate: MonthlyUpdate;
	InitiativeAlignment: InitiativeAlignment;
	InitiativeOutcome: InitiativeOutcome;
	Person: Person;
	DateDimension: DateDimension;
};

export type InitiativeMvpAttributes = Pick<
	Initiative,
	'serviceCategory' | 'pcCategory' | 'theme' | 'peopleOutcome'
>;

export type DependencyMvpAttributes = Pick<
	Dependency,
	'initiative_id' | 'target_initiative_id' | 'target_external_initiative_id' | 'target_type' | 'dependencyType' | 'criticality' | 'status' | 'notes'
>;

export type MonthlyUpdateUniquenessKey = Pick<
	MonthlyUpdate,
	'initiative_id' | 'reportingMonth'
>;