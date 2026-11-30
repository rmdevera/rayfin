import {
  authenticated,
  boolean,
  date,
  decimal,
  entity,
  int,
  many,
  one,
  set,
  text,
  uuid,
} from '@microsoft/rayfin-core';

type AuditFields = {
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
};

@entity()
@authenticated('*')
export class EmployeeRole implements AuditFields {
  @uuid() id!: string;
  @text({ max: 320 }) email!: string;
  @text({ max: 100 }) role!: string;
  @boolean() active!: boolean;
  @text({ max: 200, optional: true }) principalId?: string;
  @text({ max: 200, optional: true }) displayName?: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 320 }) createdBy!: string;
  @text({ max: 320 }) updatedBy!: string;
}

@entity()
@authenticated(['create', 'read', 'update'])
export class Initiative implements AuditFields {
  @uuid() id!: string;
  @text({ max: 20, unique: true }) initiativeId!: string;
  @text({ max: 200 }) initiativeName!: string;
  @set('Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed', 'Archived') status!: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
  @set('Change Initiative', 'Service Uplift') type!: 'Change Initiative' | 'Service Uplift';
  @set('Explore', 'Design', 'Deliver', 'Closure') currentStage!: 'Explore' | 'Design' | 'Deliver' | 'Closure';
  @set('Small', 'Medium', 'Large') changeScale!: 'Small' | 'Medium' | 'Large';
  @text({ max: 200 }) serviceCategory!: string;
  @text({ max: 200 }) pcCategory!: string;
  @text({ max: 200 }) theme!: string;
  @text({ max: 200 }) peopleOutcome!: string;
  @date({ optional: true }) commissionedDate?: Date;
  @date({ optional: true }) closureDate?: Date;
  @text({ max: 200 }) businessOwner!: string;
  @text({ max: 200 }) lead!: string;
  @text({ max: 4000 }) description!: string;
  @text({ max: 4000 }) problemOpportunity!: string;
  @text({ max: 4000 }) changeDescription!: string;
  @text({ max: 4000 }) expectedBenefits!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
  @many(() => MonthlyUpdate) monthlyUpdates?: MonthlyUpdate[];
  @many(() => StatusHistory) statusHistory?: StatusHistory[];
  @many(() => StageHistory) stageHistory?: StageHistory[];
  @many(() => Milestone) milestones?: Milestone[];
  @many(() => Dependency) dependencies?: Dependency[];
  @many(() => InitiativeOutcome) outcomes?: InitiativeOutcome[];
  @many(() => InitiativeAlignment) alignments?: InitiativeAlignment[];
}

@entity()
@authenticated('*')
export class StageHistory implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @set('Explore', 'Design', 'Deliver', 'Closure') stage!: 'Explore' | 'Design' | 'Deliver' | 'Closure';
  @date() startDate!: Date;
  @date({ optional: true }) endDate?: Date;
  @date({ optional: true }) actualDate?: Date;
  @text({ max: 2000 }) notes!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated(['create', 'read'])
export class StatusHistory {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @set('Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed', 'Archived') oldStatus!: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
  @set('Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed', 'Archived') newStatus!: 'Backlog' | 'Active' | 'On-hold' | 'Cancelled' | 'Completed' | 'Archived';
  @date() changedAt!: Date;
  @text({ max: 200 }) changedByObjectId!: string;
  @text({ max: 200 }) changedByDisplayName!: string;
  @text({ max: 320 }) changedByUPN!: string;
  @text({ max: 2000, optional: true }) reason?: string;
  @text({ max: 4000, optional: true }) notes?: string;
}

