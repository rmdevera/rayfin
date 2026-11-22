import type { Initiative, StatusHistory } from '../data/entities.js';
import type { AppFunctionsSchema } from '../functions/src/types.js';

const modal = document.querySelector<HTMLElement>('#modal');
const openModalButton = document.querySelector<HTMLButtonElement>('#open-modal');
const closeModalButton = document.querySelector<HTMLButtonElement>('#close-modal');
const cancelModalButton = document.querySelector<HTMLButtonElement>('#cancel-modal');
const newPlanForm = document.querySelector<HTMLFormElement>('#new-plan-form');
const searchInput = document.querySelector<HTMLInputElement>('#search-input');
const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('.filter-button')];
const mobileMenu = document.querySelector<HTMLButtonElement>('.mobile-menu');
const sidebar = document.querySelector<HTMLElement>('.sidebar');
const workplanRows = document.querySelector<HTMLTableSectionElement>('#workplan-rows');
const listViewElements = [...document.querySelectorAll<HTMLElement>('[data-list-view]')];
const detailView = document.querySelector<HTMLElement>('#initiative-detail');
const detailState = document.querySelector<HTMLElement>('#initiative-detail-state');
const detailBackButton = document.querySelector<HTMLButtonElement>('[data-back-to-list]');
const createView = document.querySelector<HTMLElement>('#initiative-create');
const createForm = document.querySelector<HTMLFormElement>('#initiative-create-form');
const createCancelButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-cancel-create]')];
const createResetButton = document.querySelector<HTMLButtonElement>('[data-reset-create]');
const validationSummary = document.querySelector<HTMLElement>('#initiative-validation-summary');
const savePlaceholder = document.querySelector<HTMLElement>('#initiative-save-placeholder');
const createSubmitButton = createForm?.querySelector<HTMLButtonElement>('[data-create-submit]');
const detailFeedback = document.querySelector<HTMLElement>('#initiative-operation-feedback');
const openStatusButton = document.querySelector<HTMLButtonElement>('[data-open-status-change]');
const statusPanel = document.querySelector<HTMLElement>('#status-change-panel');
const statusForm = document.querySelector<HTMLFormElement>('#initiative-status-form');
const statusSelect = document.querySelector<HTMLSelectElement>('#status-change-value');
const statusSubmitButton = statusForm?.querySelector<HTMLButtonElement>('[data-status-submit]');
const statusCancelButton = statusForm?.querySelector<HTMLButtonElement>('[data-status-cancel]');
const statusValidationSummary = document.querySelector<HTMLElement>('#status-validation-summary');
const statusFeedback = document.querySelector<HTMLElement>('#status-change-feedback');
const historyState = document.querySelector<HTMLElement>('#status-history-state');
const historyRows = document.querySelector<HTMLTableSectionElement>('#status-history-rows');
let initiativeState: Initiative[] = [];
let selectedInitiativeId: string | null = null;
let selectedFilter = 'All';
let currentDetailStatus: Initiative['status'] | null = null;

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

const requiredCreateFields: CreateField[] = ['initiativeId', 'initiativeName', 'status', 'type', 'currentStage'];
const createFieldLabels: Record<CreateField, string> = {
  initiativeId: 'Initiative ID', initiativeName: 'Initiative name', status: 'Status', type: 'Type',
  currentStage: 'Current stage', changeScale: 'Change scale', businessOwner: 'Business owner', lead: 'Lead',
  serviceCategory: 'Service category', pcCategory: 'P&C category', theme: 'Theme', peopleOutcome: 'People outcome',
  commissionedDate: 'Commissioned date', closureDate: 'Closure date', description: 'Description',
  problemOpportunity: 'Problem or opportunity', changeDescription: 'Change description', expectedBenefits: 'Expected benefits',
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
  currentDetailStatus = initiative.status;
  setStatusFormVisibility(false);
  clearStatusFeedback();
  setDetailField('initiativeId', formatText(initiative.initiativeId));
  setDetailField('initiativeName', formatText(initiative.initiativeName));
  setDetailStatus(initiative.status);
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
  setDetailField('createdBy', formatText(initiative.createdBy));
  setDetailField('updatedBy', formatText(initiative.updatedBy));
  setDetailState('ready');
};

