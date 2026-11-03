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
} from './entities.js';

export type PncPortfolioSchema = {
	Initiative: Initiative;
	StageHistory: StageHistory;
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