@entity()
@authenticated('*')
export class ExternalInitiative implements AuditFields {
  @uuid() id!: string;
  @text({ max: 20, unique: true }) externalInitiativeId!: string;
  @text({ max: 200 }) externalInitiativeName!: string;
  @text({ max: 200 }) externalBusinessOwner!: string;
  @text({ max: 200 }) externalLead!: string;
  @set('Explore', 'Design', 'Deliver', 'Closure') currentStage!: 'Explore' | 'Design' | 'Deliver' | 'Closure';
  @set('Small', 'Medium', 'Large') changeScale!: 'Small' | 'Medium' | 'Large';
  @text({ max: 4000 }) notes!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class Dependency implements AuditFields {
  @uuid() id!: string;
  @text({ max: 20, unique: true }) dependencyId!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @uuid({ optional: true }) target_initiative_id?: string;
  @one(() => Initiative, { optional: true }) targetInitiative?: Initiative;
  @uuid({ optional: true }) target_external_initiative_id?: string;
  @one(() => ExternalInitiative, { optional: true }) targetExternalInitiative?: ExternalInitiative;
  @set('Initiative', 'External Initiative') target_type!: 'Initiative' | 'External Initiative';
  @set('Initiative', 'External Initiative') relatedEntityType?: 'Initiative' | 'External Initiative';
  @text({ max: 36, optional: true }) relatedEntityId?: string;
  @set('Schedule', 'Data', 'Technology', 'Policy', 'Decision', 'Funding', 'Resource', 'Capability', 'External') dependencyType!: 'Schedule' | 'Data' | 'Technology' | 'Policy' | 'Decision' | 'Funding' | 'Resource' | 'Capability' | 'External';
  @set('Low', 'Medium', 'High', 'Blocking') criticality!: 'Low' | 'Medium' | 'High' | 'Blocking';
  @set('Open', 'Resolved', 'Archived') status!: 'Open' | 'Resolved' | 'Archived';
  @text({ max: 2000 }) notes!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class Milestone implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @text({ max: 200 }) milestoneName!: string;
  @date() plannedDate!: Date;
  @date({ optional: true }) actualDate?: Date;
  @text({ max: 2000 }) milestoneNotes!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class MonthlyUpdate implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @date() reportingMonth!: Date;
  @set('Green', 'Amber', 'Red') deliveryConfidence!: 'Green' | 'Amber' | 'Red';
  @set('Green', 'Amber', 'Red') resourcingCapacity!: 'Green' | 'Amber' | 'Red';
  @set('Green', 'Amber', 'Red') dependenciesDecisions!: 'Green' | 'Amber' | 'Red';
  @set('Green', 'Amber', 'Red') benefitsChangeImpact!: 'Green' | 'Amber' | 'Red';
  @set('Green', 'Amber', 'Red') overallRAG!: 'Green' | 'Amber' | 'Red';
  @text({ max: 4000 }) commentary!: string;
  @text({ max: 4000 }) nextActions!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class InitiativeAlignment implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @text({ max: 200 }) serviceCategory!: string;
  @text({ max: 200 }) pCCategory!: string;
  @text({ max: 200 }) theme!: string;
  @text({ max: 200 }) priorityArea!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class InitiativeOutcome implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @text({ max: 200 }) outcomeName!: string;
  @text({ max: 4000 }) outcomeDescription!: string;
  @text({ max: 1000 }) successMeasure!: string;
  @decimal({ optional: true }) targetValue?: number;
  @decimal({ optional: true }) actualValue?: number;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class Person implements AuditFields {
  @uuid() id!: string;
  @text({ max: 200 }) displayName!: string;
  @text({ max: 320, unique: true }) email!: string;
  @set('Administrator', 'Portfolio Manager', 'Business Owner', 'Viewer') role!: 'Administrator' | 'Portfolio Manager' | 'Business Owner' | 'Viewer';
  @boolean() isActive!: boolean;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 200 }) createdBy!: string;
  @text({ max: 200 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class UserRole implements AuditFields {
  @uuid() id!: string;
  @text({ max: 320 }) email!: string;
  @set('Portfolio Administrator', 'Initiative Owner', 'Viewer') role!: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
  @boolean() active!: boolean;
  @text({ max: 200, optional: true }) principalId?: string;
  @text({ max: 200, optional: true }) displayName?: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 320 }) createdBy!: string;
  @text({ max: 320 }) updatedBy!: string;
}

@entity()
@authenticated('*')
export class UserRoleChangeHistory {
  @uuid() id!: string;
  @text({ max: 320 }) targetEmail!: string;
  @set('Portfolio Administrator', 'Initiative Owner', 'Viewer') targetRole!: 'Portfolio Administrator' | 'Initiative Owner' | 'Viewer';
  @set('grant', 'reactivate', 'revoke') operation!: 'grant' | 'reactivate' | 'revoke';
  @text({ max: 320 }) actorEmail!: string;
  @text({ max: 320 }) actorPrincipalId!: string;
  @text({ max: 100 }) actorEmployeeRole!: string;
  @date() timestamp!: Date;
  @boolean() previousActive!: boolean;
  @boolean() newActive!: boolean;
}

@entity()
@authenticated('read')
export class InitiativeAssignment implements AuditFields {
  @uuid() id!: string;
  @uuid() initiative_id!: string;
  @one(() => Initiative) initiative!: Initiative;
  @text({ max: 320 }) email!: string;
  @boolean() active!: boolean;
  @set('Owner') assignmentRole!: 'Owner';
  @text({ max: 200, optional: true }) principalId?: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 320 }) createdBy!: string;
  @text({ max: 320 }) updatedBy!: string;
}

@entity()
@authenticated('read')
export class AuthorizationBootstrap implements AuditFields {
  @uuid() id!: string;
  @text({ max: 100, unique: true }) key!: string;
  @date() createdAt!: Date;
  @date() updatedAt!: Date;
  @text({ max: 320 }) createdBy!: string;
  @text({ max: 320 }) updatedBy!: string;
}

@entity()
@authenticated('read')
export class DateDimension {
  @uuid() id!: string;
  @date() date!: Date;
  @int() year!: number;
  @int() monthNumber!: number;
  @text({ max: 20 }) monthName!: string;
  @int() quarterNumber!: number;
  @int() fiscalYear!: number;
}
