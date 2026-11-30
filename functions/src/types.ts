/**
 * Function schema types for RayfinClient.
 *
 * AUTO-GENERATED — do not edit manually.
 * Re-generated automatically when function source files change.
 */

export type AppFunctionsSchema = {
	listUserRoles: {
		input: Record<string, never>;
		output: UserRoleOutput[];
	};
	grantUserRole: {
		input: { email: string; role: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer' };
		output: UserRoleOutput;
	};
	revokeUserRole: {
		input: { userRoleRecordId: string };
		output: UserRoleOutput;
	};
	listEmployeeRoles: {
		input: Record<string, never>;
		output: EmployeeRoleOutput[];
	};
	grantEmployeeRole: {
		input: { email: string; role: string };
		output: EmployeeRoleOutput;
	};
	revokeEmployeeRole: {
		input: { employeeRoleRecordId: string };
		output: EmployeeRoleOutput;
	};
	importUatPilotInitiative: {
		input: { initiativeId: string };
		output: {
			initiativeId: string;
			initiativeName: string;
			status: 'created' | 'skipped' | 'failed';
			warningCount: number;
			warnings: string[];
			id?: string;
			error?: string;
		};
	};
	bootstrapAdministrator: {
		input: Record<string, never>;
		output: {
			valid: true;
			userRole: { id: string; email: string; role: 'Portfolio Administrator'; active: true };
		};
	};
	temporaryRepairAdministrator: {
		input: Record<string, never>;
		output: {
			valid: true;
			userRole: { id: string; email: string; role: 'Portfolio Administrator'; active: true };
		};
	};
	getBootstrapStatus: {
		input: Record<string, never>;
		output: {
			authorizationBootstrapCount: number;
			authorizationBootstrapRecords: Array<{
				id: string;
				key: string;
				createdAt: string;
				updatedAt: string;
				createdBy: string;
				updatedBy: string;
			}>;
			raymondUserRoleRecords: Array<{
				id: string;
				email: string;
				role: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
				active: boolean;
				principalId?: string;
				displayName?: string;
				createdAt: string;
				updatedAt: string;
				createdBy: string;
				updatedBy: string;
			}>;
			activePortfolioAdministratorCount: number;
		};
	};
	createInitiative: {
		input: {
			initiativeId: string;
			initiativeName: string;
			status: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed';
			type: 'Change Initiative' | 'Service Uplift';
			currentStage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
			changeScale: 'Small' | 'Medium' | 'Large';
			serviceCategory: string;
			pcCategory: string;
			theme: string;
			peopleOutcome: string;
			commissionedDate?: string;
			closureDate?: string;
			businessOwner: string;
			lead: string;
			description: string;
			problemOpportunity: string;
			changeDescription: string;
			expectedBenefits: string;
		};
		output: { id: string; initiativeId: string };
	};
	updateInitiative: {
		input: Partial<AppFunctionsSchema['createInitiative']['input']> & { initiativeRecordId: string };
		output: { id: string; initiativeId: string };
	};
	changeInitiativeStatus: {
		input: {
			initiativeRecordId: string;
			newStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed';
			reason?: string;
			notes?: string;
		};
		output: {
			valid: true;
			noOp: boolean;
			initiative: { id: string; initiativeId: string; status: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' };
			statusHistory?: {
				id: string;
				initiative_id: string;
				oldStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed';
				newStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed';
				changedAt: string;
				changedByObjectId: string;
				changedByDisplayName: string;
				changedByUPN: string;
				reason?: string;
				notes?: string;
			};
		};
	};
	archiveInitiative: {
		input: { initiativeRecordId: string; reason?: string; notes?: string };
		output: {
			valid: true;
			initiative: { id: string; initiativeId: string; status: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived' };
			statusHistory?: {
				id: string;
				initiative_id: string;
				oldStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
				newStatus: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
				changedAt: string;
				changedByObjectId: string;
				changedByDisplayName: string;
				changedByUPN: string;
				reason?: string;
				notes?: string;
			};
		};
	};
	deleteInitiative: {
		input: { initiativeRecordId: string; confirmation: 'DELETE' };
		output: {
			valid: true;
			initiativeId: string;
			deleted: { StatusHistory: number; InitiativeAssignment: number; Dependency: number; MonthlyUpdate: number; StageHistory: number; Initiative: number };
		};
	};
	createDependency: {
		input: {
			dependencyId: string;
			initiative_id: string;
			target_initiative_id?: string;
			target_external_initiative_id?: string;
			target_type: 'Initiative' | 'External Initiative';
			dependencyType: 'Schedule' | 'Data' | 'Technology' | 'Policy' | 'Decision' | 'Funding' | 'Resource' | 'Capability' | 'External';
			criticality: 'Low' | 'Medium' | 'High' | 'Blocking';
			status: 'Open' | 'Resolved' | 'Archived';
			notes: string;
		};
		output: { id: string; dependencyId: string };
	};
	updateDependency: {
		input: Partial<AppFunctionsSchema['createDependency']['input']> & { dependencyRecordId: string; initiative_id: string };
		output: { id: string; dependencyId: string };
	};
	createStageHistory: {
		input: {
			initiative_id: string;
			stage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
			startDate: string;
			endDate?: string;
			actualDate?: string;
			notes: string;
		};
		output: { id: string; initiative_id: string };
	};
	updateStageHistory: {
		input: Partial<AppFunctionsSchema['createStageHistory']['input']> & { stageHistoryRecordId: string; initiative_id: string };
		output: { id: string; initiative_id: string };
	};
	upsertMonthlyUpdate: {
		input: {
			initiative_id: string;
			reportingMonth: string;
			deliveryConfidence: string;
			resourcingCapacity: string;
			dependenciesDecisions: string;
			benefitsChangeImpact: string;
			commentary: string;
			nextActions: string;
		};
		output: { id: string; initiative_id: string; reportingMonth: string; overallRAG: 'Green' | 'Amber' | 'Red' };
	};
	authorizeMvpAction: {
		input: {
			resource: 'Initiative' | 'ExternalInitiative' | 'StageHistory' | 'Dependency' | 'MonthlyUpdate';
			action: 'Create' | 'Read' | 'Update' | 'Archive' | 'Delete';
			/** Initiative Rayfin record UUID; PRJ-### is a business identifier only. */
			initiative_id?: string;
		};
		output: {
			valid: true;
			allowed: true;
			role: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
			principalId: string;
		};
	};
	validateInitiativeIdentifier: {
		input: { initiativeId: string; initiativeRecordId?: string };
		output: { valid: true };
	};
	validateExternalInitiativeIdentifier: {
		input: { externalInitiativeId: string; externalInitiativeRecordId?: string };
		output: { valid: true };
	};
	validateDependencyIdentifier: {
		input: { dependencyId: string; dependencyRecordId?: string };
		output: { valid: true };
	};
	validateDependency: {
		input: {
			initiative_id: string;
			target_initiative_id?: string;
			target_external_initiative_id?: string;
			target_type: 'Initiative' | 'External Initiative';
			dependencyType: 'Schedule' | 'Data' | 'Technology' | 'Policy' | 'Decision' | 'Funding' | 'Resource' | 'Capability' | 'External';
			criticality: 'Low' | 'Medium' | 'High' | 'Blocking';
			status: 'Open' | 'Resolved' | 'Archived';
		};
		output: { valid: true };
	};
	validateStageHistory: {
		input: {
			initiative_id: string;
			stage: 'Explore' | 'Design' | 'Deliver' | 'Closure';
			startDate: string;
			endDate?: string;
			actualDate?: string;
		};
		output: { valid: true };
	};
	validateInitiativeClassification: {
		input: { serviceCategory: string; pcCategory: string; theme: string; peopleOutcome: string };
		output: {
			valid: true;
			serviceCategory: string;
			pcCategory: string;
			theme: string;
			peopleOutcome: string;
		};
	};
	validateMonthlyUpdate: {
		input: {
			initiative_id: string;
			reportingMonth: string;
			deliveryConfidence: string;
			resourcingCapacity: string;
			dependenciesDecisions: string;
			benefitsChangeImpact: string;
			overallRAG?: string;
			monthlyUpdateRecordId?: string;
		};
		output: { valid: true; reportingMonth: string; overallRAG: 'Green' | 'Amber' | 'Red' };
	};
};

type EmployeeRoleOutput = {
	id: string;
	email: string;
	role: string;
	active: boolean;
	principalId?: string;
	displayName?: string;
	createdAt: string;
	updatedAt: string;
	createdBy: string;
	updatedBy: string;
};

type UserRoleOutput = {
	id: string;
	email: string;
	role: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
	active: boolean;
	principalId?: string;
	displayName?: string;
	createdAt: string;
	updatedAt: string;
	createdBy: string;
	updatedBy: string;
};