const showList = () => {
  selectedInitiativeId = null;
  detailView?.setAttribute('hidden', '');
  createView?.setAttribute('hidden', '');
  listViewElements.forEach((element) => { element.hidden = false; });
  detailFeedback?.setAttribute('hidden', '');
  setStatusFormVisibility(false);
  clearStatusFeedback();
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Overview'));
};

const showCreate = () => {
  detailView?.setAttribute('hidden', '');
  listViewElements.forEach((element) => { element.hidden = true; });
  createView?.removeAttribute('hidden');
  document.querySelector('.breadcrumbs strong')?.replaceChildren(document.createTextNode('Create initiative'));
  createForm?.querySelector<HTMLInputElement>('input, select, textarea')?.focus();
};

const setSavingState = (isSaving: boolean) => {
  if (!createSubmitButton) return;
  createSubmitButton.disabled = isSaving;
  createSubmitButton.setAttribute('aria-busy', String(isSaving));
  createSubmitButton.querySelector('.button-spinner')?.toggleAttribute('hidden', !isSaving);
  const label = createSubmitButton.querySelector<HTMLElement>('[data-submit-label]');
  if (label) label.textContent = isSaving ? 'Saving initiative...' : 'Save initiative';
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

const businessErrorMessage = (errorMessage: string) => {
  const message = errorMessage.toLowerCase();
  if (message.includes('unique') || message.includes('already exists') || message.includes('duplicate')) {
    return 'This Initiative ID is already in use. Choose a different ID.';
  }
  if (message.includes('classification') || message.includes('servicecategory') || message.includes('pccategory') || message.includes('peopleoutcome')) {
    return 'One or more classification values are not recognized. Check the classification fields.';
  }
  if (message.includes('unauthorized') || message.includes('forbidden') || message.includes('not authorized')) {
    return 'You are not authorized to create an Initiative.';
  }
  if (message.includes('active role') || message.includes('userrole') || message.includes('role')) {
    return 'Your account does not have an active role for creating Initiatives.';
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

const setModalVisibility = (isVisible: boolean) => {
  if (!modal) return;
  modal.hidden = !isVisible;
  document.body.style.overflow = isVisible ? 'hidden' : '';
  if (isVisible) modal.querySelector<HTMLInputElement>('input')?.focus();
};

openModalButton?.addEventListener('click', showCreate);
closeModalButton?.addEventListener('click', () => setModalVisibility(false));
cancelModalButton?.addEventListener('click', () => setModalVisibility(false));
modal?.addEventListener('click', (event) => {
  if (event.target === modal) setModalVisibility(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modal && !modal.hidden) setModalVisibility(false);
});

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
  requiredCreateFields.forEach((field) => {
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
  window.dispatchEvent(new CustomEvent('rayfin:create-initiative-request', {
    detail: { payload: createPayload() },
  }));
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
  showDetail(result.result.id);
});

openStatusButton?.addEventListener('click', () => {
  clearStatusFeedback();
  setStatusFormVisibility(true);
  if (statusSelect && currentDetailStatus) statusSelect.value = currentDetailStatus;
  statusSelect?.focus();
});

statusCancelButton?.addEventListener('click', () => {
  setStatusFormVisibility(false);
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
  const confirmation = result.result.noOp
    ? 'The Initiative was already at that status. No change was made.'
    : `Initiative status changed to ${result.result.initiative.status}.`;
  if (detailFeedback) {
    detailFeedback.className = result.result.noOp ? 'operation-feedback' : 'operation-feedback operation-feedback-success';
    detailFeedback.textContent = confirmation;
    detailFeedback.removeAttribute('hidden');
  }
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
createResetButton?.addEventListener('click', () => {
  createForm?.reset();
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
  renderInitiatives();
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

newPlanForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(newPlanForm);
  const planName = String(formData.get('name') ?? '');
  const teamName = String(formData.get('team') ?? '');
  const row = document.createElement('tr');
  row.dataset.status = 'Active';
  row.innerHTML = `<td><div class="workplan-name"><span class="plan-badge coral">NW</span><span><strong>${planName}</strong><small>${teamName}</small></span></div></td><td>Active</td><td>Explore</td><td>Small</td><td>-</td><td>-</td><td>Not saved</td>`;
  document.querySelector('#workplan-rows')?.prepend(row);
  newPlanForm.reset();
  setModalVisibility(false);
  applyFilters();
});
