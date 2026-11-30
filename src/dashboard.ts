import type { Initiative, StatusHistory } from '../data/entities.js';
import type { AppFunctionsSchema } from '../functions/src/types.js';

const openModalButton = document.querySelector<HTMLButtonElement>('#open-modal');
const searchInput = document.querySelector<HTMLInputElement>('#search-input');
const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('.filter-button')];
const mobileMenu = document.querySelector<HTMLButtonElement>('.mobile-menu');
const sidebar = document.querySelector<HTMLElement>('.sidebar');
const workplanRows = document.querySelector<HTMLTableSectionElement>('#workplan-rows');
const listViewElements = [...document.querySelectorAll<HTMLElement>('[data-list-view]')];
const detailView = document.querySelector<HTMLElement>('#initiative-detail');
const detailHeading = document.querySelector<HTMLElement>('#initiative-detail .detail-heading');
const detailState = document.querySelector<HTMLElement>('#initiative-detail-state');
const detailBackButton = document.querySelector<HTMLButtonElement>('[data-back-to-list]');
const createView = document.querySelector<HTMLElement>('#initiative-create');
const editHeading = document.querySelector<HTMLElement>('#initiative-create .create-heading');
const adminView = document.querySelector<HTMLElement>('#employee-role-admin');
const userRoleView = document.querySelector<HTMLElement>('#user-role-admin');
const adminState = document.querySelector<HTMLElement>('#employee-role-state');
const adminRows = document.querySelector<HTMLTableSectionElement>('#employee-role-rows');
const adminForm = document.querySelector<HTMLFormElement>('#employee-role-form');
const adminFeedback = document.querySelector<HTMLElement>('#employee-role-feedback');
const adminNavButton = document.querySelector<HTMLButtonElement>('[data-open-employee-role-admin]');
const adminBackButton = document.querySelector<HTMLButtonElement>('[data-back-to-overview]');
const userRoleLoadingState = document.querySelector<HTMLElement>('#user-role-state');
const userRoleRows = document.querySelector<HTMLTableSectionElement>('#user-role-rows');
const userRoleForm = document.querySelector<HTMLFormElement>('#user-role-form');
const userRoleFeedback = document.querySelector<HTMLElement>('#user-role-feedback');
const userRoleSearch = document.querySelector<HTMLInputElement>('#user-role-search');
const userRoleNavButton = document.querySelector<HTMLButtonElement>('[data-open-user-role-admin]');
const uatImportView = document.querySelector<HTMLElement>('#uat-import');
const uatImportNavButton = document.querySelector<HTMLButtonElement>('[data-open-uat-import]');
const uatImportBackButton = document.querySelector<HTMLButtonElement>('[data-back-to-overview-uat-import]');
const uatImportRunButton = document.querySelector<HTMLButtonElement>('[data-run-uat-import]');
const uatImportState = document.querySelector<HTMLElement>('#uat-import-state');
const uatImportProgress = document.querySelector<HTMLElement>('#uat-import-progress');
const uatImportSummary = document.querySelector<HTMLElement>('#uat-import-summary');
const uatImportRows = document.querySelector<HTMLTableSectionElement>('#uat-import-rows');
const userRoleBackButton = document.querySelector<HTMLButtonElement>('[data-back-to-overview-user-role]');
const createForm = document.querySelector<HTMLFormElement>('#initiative-create-form');
const createCancelButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-cancel-create]')];
const createResetButton = document.querySelector<HTMLButtonElement>('[data-reset-create]');
const validationSummary = document.querySelector<HTMLElement>('#initiative-validation-summary');
const savePlaceholder = document.querySelector<HTMLElement>('#initiative-save-placeholder');
const createSubmitButton = createForm?.querySelector<HTMLButtonElement>('[data-create-submit]');
const detailFeedback = document.querySelector<HTMLElement>('#initiative-operation-feedback');
const editInitiativeButton = document.querySelector<HTMLButtonElement>('[data-edit-initiative]');
const openStatusButton = document.querySelector<HTMLButtonElement>('[data-open-status-change]');
const archiveInitiativeButton = document.querySelector<HTMLButtonElement>('[data-archive-initiative]');
const statusPanel = document.querySelector<HTMLElement>('#status-change-panel');
const statusForm = document.querySelector<HTMLFormElement>('#initiative-status-form');
const statusSelect = document.querySelector<HTMLSelectElement>('#status-change-value');
const statusSubmitButton = statusForm?.querySelector<HTMLButtonElement>('[data-status-submit]');
const statusCancelButton = statusForm?.querySelector<HTMLButtonElement>('[data-status-cancel]');
const statusValidationSummary = document.querySelector<HTMLElement>('#status-validation-summary');
const statusFeedback = document.querySelector<HTMLElement>('#status-change-feedback');
const historyState = document.querySelector<HTMLElement>('#status-history-state');
const historyRows = document.querySelector<HTMLTableSectionElement>('#status-history-rows');
const dashboardMetrics = {
  total: document.querySelector<HTMLElement>('#metric-total'),
  active: document.querySelector<HTMLElement>('#metric-active'),
  planned: document.querySelector<HTMLElement>('#metric-planned'),
  onHold: document.querySelector<HTMLElement>('#metric-on-hold'),
  completed: document.querySelector<HTMLElement>('#metric-completed'),
  completionRate: document.querySelector<HTMLElement>('#metric-completion-rate'),
  focusRate: document.querySelector<HTMLElement>('#focus-rate'),
  focusCaption: document.querySelector<HTMLElement>('#focus-caption'),
  statusCounts: {
    backlog: document.querySelector<HTMLElement>('#status-count-backlog'),
    active: document.querySelector<HTMLElement>('#status-count-active'),
    onHold: document.querySelector<HTMLElement>('#status-count-on-hold'),
    completed: document.querySelector<HTMLElement>('#status-count-completed'),
    cancelled: document.querySelector<HTMLElement>('#status-count-cancelled'),
  },
};
const dashboardMetricsState = document.querySelector<HTMLElement>('#dashboard-metrics-state');
const workplansPanel = document.querySelector<HTMLElement>('#workplans');
const dashboardSurfaces = {
  status: document.querySelector<HTMLElement>('#status-distribution'),
  pipeline: document.querySelector<HTMLElement>('#initiative-pipeline'),
  scale: document.querySelector<HTMLElement>('#scale-breakdown'),
  activity: document.querySelector<HTMLTableSectionElement>('#recent-activity-rows'),
  owners: document.querySelector<HTMLTableSectionElement>('#owner-summary-rows'),
  quality: document.querySelector<HTMLElement>('#data-quality-summary'),
};
let initiativeState: Initiative[] = [];
let selectedInitiativeId: string | null = null;
let selectedFilter = 'All';
let currentDetailStatus: Initiative['status'] | null = null;
let currentDetailInitiative: Initiative | null = null;
let createFormMode: 'create' | 'edit' = 'create';
type EmployeeRole = AppFunctionsSchema['listEmployeeRoles']['output'][number];
let employeeRoleState: EmployeeRole[] = [];
type UserRole = AppFunctionsSchema['listUserRoles']['output'][number];
let userRoleState: UserRole[] = [];
let currentUserRole = '';
type UatImportResult = AppFunctionsSchema['importUatPilotInitiative']['output'];
let uatImportResults: UatImportResult[] = [];

