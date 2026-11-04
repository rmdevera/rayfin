/**
 * Function schema types for RayfinClient.
 *
 * AUTO-GENERATED — do not edit manually.
 * Re-generated automatically when function source files change.
 *
 * If this file is not updating automatically, run:
 *   rayfin dev functions apply
 *
 * The schema is a closed object type: only the function names listed
 * below are accepted by RayfinClient.functions.<name>.invoke(...).
 * Adding, renaming, or changing the signature of a udf.func() call
 * regenerates this file and surfaces type errors at every consumer.
 *
 * IMPORTANT: This file must NOT import any Node.js packages — it is
 * resolved by the frontend app's TypeScript compiler.
 */

export type AppFunctionsSchema = {
	authorizeMvpAction: {
		input: {
			resource: 'Initiative' | 'ExternalInitiative' | 'StageHistory' | 'Dependency' | 'MonthlyUpdate' | 'MonthlyUpdateHistory';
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
		input: {
			serviceCategory: string;
			pcCategory: string;
			theme: string;
			peopleOutcome: string;
		};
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
		output: {
			valid: true;
			reportingMonth: string;
			overallRAG: 'Green' | 'Amber' | 'Red';
		};
	};
};
