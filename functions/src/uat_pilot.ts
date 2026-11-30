export type UatPilotPayload = {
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

export const uatPilotPayloads: readonly UatPilotPayload[] = [
	{
		initiativeId: 'PRJ-910', initiativeName: '[UAT] Sexual Harrassment Elimination Response', status: 'Active', type: 'Change Initiative', currentStage: 'Deliver', changeScale: 'Large',
		serviceCategory: 'Enable a Positive Workplace', pcCategory: 'People Policies & Protocols Uplift', theme: 'Safe, Positive & Respectful Workplaces', peopleOutcome: 'Decrease in Staff Inappropriate Behavior',
		businessOwner: 'Rebecca Powell', lead: 'Rachel Fluke', description: 'Organisational plan to eliminate sexual harassment', problemOpportunity: 'Response to Litmus Report', changeDescription: 'Behavioural change coupled with strengthened processes & policies.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2025-08-25', closureDate: '2027-06-30',
	},
	{
		initiativeId: 'PRJ-911', initiativeName: '[UAT] HRQMS - Phase 2', status: 'Backlog', type: 'Change Initiative', currentStage: 'Explore', changeScale: 'Small',
		serviceCategory: 'Enable a Positive Workplace', pcCategory: 'People Policies & Protocols Uplift', theme: 'Clear, Connected & Effective Services', peopleOutcome: 'Decrease in Staff Inappropriate Behavior',
		businessOwner: 'Deirdre Monaghan', lead: 'Nicki Page', description: 'Phase 2 will include Implementation of HRQMS and establish sufficient controls, assurance and governance to enable the HRQMS to be functional and sustainable in the business-as-usual environment', problemOpportunity: 'No problem as such, this is a new initiative', changeDescription: 'HQRMS Phase 2. Once people policies are published we move to phase 2', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.',
	},
	{
		initiativeId: 'PRJ-912', initiativeName: '[UAT] End2End', status: 'Backlog', type: 'Change Initiative', currentStage: 'Explore', changeScale: 'Large',
		serviceCategory: 'Build Workforce Capability', pcCategory: 'P&C Digital Enablement Modernisation', theme: 'Clear, Connected & Effective Services', peopleOutcome: 'Increased Workforce Professionalism',
		businessOwner: 'Deirdre Monaghan', lead: 'Deirdre Monaghan', description: 'Exploring current people processes against SAP - Success Factors. Discovery phase producing an assessment document.', problemOpportunity: 'Digital integration to improve employee experience and service delivery', changeDescription: 'No change with this phase - analysis work only requiring some groups within P&C to contribute to the assessment.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.',
	},
	{
		initiativeId: 'PRJ-913', initiativeName: '[UAT] People Plan Refresh', status: 'Active', type: 'Service Uplift', currentStage: 'Design', changeScale: 'Small',
		serviceCategory: 'Enable and Assure the People System', pcCategory: 'Management Information Reporting', theme: 'Clear, Connected & Effective Services', peopleOutcome: 'Increased Workforce Professionalism',
		businessOwner: 'Michelle Hooper', lead: 'Jo Knight', description: 'A refresh of the people plan in order to integrate safety and create greater clarity of the purpose of the people plan and in connecting the work that we all do', problemOpportunity: 'Incorporate HSW/Safety outcome. CI of governance and assurance.', changeDescription: 'Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2026-02-01', closureDate: '2026-07-21',
	},
	{
		initiativeId: 'PRJ-914', initiativeName: '[UAT] Functional Planning', status: 'Completed', type: 'Service Uplift', currentStage: 'Closure', changeScale: 'Small',
		serviceCategory: 'Enable and Assure the People System', pcCategory: 'Management Information Reporting', theme: 'Clear, Connected & Effective Services', peopleOutcome: 'Increased Workforce Professionalism',
		businessOwner: 'Michelle Hooper', lead: 'Jo Knight', description: 'Supporting SLT in baseline FY26/27 Opex budgets', problemOpportunity: 'Functional Planning', changeDescription: 'Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2026-04-01', closureDate: '2026-06-26',
	},
	{
		initiativeId: 'PRJ-915', initiativeName: '[UAT] B22 Closure', status: 'Active', type: 'Service Uplift', currentStage: 'Deliver', changeScale: 'Medium',
		serviceCategory: 'Enable and Assure the People System', pcCategory: 'Management Information Reporting', theme: 'Clear, Connected & Effective Services', peopleOutcome: 'Increased Workforce Professionalism',
		businessOwner: 'Michelle Hooper', lead: 'Jo Knight', description: 'B22 Closure report & transition to people investment fund', problemOpportunity: 'B22 Closure report & transition to people investment fund', changeDescription: 'Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2025-06-30', closureDate: '2026-10-30',
	},
	{
		initiativeId: 'PRJ-916', initiativeName: '[UAT] New Code of Conduct', status: 'Completed', type: 'Change Initiative', currentStage: 'Closure', changeScale: 'Large',
		serviceCategory: 'Enable a Positive Workplace', pcCategory: 'People Policies & Protocols Uplift', theme: 'Safe, Positive & Respectful Workplaces', peopleOutcome: 'Decrease in Staff Inappropriate Behavior',
		businessOwner: 'Deirdre Monaghan', lead: 'Aira Ebue', description: 'Rollout of revised code to all workers at org', problemOpportunity: 'CI – Prepare digital rollout while supporting leaders to engage & educate their people', changeDescription: 'Need to be able to demonstrate that we have made our best efforts to ensure staff are aware that the Code has been revised .', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2025-06-30', closureDate: '2026-06-30',
	},
	{
		initiativeId: 'PRJ-917', initiativeName: '[UAT] Kōrero Whakawhanke P2', status: 'Cancelled', type: 'Change Initiative', currentStage: 'Deliver', changeScale: 'Small',
		serviceCategory: 'Build Workforce Capability', pcCategory: 'Talent Management Service Enhancement', theme: 'Workforce, Mobility, Progression & Talent', peopleOutcome: 'Improved Employee Engagement',
		businessOwner: 'Jo Evans', lead: 'Rosie Horsfall', description: 'Enhance KW app and dashboard to include employee led initiation. Incorporate links to other tools e.g. workload, leave report (CPP only).', problemOpportunity: 'Currently only Managers can initiate KW. Opportunity to empower staff by allowing the ability for either the manager or staff member to initiate KW in the app.', changeDescription: 'Enhance KW app and dashboard to include employee led initation. Incorporate links to other tools e.g. workload, leave report (CPP only).', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2025-09-01', closureDate: '2026-06-30',
	},
	{
		initiativeId: 'PRJ-918', initiativeName: '[UAT] Learning Approach', status: 'On-hold', type: 'Change Initiative', currentStage: 'Design', changeScale: 'Small',
		serviceCategory: 'Build Workforce Capability', pcCategory: 'Capability Uplift', theme: 'Capability & Leadership Development', peopleOutcome: 'Improved Workforce Capability',
		businessOwner: 'Dan Giles', lead: 'Rowan Patching', description: 'Overarching framework that describes “how I learn and develop at Ara Poutama Aotearoa” to all employees', problemOpportunity: 'Learning Approach No current overarching framework defining how people learn at APA', changeDescription: 'Emailed Rowan', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2025-10-06', closureDate: '2026-12-30',
	},
	{
		initiativeId: 'PRJ-919', initiativeName: '[UAT] Staff Awards & Recognition System', status: 'On-hold', type: 'Change Initiative', currentStage: 'Deliver', changeScale: 'Medium',
		serviceCategory: 'Enable and Assure the People System', pcCategory: 'Management Information Reporting', theme: 'Safe, Positive & Respectful Workplaces', peopleOutcome: 'Improved Employee Engagement',
		businessOwner: 'Jo Evans', lead: 'Emma Tuetenberg', description: 'Review of the Awards and Recognition System to identify areas for improvement.', problemOpportunity: 'The current system is not sustainable and cannot reliably support the annual awards cycle in its current form. The opportunity is to shift from improving parts to designing a coherent system.', changeDescription: 'A sustainable Awards and Recognition system stewardship and service model.', expectedBenefits: 'UAT pilot placeholder: expected benefits require business confirmation.', commissionedDate: '2026-02-01', closureDate: '2026-06-30',
	},
];

export const uatPilotPayloadById = new Map(uatPilotPayloads.map((payload) => [payload.initiativeId, payload]));