type CreateField =
  | 'initiativeId'
  | 'initiativeName'
  | 'status'
  | 'type'
  | 'currentStage'
  | 'changeScale'
  | 'businessOwner'
  | 'lead'
  | 'serviceCategory'
  | 'pcCategory'
  | 'theme'
  | 'peopleOutcome'
  | 'commissionedDate'
  | 'closureDate'
  | 'description'
  | 'problemOpportunity'
  | 'changeDescription'
  | 'expectedBenefits';

const requiredCreateFields: CreateField[] = [
  'initiativeId', 'initiativeName', 'status', 'type', 'currentStage', 'changeScale',
  'serviceCategory', 'pcCategory', 'theme', 'peopleOutcome',
];
const editableInitiativeFields: CreateField[] = [
  'initiativeName', 'type', 'currentStage', 'changeScale', 'businessOwner', 'lead',
  'serviceCategory', 'pcCategory', 'theme', 'peopleOutcome', 'commissionedDate', 'closureDate',
  'description', 'problemOpportunity', 'changeDescription', 'expectedBenefits',
];
const createFieldLabels: Record<CreateField, string> = {
  initiativeId: 'Initiative ID', initiativeName: 'Initiative name', status: 'Status', type: 'Type',
  currentStage: 'Current stage', changeScale: 'Change scale', businessOwner: 'Business owner', lead: 'Lead',
  serviceCategory: 'Service category', pcCategory: 'P&C category', theme: 'Theme', peopleOutcome: 'People outcome',
  commissionedDate: 'Commissioned date', closureDate: 'Closure date', description: 'Initiative Overview and Intended Scope',
  problemOpportunity: 'Problem or opportunity', changeDescription: 'Expected Change to be Delivered', expectedBenefits: 'Expected benefits',
};

const createErrors = new Map<CreateField, string>();
const statusValues: Initiative['status'][] = ['Backlog', 'Active', 'On-hold', 'Cancelled', 'Completed'];
const statusErrors = new Map<'newStatus', string>();

const formatDate = (value: Date | string | undefined, includeTime = false) => {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : new Intl.DateTimeFormat('en-NZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
};

const formatText = (value: string | undefined) => value?.trim() || 'Not provided';
const formatAuditIdentity = (value: string | undefined) => {
  const identity = value?.trim();
  if (!identity) return 'Not provided';
  return identity.includes('/users/') ? `Legacy principal (${identity})` : identity;
};

const statusClass = (status: Initiative['status']) => {
  if (status === 'Active' || status === 'Completed') return 'status-track';
  if (status === 'On-hold') return 'status-risk';
  return 'status-neutral';
};

const createCell = (value: string) => {
  const cell = document.createElement('td');
  cell.textContent = value;
  return cell;
};

const setDashboardMetricsState = (state: 'loading' | 'empty' | 'error' | 'ready') => {
  if (!dashboardMetricsState) return;
  dashboardMetricsState.hidden = state === 'ready';
  dashboardMetricsState.dataset.state = state;
  dashboardMetricsState.textContent = state === 'loading'
    ? 'Loading initiative metrics...'
    : state === 'empty'
      ? 'No initiatives are available for this account.'
      : state === 'error'
        ? 'Initiative metrics could not be loaded.'
        : '';
};

const showDashboardNotification = (message: string) => {
  if (!dashboardMetricsState) return;
  dashboardMetricsState.dataset.state = 'success';
  dashboardMetricsState.textContent = message;
  dashboardMetricsState.removeAttribute('hidden');
};

const scrollToContainer = (container: HTMLElement | null) => {
  container?.scrollIntoView({ behavior: 'auto', block: 'start' });
};

const resetDashboardMetrics = () => {
  dashboardMetrics.total && (dashboardMetrics.total.textContent = '—');
  dashboardMetrics.active && (dashboardMetrics.active.textContent = '—');
  dashboardMetrics.planned && (dashboardMetrics.planned.textContent = '—');
  dashboardMetrics.onHold && (dashboardMetrics.onHold.textContent = '—');
  dashboardMetrics.completed && (dashboardMetrics.completed.textContent = '—');
  dashboardMetrics.completionRate && (dashboardMetrics.completionRate.textContent = '—');
  dashboardMetrics.focusRate && (dashboardMetrics.focusRate.textContent = '—');
  Object.values(dashboardSurfaces).forEach((surface) => surface?.replaceChildren());
};

const renderBarRows = (element: HTMLElement | null, values: Array<{ label: string; count: number }>) => {
  if (!element) return;
  const maximum = Math.max(...values.map(({ count }) => count), 1);
  element.replaceChildren(...values.map(({ label, count }) => {
    const row = document.createElement('div');
    row.className = 'dashboard-bar-row';
    const heading = document.createElement('div');
    heading.className = 'dashboard-bar-heading';
    const name = document.createElement('span');
    name.textContent = label;
    const total = document.createElement('strong');
    total.textContent = String(count);
    heading.append(name, total);
    const track = document.createElement('div');
    track.className = 'dashboard-bar-track';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((count / maximum) * 100)}%`;
    track.append(fill);
    row.append(heading, track);
    return row;
  }));
};

const renderDashboardDetail = () => {
  const countBy = (values: readonly string[], getValue: (initiative: Initiative) => string) => values.map((value) => ({
    label: value,
    count: initiativeState.filter((initiative) => getValue(initiative) === value).length,
  }));
  const pipelineLabels: Record<Initiative['currentStage'], string> = {
    Explore: 'Discovery',
    Design: 'Planning',
    Deliver: 'Delivery',
    Closure: 'Closure',
  };
  renderBarRows(dashboardSurfaces.status, countBy(['Backlog', 'Active', 'On Hold', 'Completed', 'Cancelled'], (initiative) => initiative.status === 'On-hold' ? 'On Hold' : initiative.status));
  renderBarRows(dashboardSurfaces.pipeline, countBy(['Discovery', 'Planning', 'Delivery', 'Closure'], (initiative) => pipelineLabels[initiative.currentStage]));
  renderBarRows(dashboardSurfaces.scale, countBy(['Small', 'Medium', 'Large'], (initiative) => initiative.changeScale));

  if (dashboardSurfaces.activity) {
    dashboardSurfaces.activity.replaceChildren(...[...initiativeState]
      .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())
      .slice(0, 10)
      .map((initiative) => {
        const row = document.createElement('tr');
        [initiative.initiativeId, initiative.initiativeName, initiative.status, formatDate(initiative.updatedAt)].forEach((value) => row.append(createCell(value)));
        return row;
      }));
  }

  if (dashboardSurfaces.owners) {
    const owners = new Map<string, number>();
    initiativeState.forEach((initiative) => {
      const owner = formatText(initiative.businessOwner);
      owners.set(owner, (owners.get(owner) ?? 0) + 1);
    });
    dashboardSurfaces.owners.replaceChildren(...[...owners.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, 10)
      .map(([owner, count]) => {
        const row = document.createElement('tr');
        row.append(createCell(owner), createCell(String(count)));
        return row;
      }));
  }

  if (dashboardSurfaces.quality) {
    const missingClassifications = initiativeState.filter((initiative) => !initiative.serviceCategory?.trim() || !initiative.pcCategory?.trim() || !initiative.theme?.trim() || !initiative.peopleOutcome?.trim()).length;
    dashboardSurfaces.quality.replaceChildren(...[
      ['Missing commissioned date', initiativeState.filter((initiative) => !initiative.commissionedDate).length],
      ['Missing closure date', initiativeState.filter((initiative) => !initiative.closureDate).length],
      ['Missing classifications', missingClassifications],
    ].map(([label, count]) => {
      const item = document.createElement('div');
      item.className = 'quality-item';
      item.append(createCell(String(label)), createCell(String(count)));
      return item;
    }));
  }
};

const renderDashboardMetrics = () => {
  const total = initiativeState.length;
  const active = initiativeState.filter((initiative) => initiative.status === 'Active').length;
  const planned = initiativeState.filter((initiative) => initiative.status === 'Backlog').length;
  const onHold = initiativeState.filter((initiative) => initiative.status === 'On-hold').length;
  const completed = initiativeState.filter((initiative) => initiative.status === 'Completed').length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
  dashboardMetrics.total && (dashboardMetrics.total.textContent = String(total));
  dashboardMetrics.active && (dashboardMetrics.active.textContent = String(active));
  dashboardMetrics.planned && (dashboardMetrics.planned.textContent = String(planned));
  dashboardMetrics.onHold && (dashboardMetrics.onHold.textContent = String(onHold));
  dashboardMetrics.completed && (dashboardMetrics.completed.textContent = String(completed));
  dashboardMetrics.completionRate && (dashboardMetrics.completionRate.textContent = `${completionRate}%`);
  dashboardMetrics.focusRate && (dashboardMetrics.focusRate.textContent = `${completionRate}%`);
  dashboardMetrics.focusCaption && (dashboardMetrics.focusCaption.textContent = 'of loaded initiatives completed');
  dashboardMetrics.statusCounts.backlog && (dashboardMetrics.statusCounts.backlog.textContent = String(initiativeState.filter((initiative) => initiative.status === 'Backlog').length));
  dashboardMetrics.statusCounts.active && (dashboardMetrics.statusCounts.active.textContent = String(active));
  dashboardMetrics.statusCounts.onHold && (dashboardMetrics.statusCounts.onHold.textContent = String(onHold));
  dashboardMetrics.statusCounts.completed && (dashboardMetrics.statusCounts.completed.textContent = String(completed));
  dashboardMetrics.statusCounts.cancelled && (dashboardMetrics.statusCounts.cancelled.textContent = String(initiativeState.filter((initiative) => initiative.status === 'Cancelled').length));
  const statuses: Initiative['status'][] = ['Backlog', 'Active', 'On-hold', 'Completed'];
  const counts = statuses.map((status) => initiativeState.filter((initiative) => initiative.status === status).length);
  const maximum = Math.max(...counts, 1);
  const points = counts.map((count, index) => `${index * 206},${200 - Math.round((count / maximum) * 160)}`);
  const linePath = `M${points.join(' L')}`;
  document.querySelector<SVGPathElement>('#activity-chart-line')?.setAttribute('d', linePath);
  document.querySelector<SVGPathElement>('#activity-chart-area')?.setAttribute('d', `${linePath} L620,220 L0,220 Z`);
  renderDashboardDetail();
};

const renderInitiatives = () => {
  if (!workplanRows) return;
  workplanRows.replaceChildren();
  const statusCounts = new Map<Initiative['status'], number>();
  initiativeState.forEach((initiative) => statusCounts.set(initiative.status, (statusCounts.get(initiative.status) ?? 0) + 1));

  initiativeState.forEach((initiative) => {
    const row = document.createElement('tr');
    row.dataset.status = initiative.status;
    row.dataset.initiativeId = initiative.id;
    const initiativeCell = document.createElement('td');
    const name = document.createElement('div');
    name.className = 'workplan-name';
    const badge = document.createElement('span');
    badge.className = 'plan-badge coral';
    badge.textContent = initiative.initiativeId.slice(-2);
    const summary = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = initiative.initiativeName;
    const identifier = document.createElement('small');
    identifier.textContent = initiative.initiativeId;
    summary.append(title, identifier);
    name.append(badge, summary);
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'initiative-link';
    link.dataset.initiativeId = initiative.id;
    link.setAttribute('aria-label', `Open ${initiative.initiativeName}`);
    link.append(name);
    initiativeCell.append(link);
    const statusCell = document.createElement('td');
    const status = document.createElement('span');
    status.className = `status ${statusClass(initiative.status)}`;
    status.textContent = initiative.status;
    statusCell.append(status);
    row.append(
      initiativeCell,
      statusCell,
      createCell(initiative.currentStage),
      createCell(initiative.changeScale),
      createCell(initiative.businessOwner),
      createCell(initiative.lead),
      createCell(formatDate(initiative.updatedAt)),
    );
    workplanRows.append(row);
  });

  const statuses = [...statusCounts.keys()].slice(0, filterButtons.length - 1);
  filterButtons.forEach((button, index) => {
    if (index === 0) {
      button.dataset.filter = 'All';
      button.innerHTML = `All <span>${initiativeState.length}</span>`;
      return;
    }
    const status = statuses[index - 1];
    button.dataset.filter = status ?? '__unused__';
    button.innerHTML = status ? `${status} <span>${statusCounts.get(status)}</span>` : '';
    button.hidden = !status;
  });
  applyFilters();
  window.dispatchEvent(new CustomEvent('rayfin:initiatives-rendered'));
};

const setDetailState = (state: 'loading' | 'ready' | 'not-found' | 'error') => {
  if (!detailState || !detailView) return;
  const detailContent = document.querySelector<HTMLElement>('#initiative-detail-content');
  detailState.hidden = state === 'ready';
  if (detailContent) detailContent.hidden = state !== 'ready';
  detailView.dataset.state = state;
  if (state === 'loading') detailState.textContent = 'Loading initiative...';
  if (state === 'not-found') detailState.textContent = 'This initiative could not be found.';
  if (state === 'error') detailState.textContent = 'This initiative could not be loaded. Please try again.';
};

const setDetailField = (field: string, value: string) => {
  const element = detailView?.querySelector<HTMLElement>(`[data-detail-field="${field}"]`);
  if (element) element.textContent = value;
};

const setDetailStatus = (status: Initiative['status']) => {
  const element = detailView?.querySelector<HTMLElement>('[data-detail-field="status"]');
  if (!element) return;
  element.className = `status detail-status ${statusClass(status)}`;
  element.textContent = status;
};

const setStatusFormVisibility = (isVisible: boolean) => {
  statusPanel?.toggleAttribute('hidden', !isVisible);
  openStatusButton?.toggleAttribute('hidden', isVisible);
};

const clearStatusReason = () => {
  const reasonField = statusForm?.elements.namedItem('reason');
  if (reasonField instanceof HTMLTextAreaElement || reasonField instanceof HTMLInputElement) reasonField.value = '';
};

const clearStatusFeedback = () => {
  statusErrors.clear();
  statusValidationSummary?.setAttribute('hidden', '');
  statusFeedback?.setAttribute('hidden', '');
  statusFeedback?.classList.remove('status-feedback-error', 'status-feedback-success');
  statusForm?.querySelectorAll<HTMLElement>('[data-status-error]').forEach((element) => {
    element.textContent = '';
    element.setAttribute('hidden', '');
  });
  statusForm?.querySelectorAll<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>('[name]').forEach((field) => {
    field.removeAttribute('aria-invalid');
  });
};

const renderStatusErrors = () => {
  if (!statusForm || !statusValidationSummary) return;
  statusForm.querySelectorAll<HTMLElement>('[data-status-error]').forEach((element) => {
    element.textContent = '';
    element.setAttribute('hidden', '');
  });
  statusForm.querySelectorAll<HTMLSelectElement | HTMLInputElement | HTMLTextAreaElement>('[name]').forEach((field) => {
    field.removeAttribute('aria-invalid');
  });
  if (statusErrors.size === 0) {
    statusValidationSummary.setAttribute('hidden', '');
    return;
  }
  const errorList = document.createElement('ul');
  statusErrors.forEach((message, fieldName) => {
    const field = statusForm.elements.namedItem(fieldName);
    const error = statusForm.querySelector<HTMLElement>(`[data-status-error="${fieldName}"]`);
    if (field instanceof HTMLElement) field.setAttribute('aria-invalid', 'true');
    if (error) {
      error.textContent = message;
      error.removeAttribute('hidden');
    }
    const item = document.createElement('li');
    item.textContent = message;
    errorList.append(item);
  });
  statusValidationSummary.replaceChildren(document.createTextNode('Please correct the following:'), errorList);
  statusValidationSummary.removeAttribute('hidden');
};

const setStatusSaving = (isSaving: boolean) => {
  if (!statusSubmitButton) return;
  statusSubmitButton.disabled = isSaving;
  statusSubmitButton.setAttribute('aria-busy', String(isSaving));
  statusSubmitButton.querySelector('.button-spinner')?.toggleAttribute('hidden', !isSaving);
  const label = statusSubmitButton.querySelector<HTMLElement>('[data-status-submit-label]');
  if (label) label.textContent = isSaving ? 'Updating status...' : 'Update status';
};

const statusErrorMessage = (errorMessage: string) => {
  const message = errorMessage.toLowerCase();
  if (message.includes('unauthorized') || message.includes('forbidden') || message.includes('not authorized')) {
    return 'You are not authorized to change this Initiative status.';
  }
  if (message.includes('active role') || message.includes('userrole') || message.includes('role')) {
    return 'Your account does not have an active role for changing Initiative status.';
  }
  if (message.includes('valid status') || message.includes('newstatus')) {
    return 'Select a valid Initiative status and try again.';
  }
  if (message.includes('network') || message.includes('timeout') || message.includes('failed to fetch')) {
    return 'The service could not be reached. Check your connection and try again.';
  }
  return 'The Initiative status could not be changed. Your selection is still here. Please try again.';
};

const showStatusFailure = (errorMessage: string) => {
  const message = statusErrorMessage(errorMessage);
  if (errorMessage.toLowerCase().includes('valid status') || errorMessage.toLowerCase().includes('newstatus')) {
    statusErrors.set('newStatus', message);
    renderStatusErrors();
  } else if (statusValidationSummary) {
    statusValidationSummary.replaceChildren(document.createTextNode(message));
    statusValidationSummary.removeAttribute('hidden');
  }
  if (statusFeedback) {
    statusFeedback.className = 'status-change-feedback status-feedback-error';
    statusFeedback.textContent = message;
    statusFeedback.removeAttribute('hidden');
  }
};

const renderStatusHistory = (history: StatusHistory[]) => {
  if (!historyRows) return;
  historyRows.replaceChildren();
  history.forEach((entry) => {
    const row = document.createElement('tr');
    const performedBy = entry.changedByDisplayName || entry.changedByUPN || entry.changedByObjectId;
    [entry.oldStatus, entry.newStatus, formatDate(entry.changedAt, true), performedBy, formatText(entry.reason), formatText(entry.notes)]
      .forEach((value) => row.append(createCell(value)));
    historyRows.append(row);
  });
};

const setHistoryState = (state: 'loading' | 'ready' | 'empty' | 'error') => {
  if (!historyState || !historyRows) return;
  historyState.hidden = state === 'ready';
  historyRows.closest('table')?.toggleAttribute('hidden', state !== 'ready');
  if (state === 'loading') historyState.textContent = 'Loading status history...';
  if (state === 'empty') historyState.textContent = 'No status changes have been recorded.';
  if (state === 'error') {
    historyState.textContent = 'Status history could not be loaded.';
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.className = 'text-button';
    retryButton.dataset.retryStatusHistory = 'true';
    retryButton.textContent = 'Retry';
    historyState.append(' ', retryButton);
  }
};

const renderDetail = (initiative: Initiative) => {
  currentDetailInitiative = initiative;
  currentDetailStatus = initiative.status;
  setStatusFormVisibility(false);
  clearStatusFeedback();
  setDetailField('initiativeId', formatText(initiative.initiativeId));
  setDetailField('initiativeName', formatText(initiative.initiativeName));
  setDetailStatus(initiative.status);
  const isAdministrator = currentUserRole === 'Portfolio Administrator';
  archiveInitiativeButton?.toggleAttribute('hidden', !isAdministrator || initiative.status === 'Archived');
  setDetailField('type', formatText(initiative.type));
  setDetailField('currentStage', formatText(initiative.currentStage));
  setDetailField('changeScale', formatText(initiative.changeScale));
  setDetailField('serviceCategory', formatText(initiative.serviceCategory));
  setDetailField('pcCategory', formatText(initiative.pcCategory));
  setDetailField('theme', formatText(initiative.theme));
  setDetailField('peopleOutcome', formatText(initiative.peopleOutcome));
  setDetailField('businessOwner', formatText(initiative.businessOwner));
  setDetailField('lead', formatText(initiative.lead));
  setDetailField('description', formatText(initiative.description));
  setDetailField('problemOpportunity', formatText(initiative.problemOpportunity));
  setDetailField('changeDescription', formatText(initiative.changeDescription));
  setDetailField('expectedBenefits', formatText(initiative.expectedBenefits));
  setDetailField('commissionedDate', formatDate(initiative.commissionedDate));
  setDetailField('closureDate', formatDate(initiative.closureDate));
  setDetailField('createdAt', formatDate(initiative.createdAt, true));
  setDetailField('updatedAt', formatDate(initiative.updatedAt, true));
  setDetailField('createdBy', formatAuditIdentity(initiative.createdBy));
  setDetailField('updatedBy', formatAuditIdentity(initiative.updatedBy));
  setDetailState('ready');
  scrollToContainer(detailHeading);
};

const showList = () => {
  selectedInitiativeId = null;
  detailView?.setAttribute('hidden', '');
  createView?.setAttribute('hidden', '');
  adminView?.setAttribute('hidden', '');
  userRoleView?.setAttribute('hidden', '');
  uatImportView?.setAttribute('hidden', '');
  listViewElements.forEach((element) => { element.hidden = false; });
  detailFeedback?.setAttribute('hidden', '');
  setStatusFormVisibility(false);
  clearStatusFeedback();
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Overview'));
};

const showEmployeeRoleAdmin = () => {
  listViewElements.forEach((element) => { element.hidden = true; });
  detailView?.setAttribute('hidden', '');
  createView?.setAttribute('hidden', '');
  uatImportView?.setAttribute('hidden', '');
  adminView?.removeAttribute('hidden');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Employee roles'));
};

const showUserRoleAdmin = () => {
  listViewElements.forEach((element) => { element.hidden = true; });
  detailView?.setAttribute('hidden', '');
  createView?.setAttribute('hidden', '');
  uatImportView?.setAttribute('hidden', '');
  adminView?.setAttribute('hidden', '');
  userRoleView?.removeAttribute('hidden');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('User roles'));
};

const showUatImport = () => {
  listViewElements.forEach((element) => { element.hidden = true; });
  detailView?.setAttribute('hidden', '');
  createView?.setAttribute('hidden', '');
  adminView?.setAttribute('hidden', '');
  userRoleView?.setAttribute('hidden', '');
  uatImportView?.removeAttribute('hidden');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Import UAT pilot'));
};

const showCreate = () => {
  createFormMode = 'create';
  currentDetailInitiative = null;
  createForm?.reset();
  clearCreateFeedback();
  createForm?.querySelector<HTMLInputElement>('[name="initiativeId"]')?.removeAttribute('readonly');
  createForm?.querySelector<HTMLSelectElement>('[name="status"]')?.removeAttribute('disabled');
  document.querySelector<HTMLElement>('#initiative-create-title')?.replaceChildren(document.createTextNode('Create an initiative'));
  document.querySelector<HTMLElement>('#initiative-create-intro')?.replaceChildren(document.createTextNode('Capture the essentials for a clear, connected workplan.'));
  createSubmitButton?.querySelector<HTMLElement>('[data-submit-label]')?.replaceChildren(document.createTextNode('Save initiative'));
  detailView?.setAttribute('hidden', '');
  listViewElements.forEach((element) => { element.hidden = true; });
  createView?.removeAttribute('hidden');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Create initiative'));
  scrollToContainer(createView);
  createForm?.querySelector<HTMLInputElement>('input, select, textarea')?.focus();
};

const dateInputValue = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

const showEdit = () => {
  if (!currentDetailInitiative || !createForm) return;
  createFormMode = 'edit';
  listViewElements.forEach((element) => { element.hidden = true; });
  detailView?.setAttribute('hidden', '');
  createView?.removeAttribute('hidden');
  document.querySelector<HTMLElement>('#initiative-create-title')?.replaceChildren(document.createTextNode('Edit initiative'));
  document.querySelector<HTMLElement>('#initiative-create-intro')?.replaceChildren(document.createTextNode('Update the initiative details while keeping status changes in the status workflow.'));
  createForm.querySelector<HTMLInputElement>('[name="initiativeId"]')!.value = currentDetailInitiative.initiativeId;
  createForm.querySelector<HTMLInputElement>('[name="initiativeId"]')?.setAttribute('readonly', '');
  editableInitiativeFields.forEach((fieldName) => {
    const field = createForm.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[name="${fieldName}"]`);
    if (!field) return;
    const rawValue = currentDetailInitiative[fieldName as keyof Initiative];
    const value = rawValue === undefined || rawValue === null ? '' : String(rawValue);
    field.value = fieldName === 'commissionedDate' || fieldName === 'closureDate'
      ? (value ? dateInputValue(value) : '')
      : value;
  });
  createForm.querySelector<HTMLSelectElement>('[name="status"]')?.setAttribute('disabled', '');
  createForm.querySelector<HTMLElement>('[data-submit-label]')?.replaceChildren(document.createTextNode('Save changes'));
  clearCreateFeedback();
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Edit initiative'));
  scrollToContainer(editHeading);
  createForm.querySelector<HTMLInputElement>('[name="initiativeName"]')?.focus({ preventScroll: true });
};

const setSavingState = (isSaving: boolean) => {
  if (!createSubmitButton) return;
  createSubmitButton.disabled = isSaving;
  createSubmitButton.setAttribute('aria-busy', String(isSaving));
  createSubmitButton.querySelector('.button-spinner')?.toggleAttribute('hidden', !isSaving);
  const label = createSubmitButton.querySelector<HTMLElement>('[data-submit-label]');
  if (label) label.textContent = isSaving ? (createFormMode === 'edit' ? 'Saving changes...' : 'Saving initiative...') : (createFormMode === 'edit' ? 'Save changes' : 'Save initiative');
};

const createPayload = (): AppFunctionsSchema['createInitiative']['input'] => {
  if (!createForm) throw new Error('Create form is unavailable.');
  const formData = new FormData(createForm);
  const read = (field: CreateField) => String(formData.get(field) ?? '').trim();
  const payload: AppFunctionsSchema['createInitiative']['input'] = {
    initiativeId: read('initiativeId'),
    initiativeName: read('initiativeName'),
    status: read('status') as AppFunctionsSchema['createInitiative']['input']['status'],
    type: read('type') as AppFunctionsSchema['createInitiative']['input']['type'],
    currentStage: read('currentStage') as AppFunctionsSchema['createInitiative']['input']['currentStage'],
    changeScale: read('changeScale') as AppFunctionsSchema['createInitiative']['input']['changeScale'],
    serviceCategory: read('serviceCategory'),
    pcCategory: read('pcCategory'),
    theme: read('theme'),
    peopleOutcome: read('peopleOutcome'),
    businessOwner: read('businessOwner'),
    lead: read('lead'),
    description: read('description'),
    problemOpportunity: read('problemOpportunity'),
    changeDescription: read('changeDescription'),
    expectedBenefits: read('expectedBenefits'),
  };
  const commissionedDate = read('commissionedDate');
  const closureDate = read('closureDate');
  if (commissionedDate) payload.commissionedDate = commissionedDate;
  if (closureDate) payload.closureDate = closureDate;
  return payload;
};

const updatePayload = (): AppFunctionsSchema['updateInitiative']['input'] => {
  if (!selectedInitiativeId) throw new Error('The selected Initiative is no longer available.');
  const { status: _status, initiativeId: _initiativeId, ...editableFields } = createPayload();
  return { initiativeRecordId: selectedInitiativeId, ...editableFields };
};

const businessErrorMessage = (errorMessage: string) => {
  const message = errorMessage.toLowerCase();
  if (message.includes('unique') || message.includes('already exists') || message.includes('duplicate')) {
    return 'This Initiative ID is already in use. Choose a different ID.';
  }
  if (message.includes('classification') || message.includes('servicecategory') || message.includes('pccategory') || message.includes('peopleoutcome')) {
    return 'One or more classification values are not recognized. Check the classification fields.';
  }
  if (message.includes('unauthorized') || message.includes('forbidden') || message.includes('not authorized')) {
    return `You are not authorized to ${createFormMode === 'edit' ? 'edit' : 'create'} an Initiative.`;
  }
  if (message.includes('active role') || message.includes('userrole') || message.includes('role')) {
    return `Your account does not have an active role for ${createFormMode === 'edit' ? 'editing' : 'creating'} Initiatives.`;
  }
  if (message.includes('network') || message.includes('timeout') || message.includes('failed to fetch')) {
    return 'The service could not be reached. Check your connection and try again.';
  }
  return 'The Initiative could not be saved. Your entries are still here. Please try again.';
};

const showCreateFailure = (errorMessage: string) => {
  const message = businessErrorMessage(errorMessage);
  if (errorMessage.toLowerCase().includes('unique') || errorMessage.toLowerCase().includes('duplicate')) {
    createErrors.set('initiativeId', message);
    renderCreateErrors();
  } else if (errorMessage.toLowerCase().includes('classification') || errorMessage.toLowerCase().includes('servicecategory') || errorMessage.toLowerCase().includes('pccategory') || errorMessage.toLowerCase().includes('theme') || errorMessage.toLowerCase().includes('peopleoutcome')) {
    createErrors.set('serviceCategory', message);
    renderCreateErrors();
  } else {
    validationSummary?.replaceChildren(document.createTextNode(message));
    validationSummary?.removeAttribute('hidden');
  }
  if (savePlaceholder) {
    savePlaceholder.className = 'save-placeholder save-feedback-error';
    savePlaceholder.textContent = message;
    savePlaceholder.removeAttribute('hidden');
  }
};

const showDetail = (initiativeId: string) => {
  selectedInitiativeId = initiativeId;
  listViewElements.forEach((element) => { element.hidden = true; });
  detailView?.removeAttribute('hidden');
  setDetailState('loading');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Initiative detail'));
  window.dispatchEvent(new CustomEvent<string>('rayfin:initiative-selected', { detail: selectedInitiativeId }));
};

openModalButton?.addEventListener('click', showCreate);

const clearCreateFeedback = () => {
  createErrors.clear();
  validationSummary?.setAttribute('hidden', '');
  savePlaceholder?.setAttribute('hidden', '');
  if (savePlaceholder) savePlaceholder.className = 'save-placeholder';
  createForm?.querySelectorAll<HTMLElement>('[data-field-error]').forEach((element) => {
    element.textContent = '';
    element.setAttribute('hidden', '');
  });
  createForm?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]').forEach((field) => {
    field.removeAttribute('aria-invalid');
  });
};

const validateCreateForm = () => {
  createErrors.clear();
  if (!createForm) return createErrors;
  const getValue = (field: CreateField) => String(new FormData(createForm).get(field) ?? '').trim();
  requiredCreateFields.filter((field) => createFormMode === 'create' || field !== 'status').forEach((field) => {
    if (!getValue(field)) createErrors.set(field, `${createFieldLabels[field]} is required.`);
  });
  const initiativeId = getValue('initiativeId');
  if (initiativeId && !/^PRJ-\d{3}$/u.test(initiativeId)) {
    createErrors.set('initiativeId', 'Initiative ID must match PRJ-###.');
  }
  const commissionedDate = getValue('commissionedDate');
  const closureDate = getValue('closureDate');
  if (commissionedDate && Number.isNaN(new Date(commissionedDate).getTime())) {
    createErrors.set('commissionedDate', 'Enter a valid commissioned date.');
  }
  if (closureDate && Number.isNaN(new Date(closureDate).getTime())) {
    createErrors.set('closureDate', 'Enter a valid closure date.');
  }
  if (commissionedDate && closureDate && closureDate < commissionedDate) {
    createErrors.set('closureDate', 'Closure date must not be before commissioned date.');
  }
  return createErrors;
};

const renderCreateErrors = () => {
  if (!createForm || !validationSummary) return;
  createForm.querySelectorAll<HTMLElement>('[data-field-error]').forEach((element) => {
    element.textContent = '';
    element.setAttribute('hidden', '');
  });
  createForm.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]').forEach((field) => {
    field.removeAttribute('aria-invalid');
  });
  if (createErrors.size === 0) {
    validationSummary.setAttribute('hidden', '');
    return;
  }
  const errorList = document.createElement('ul');
  createErrors.forEach((message, fieldName) => {
    const field = createForm.elements.namedItem(fieldName);
    const error = createForm.querySelector<HTMLElement>(`[data-field-error="${fieldName}"]`);
    if (field instanceof HTMLElement) field.setAttribute('aria-invalid', 'true');
    if (error) {
      error.textContent = message;
      error.removeAttribute('hidden');
    }
    const item = document.createElement('li');
    item.textContent = `${createFieldLabels[fieldName]}: ${message}`;
    errorList.append(item);
  });
  validationSummary.replaceChildren(document.createTextNode('Please correct the following fields:'), errorList);
  validationSummary.removeAttribute('hidden');
};

createForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  clearCreateFeedback();
  validateCreateForm();
  renderCreateErrors();
  if (createErrors.size > 0) {
    const firstInvalid = createForm.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalid?.focus();
    return;
  }
  setSavingState(true);
  if (createFormMode === 'edit') {
    window.dispatchEvent(new CustomEvent('rayfin:update-initiative-request', { detail: { payload: updatePayload() } }));
  } else {
    window.dispatchEvent(new CustomEvent('rayfin:create-initiative-request', { detail: { payload: createPayload() } }));
  }
});

window.addEventListener('rayfin:create-initiative-result', (event) => {
  const result = (event as CustomEvent<
    | { success: true; result: AppFunctionsSchema['createInitiative']['output'] }
    | { success: false; error: { message: string } }
  >).detail;
  setSavingState(false);
  if (result.success === false) {
    showCreateFailure(result.error.message);
    return;
  }
  const confirmation = `Initiative ${result.result.initiativeId} was created successfully.`;
  if (savePlaceholder) {
    savePlaceholder.className = 'save-placeholder save-feedback-success';
    savePlaceholder.textContent = confirmation;
    savePlaceholder.removeAttribute('hidden');
  }
  if (detailFeedback) {
    detailFeedback.textContent = confirmation;
    detailFeedback.removeAttribute('hidden');
  }
  showList();
  showDashboardNotification(confirmation);
});

window.addEventListener('rayfin:update-initiative-result', (event) => {
  const result = (event as CustomEvent<
    | { success: true; result: AppFunctionsSchema['updateInitiative']['output'] }
    | { success: false; error: { message: string } }
  >).detail;
  setSavingState(false);
  if (result.success === false) {
    showCreateFailure(result.error.message);
    return;
  }
  if (detailFeedback) {
    detailFeedback.className = 'operation-feedback operation-feedback-success';
    detailFeedback.textContent = 'Initiative was updated successfully.';
    detailFeedback.removeAttribute('hidden');
  }
  showList();
  showDashboardNotification('Initiative was updated successfully.');
});

openStatusButton?.addEventListener('click', () => {
  clearStatusFeedback();
  clearStatusReason();
  setStatusFormVisibility(true);
  if (statusSelect && currentDetailStatus) statusSelect.value = currentDetailStatus;
  scrollToContainer(statusPanel);
  statusSelect?.focus({ preventScroll: true });
});

statusCancelButton?.addEventListener('click', () => {
  setStatusFormVisibility(false);
  clearStatusReason();
  clearStatusFeedback();
});

statusForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  clearStatusFeedback();
  const formData = new FormData(statusForm);
  const newStatus = String(formData.get('newStatus') ?? '').trim();
  if (!newStatus) statusErrors.set('newStatus', 'Select a new status.');
  else if (!statusValues.includes(newStatus as Initiative['status'])) statusErrors.set('newStatus', 'Select a valid Initiative status.');
  renderStatusErrors();
  if (statusErrors.size > 0) {
    statusForm.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  if (!selectedInitiativeId) {
    showStatusFailure('The selected Initiative is no longer available.');
    return;
  }
  setStatusSaving(true);
  window.dispatchEvent(new CustomEvent('rayfin:status-change-request', {
    detail: {
      payload: {
        initiativeRecordId: selectedInitiativeId,
        newStatus: newStatus as AppFunctionsSchema['changeInitiativeStatus']['input']['newStatus'],
        reason: String(formData.get('reason') ?? '').trim() || undefined,
        notes: String(formData.get('notes') ?? '').trim() || undefined,
      },
    },
  }));
});

statusForm?.addEventListener('input', () => {
  statusFeedback?.setAttribute('hidden', '');
  statusErrors.clear();
  renderStatusErrors();
});

window.addEventListener('rayfin:status-change-result', (event) => {
  const result = (event as CustomEvent<
    | { success: true; result: AppFunctionsSchema['changeInitiativeStatus']['output'] }
    | { success: false; error: { message: string } }
  >).detail;
  setStatusSaving(false);
  if (result.success === false) {
    showStatusFailure(result.error.message);
    return;
  }
  setStatusFormVisibility(false);
  clearStatusReason();
  const confirmation = result.result.noOp
    ? 'The Initiative was already at that status. No change was made.'
    : `Initiative status changed to ${result.result.initiative.status}.`;
  if (detailFeedback) {
    detailFeedback.className = result.result.noOp ? 'operation-feedback' : 'operation-feedback operation-feedback-success';
    detailFeedback.textContent = confirmation;
    detailFeedback.removeAttribute('hidden');
  }
  showList();
  showDashboardNotification(confirmation);
});

window.addEventListener('rayfin:status-history-loading', () => setHistoryState('loading'));
window.addEventListener('rayfin:status-history-loaded', (event) => {
  const history = (event as CustomEvent<StatusHistory[]>).detail;
  renderStatusHistory(history);
  setHistoryState(history.length > 0 ? 'ready' : 'empty');
});
window.addEventListener('rayfin:status-history-error', () => setHistoryState('error'));
historyState?.addEventListener('click', (event) => {
  if ((event.target as HTMLElement).dataset.retryStatusHistory === 'true' && selectedInitiativeId) {
    window.dispatchEvent(new CustomEvent<string>('rayfin:status-history-retry', { detail: selectedInitiativeId }));
  }
});

createForm?.addEventListener('input', (event) => {
  const field = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  if (!field.name) return;
  savePlaceholder?.setAttribute('hidden', '');
  validateCreateForm();
  renderCreateErrors();
});

createCancelButtons.forEach((button) => button.addEventListener('click', showList));
editInitiativeButton?.addEventListener('click', showEdit);
createResetButton?.addEventListener('click', () => {
  if (createFormMode === 'edit') {
    showEdit();
  } else {
    createForm?.reset();
  }
  clearCreateFeedback();
});

const applyFilters = () => {
  if (!searchInput || !workplanRows) return;
  const query = searchInput.value.toLowerCase().trim();
  [...workplanRows.rows].forEach((row) => {
    const matchesFilter = selectedFilter === 'All' || row.dataset.status === selectedFilter;
    const matchesSearch = row.textContent?.toLowerCase().includes(query) ?? false;
    row.hidden = !matchesFilter || !matchesSearch;
  });
};

window.addEventListener('rayfin:initiatives-loaded', (event) => {
  initiativeState = (event as CustomEvent<Initiative[]>).detail;
  setDashboardMetricsState(initiativeState.length > 0 ? 'ready' : 'empty');
  renderDashboardMetrics();
  renderInitiatives();
});
window.addEventListener('rayfin:initiatives-loading', () => {
  resetDashboardMetrics();
  setDashboardMetricsState('loading');
});
window.addEventListener('rayfin:initiatives-error', () => {
  resetDashboardMetrics();
  setDashboardMetricsState('error');
});

const renderEmployeeRoles = () => {
  if (!adminRows) return;
  adminRows.replaceChildren(...employeeRoleState.map((employeeRole) => {
    const row = document.createElement('tr');
    row.append(createCell(employeeRole.email), createCell(employeeRole.role), createCell(formatDate(employeeRole.updatedAt)));
    const actionCell = document.createElement('td');
    if (employeeRole.role !== 'system-admin') {
      const revoke = document.createElement('button');
      revoke.type = 'button';
      revoke.className = 'text-button';
      revoke.dataset.employeeRoleId = employeeRole.id;
      revoke.textContent = 'Revoke';
      actionCell.append(revoke);
    } else {
      actionCell.textContent = 'SQL only';
    }
    row.append(actionCell);
    return row;
  }));
};

const renderUserRoles = () => {
  if (!userRoleRows) return;
  const query = userRoleSearch?.value.toLowerCase().trim() ?? '';
  userRoleRows.replaceChildren(...userRoleState
    .filter((userRole) => userRole.email.toLowerCase().includes(query))
    .map((userRole) => {
      const row = document.createElement('tr');
      row.append(createCell(userRole.email), createCell(userRole.role), createCell(formatDate(userRole.updatedAt)));
      const actionCell = document.createElement('td');
      const revoke = document.createElement('button');
      revoke.type = 'button';
      revoke.className = 'text-button';
      revoke.dataset.userRoleId = userRole.id;
      revoke.dataset.userRoleLabel = `${userRole.email} as ${userRole.role}`;
      revoke.textContent = 'Revoke';
      actionCell.append(revoke);
      row.append(actionCell);
      return row;
    }));
};

window.addEventListener('rayfin:employee-roles-loading', () => {
  if (!adminState) return;
  adminState.hidden = false;
  adminState.textContent = 'Loading employee roles...';
});
window.addEventListener('rayfin:employee-roles-loaded', (event) => {
  employeeRoleState = (event as CustomEvent<EmployeeRole[]>).detail;
  if (adminState) adminState.hidden = true;
  adminNavButton?.removeAttribute('hidden');
  renderEmployeeRoles();
});
window.addEventListener('rayfin:employee-roles-error', () => {
  adminNavButton?.setAttribute('hidden', '');
  if (adminState) adminState.hidden = true;
});
window.addEventListener('rayfin:user-roles-loading', () => {
  if (!userRoleLoadingState) return;
  userRoleLoadingState.hidden = false;
  userRoleLoadingState.textContent = 'Loading UserRole assignments...';
});
window.addEventListener('rayfin:user-roles-loaded', (event) => {
  userRoleState = (event as CustomEvent<UserRole[]>).detail;
  if (userRoleLoadingState) userRoleLoadingState.hidden = true;
  userRoleNavButton?.removeAttribute('hidden');
  renderUserRoles();
});
window.addEventListener('rayfin:user-roles-error', () => {
  userRoleNavButton?.setAttribute('hidden', '');
  if (userRoleLoadingState) userRoleLoadingState.hidden = true;
});
adminNavButton?.addEventListener('click', showEmployeeRoleAdmin);
adminBackButton?.addEventListener('click', showList);
userRoleNavButton?.addEventListener('click', showUserRoleAdmin);
uatImportNavButton?.addEventListener('click', showUatImport);
uatImportBackButton?.addEventListener('click', showList);
uatImportRunButton?.addEventListener('click', () => {
  if (!window.confirm('Run the PRJ-910 to PRJ-919 UAT pilot import? Existing records will be skipped.')) return;
  uatImportResults = [];
  if (uatImportRows) uatImportRows.replaceChildren();
  if (uatImportSummary) { uatImportSummary.hidden = true; uatImportSummary.textContent = ''; }
  window.dispatchEvent(new CustomEvent('rayfin:uat-import-request'));
});
userRoleBackButton?.addEventListener('click', showList);
adminRows?.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-employee-role-id]');
  if (button?.dataset.employeeRoleId) {
    window.dispatchEvent(new CustomEvent('rayfin:employee-role-revoke-request', { detail: { employeeRoleRecordId: button.dataset.employeeRoleId } }));
  }
});
adminForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(adminForm);
  const email = String(data.get('email') ?? '').trim();
  const role = String(data.get('role') ?? '').trim();
  if (!email || !role || role.toLowerCase() === 'system-admin') {
    if (adminFeedback) {
      adminFeedback.textContent = role.toLowerCase() === 'system-admin'
        ? 'system-admin can only be granted through the approved SQL administration process.'
        : 'Email and role are required.';
      adminFeedback.removeAttribute('hidden');
    }
    return;
  }
  window.dispatchEvent(new CustomEvent('rayfin:employee-role-grant-request', { detail: { email, role } }));
  adminForm.reset();
});
userRoleRows?.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-user-role-id]');
  if (button?.dataset.userRoleId && window.confirm(`Revoke ${button.dataset.userRoleLabel ?? 'this UserRole assignment'}?`)) {
    window.dispatchEvent(new CustomEvent('rayfin:user-role-revoke-request', { detail: { userRoleRecordId: button.dataset.userRoleId } }));
  }
});
userRoleSearch?.addEventListener('input', renderUserRoles);
userRoleForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(userRoleForm);
  const email = String(data.get('email') ?? '').trim();
  const role = String(data.get('role') ?? '').trim() as UserRole['role'];
  if (!email || !role) {
    if (userRoleFeedback) {
      userRoleFeedback.textContent = 'Email and role are required.';
      userRoleFeedback.removeAttribute('hidden');
    }
    return;
  }
  window.dispatchEvent(new CustomEvent('rayfin:user-role-grant-request', { detail: { email, role } }));
  userRoleForm.reset();
});
window.addEventListener('rayfin:employee-role-result', (event) => {
  const result = (event as CustomEvent<{ success: boolean; error?: { message: string } }>).detail;
  if (!adminFeedback) return;
  adminFeedback.textContent = result.success ? 'Employee role updated.' : result.error?.message ?? 'Employee role update failed.';
  adminFeedback.removeAttribute('hidden');
});
window.addEventListener('rayfin:user-role-result', (event) => {
  const result = (event as CustomEvent<{ success: boolean; error?: { message: string } }>).detail;
  if (!userRoleFeedback) return;
  userRoleFeedback.textContent = result.success ? 'UserRole assignment updated.' : result.error?.message ?? 'UserRole update failed.';
  userRoleFeedback.removeAttribute('hidden');
});

workplanRows?.addEventListener('click', (event) => {
  const link = (event.target as HTMLElement).closest<HTMLButtonElement>('.initiative-link');
  if (link?.dataset.initiativeId) showDetail(link.dataset.initiativeId);
});

window.addEventListener('rayfin:initiative-detail-loading', () => setDetailState('loading'));
window.addEventListener('rayfin:initiative-detail-loaded', (event) => {
  const initiative = (event as CustomEvent<Initiative | null>).detail;
  if (initiative) renderDetail(initiative);
  else setDetailState('not-found');
});
window.addEventListener('rayfin:initiative-detail-error', () => setDetailState('error'));
window.addEventListener('rayfin:current-user-role', (event) => {
  currentUserRole = (event as CustomEvent<string>).detail;
  uatImportNavButton?.toggleAttribute('hidden', currentUserRole !== 'Portfolio Administrator');
  if (currentDetailInitiative) renderDetail(currentDetailInitiative);
});
window.addEventListener('rayfin:uat-import-started', (event) => {
  const total = (event as CustomEvent<{ total: number }>).detail.total;
  if (uatImportRunButton) uatImportRunButton.disabled = true;
  if (uatImportState) uatImportState.textContent = `Importing 0 of ${total} pilot records...`;
  if (uatImportProgress) uatImportProgress.setAttribute('value', '0');
});
window.addEventListener('rayfin:uat-import-progress', (event) => {
  const result = (event as CustomEvent<UatImportResult>).detail;
  uatImportResults.push(result);
  if (!uatImportRows) return;
  const row = document.createElement('tr');
  row.append(createCell(result.initiativeId), createCell(result.initiativeName), createCell(result.status), createCell(String(result.warningCount)), createCell(result.error ?? ''));
  uatImportRows.append(row);
});
window.addEventListener('rayfin:uat-import-step', (event) => {
  const { completed, total } = (event as CustomEvent<{ completed: number; total: number }>).detail;
  if (uatImportState) uatImportState.textContent = `Importing ${completed} of ${total} pilot records...`;
  if (uatImportProgress) uatImportProgress.setAttribute('value', String(completed));
});
window.addEventListener('rayfin:uat-import-complete', () => {
  const successCount = uatImportResults.filter((result) => result.status === 'created').length;
  const skippedCount = uatImportResults.filter((result) => result.status === 'skipped').length;
  const warningCount = uatImportResults.reduce((total, result) => total + result.warningCount, 0);
  const failedCount = uatImportResults.filter((result) => result.status === 'failed').length;
  if (uatImportRunButton) uatImportRunButton.disabled = false;
  if (uatImportState) uatImportState.textContent = failedCount ? 'UAT pilot import completed with failures.' : 'UAT pilot import completed.';
  if (uatImportSummary) {
    uatImportSummary.textContent = `Created: ${successCount} · Skipped: ${skippedCount} · Warnings: ${warningCount} · Failed: ${failedCount}`;
    uatImportSummary.hidden = false;
  }
});
archiveInitiativeButton?.addEventListener('click', () => {
  if (!currentDetailInitiative || !window.confirm('Archive this Initiative? Its history will be preserved.')) return;
  archiveInitiativeButton.disabled = true;
  window.dispatchEvent(new CustomEvent('rayfin:archive-initiative-request', {
    detail: { initiativeRecordId: currentDetailInitiative.id, reason: 'Archived by Portfolio Administrator.' },
  }));
});
window.addEventListener('rayfin:archive-initiative-result', (event) => {
  const result = (event as CustomEvent<{ success: boolean; error?: { message: string } }>).detail;
  if (archiveInitiativeButton) archiveInitiativeButton.disabled = false;
  if (detailFeedback) {
    detailFeedback.textContent = result.success ? 'Initiative archived. History and audit data were preserved.' : result.error?.message ?? 'Initiative archive failed.';
    detailFeedback.removeAttribute('hidden');
  }
});
detailBackButton?.addEventListener('click', showList);

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    selectedFilter = button.dataset.filter ?? 'All';
    filterButtons.forEach((item) => item.classList.toggle('active', item === button));
    applyFilters();
  });
});
searchInput?.addEventListener('input', applyFilters);
mobileMenu?.addEventListener('click', () => sidebar?.classList.toggle('open'));
document.querySelectorAll('.sidebar a').forEach((link) => link.addEventListener('click', () => sidebar?.classList.remove('open')));
document.querySelector<HTMLAnchorElement>('.workplans-panel .table-heading a[href="#workplans"]')?.addEventListener('click', (event) => {
  event.preventDefault();
  workplansPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
