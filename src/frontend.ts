import { RayfinClient } from '@microsoft/rayfin-client';
import { ensureSignedInWithFabric, initEmbeddedAuth } from '@microsoft/rayfin-auth-provider-fabric';
import type { PncPortfolioSchema } from '../data/schema.js';
import type { AppFunctionsSchema } from '../functions/src/types.js';
import type { Initiative, StatusHistory } from '../data/entities.js';

type AuthState = 'loading' | 'authenticated' | 'unauthenticated' | 'expired';

type RayfinSession = {
  isAuthenticated: boolean;
  user: {
    id: string;
    email: string;
    role?: string;
  } | null;
};

type CreateInitiativeRequest = {
  payload: AppFunctionsSchema['createInitiative']['input'];
};

type CreateInitiativeResult =
  | { success: true; result: AppFunctionsSchema['createInitiative']['output'] }
  | { success: false; error: { message: string; code?: string } };

type UpdateInitiativeRequest = {
  payload: AppFunctionsSchema['updateInitiative']['input'];
};

type UpdateInitiativeResult =
  | { success: true; result: AppFunctionsSchema['updateInitiative']['output'] }
  | { success: false; error: { message: string; code?: string } };

type StatusChangeRequest = {
  payload: AppFunctionsSchema['changeInitiativeStatus']['input'];
};

type StatusChangeResult =
  | { success: true; result: AppFunctionsSchema['changeInitiativeStatus']['output'] }
  | { success: false; error: { message: string; code?: string } };
type ArchiveResult =
  | { success: true; result: AppFunctionsSchema['archiveInitiative']['output'] }
  | { success: false; error: { message: string; code?: string } };
type UatImportResult = AppFunctionsSchema['importUatPilotInitiative']['output'];

type EmployeeRoleResult =
  | { success: true; result: AppFunctionsSchema['grantEmployeeRole']['output'] | AppFunctionsSchema['revokeEmployeeRole']['output'] }
  | { success: false; error: { message: string; code?: string } };

type UserRoleResult =
  | { success: true; result: AppFunctionsSchema['grantUserRole']['output'] | AppFunctionsSchema['revokeUserRole']['output'] }
  | { success: false; error: { message: string; code?: string } };

const client = new RayfinClient<PncPortfolioSchema, AppFunctionsSchema>({
  baseUrl: 'https://0b7e5222540e4c3ab661bbfa0c2e11b7.pbidedicated.windows.net/webapi/capacities/0b7e5222-540e-4c3a-b661-bbfa0c2e11b7/workloads/BaaS/BaaSService/automatic/v1/workspaces/d0d1d233-2e94-4f83-bd21-3734de5bd952/appbackends/b23dffb3-ff4b-4af5-b10d-7a40a38069ae/',
  publishableKey: 'pk-Q3hI8EHQjs5Rl0mmYtJx',
  authStorage: true,
});

const authState = document.querySelector<HTMLElement>('#auth-state');
const authLoading = document.querySelector<HTMLElement>('#auth-loading');
const authRequired = document.querySelector<HTMLElement>('#auth-required');
const authExpired = document.querySelector<HTMLElement>('#auth-expired');
const appShell = document.querySelector<HTMLElement>('.app-shell');
const signInButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-sign-in]')];
const userName = document.querySelector<HTMLElement>('#current-user-name');
const userRole = document.querySelector<HTMLElement>('#current-user-role');
const userInitials = document.querySelector<HTMLElement>('#current-user-initials');
const greeting = document.querySelector<HTMLElement>('#current-user-greeting');
const workplanState = document.querySelector<HTMLElement>('#workplan-state');

const formatDate = (value: Date | string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : new Intl.DateTimeFormat('en-NZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const setWorkplanState = (state: 'loading' | 'empty' | 'error' | 'hidden') => {
  if (!workplanState) return;
  workplanState.hidden = state === 'hidden';
  workplanState.dataset.state = state;
  if (state === 'loading') {
    workplanState.textContent = 'Loading initiatives...';
  } else if (state === 'empty') {
    workplanState.textContent = 'No initiatives are available for this account.';
  } else if (state === 'error') {
    workplanState.textContent = 'Initiatives could not be loaded.';
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.className = 'text-button';
    retryButton.dataset.retryInitiatives = 'true';
    retryButton.textContent = 'Retry';
    workplanState.append(' ', retryButton);
  } else {
    workplanState.textContent = '';
  }
};

const createCell = (value: string, className?: string) => {
  const cell = document.createElement('td');
  if (className) cell.className = className;
  cell.textContent = value;
  return cell;
};

let initiativeState: Initiative[] = [];

const publishInitiatives = (initiatives: Initiative[]) => {
  initiativeState = initiatives;
  setWorkplanState(initiatives.length > 0 ? 'hidden' : 'empty');
  window.dispatchEvent(new CustomEvent<Initiative[]>('rayfin:initiatives-loaded', { detail: initiativeState }));
};

let initiativesLoadPromise: Promise<void> | null = null;
const loadInitiatives = () => {
  if (initiativesLoadPromise) return initiativesLoadPromise;
  initiativesLoadPromise = (async () => {
    setWorkplanState('loading');
    window.dispatchEvent(new CustomEvent('rayfin:initiatives-loading'));
    try {
      const initiatives = await client.data.Initiative
        .select(['id', 'initiativeId', 'initiativeName', 'status', 'currentStage', 'changeScale', 'serviceCategory', 'pcCategory', 'theme', 'peopleOutcome', 'commissionedDate', 'closureDate', 'businessOwner', 'lead', 'updatedAt'])
        .orderBy({ updatedAt: 'desc' })
        .first(100)
        .execute();
      publishInitiatives(initiatives.filter((initiative) => initiative.status !== 'Archived'));
    } catch (error) {
      console.error('Failed to load Initiative records', error);
      setWorkplanState('error');
      window.dispatchEvent(new CustomEvent('rayfin:initiatives-error'));
    } finally {
      initiativesLoadPromise = null;
    }
  })();
  return initiativesLoadPromise;
};

const loadInitiativeDetail = async (initiativeId: string) => {
  window.dispatchEvent(new CustomEvent<string>('rayfin:initiative-detail-loading', { detail: initiativeId }));
  try {
    const initiative = await client.data.Initiative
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
      .where({ id: { eq: initiativeId } })
      .first(1)
      .execute()
      .then((records) => records[0] ?? null);
    window.dispatchEvent(new CustomEvent<Initiative | null>('rayfin:initiative-detail-loaded', { detail: initiative ?? null }));
    if (initiative) await loadStatusHistory(initiative.id);
    else window.dispatchEvent(new CustomEvent<StatusHistory[]>('rayfin:status-history-loaded', { detail: [] }));
  } catch (error) {
    console.error('Failed to load Initiative detail', error);
    window.dispatchEvent(new CustomEvent('rayfin:initiative-detail-error'));
    window.dispatchEvent(new CustomEvent('rayfin:status-history-error'));
  }
};

const loadStatusHistory = async (initiativeId: string) => {
  window.dispatchEvent(new CustomEvent<string>('rayfin:status-history-loading', { detail: initiativeId }));
  try {
    const history = await client.data.StatusHistory
      .select(['id', 'initiative_id', 'oldStatus', 'newStatus', 'changedAt', 'changedByObjectId', 'changedByDisplayName', 'changedByUPN', 'reason', 'notes'])
      .where({ initiative_id: { eq: initiativeId } })
      .orderBy({ changedAt: 'desc' })
      .first(100)
      .execute();
    window.dispatchEvent(new CustomEvent<StatusHistory[]>('rayfin:status-history-loaded', { detail: history }));
  } catch (error) {
    console.error('Failed to load Initiative status history', error);
    window.dispatchEvent(new CustomEvent('rayfin:status-history-error'));
  }
};

const loadEmployeeRoles = () => {
  void (async () => {
    window.dispatchEvent(new CustomEvent('rayfin:employee-roles-loading'));
    try {
      const roles = await client.functions.listEmployeeRoles.invoke();
      window.dispatchEvent(new CustomEvent('rayfin:employee-roles-loaded', { detail: roles }));
    } catch (error) {
      console.error('Failed to load EmployeeRole records', error);
      window.dispatchEvent(new CustomEvent('rayfin:employee-roles-error'));
    }
  })();
};

const loadUserRoles = () => {
  void (async () => {
    window.dispatchEvent(new CustomEvent('rayfin:user-roles-loading'));
    try {
      const roles = await client.functions.listUserRoles.invoke();
      window.dispatchEvent(new CustomEvent('rayfin:user-roles-loaded', { detail: roles }));
    } catch (error) {
      console.error('Failed to load UserRole records', error);
      window.dispatchEvent(new CustomEvent('rayfin:user-roles-error'));
    }
  })();
};

const describeFunctionError = (error: unknown) => ({
  message: error instanceof Error ? error.message : String(error),
  code: error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : undefined,
});

const invokeObjectInputFunction = async <TInput, TOutput>(
  functionClient: { invoke(input: TInput): Promise<TOutput> },
  input: TInput,
) => functionClient.invoke(({ input } as unknown) as TInput);

const loadApplicationRole = () => {
  void (async () => {
    try {
      const result = await invokeObjectInputFunction(client.functions.authorizeMvpAction, {
        resource: 'Initiative',
        action: 'Read',
      });
      window.dispatchEvent(new CustomEvent('rayfin:current-user-role', { detail: result.role }));
    } catch (error) {
      console.error('Failed to resolve application role', error);
      window.dispatchEvent(new CustomEvent('rayfin:current-user-role', { detail: '' }));
    }
  })();
};

window.addEventListener('rayfin:create-initiative-request', (event) => {
  const { payload } = (event as CustomEvent<CreateInitiativeRequest>).detail;
  void (async () => {
    try {
      await invokeObjectInputFunction(client.functions.validateInitiativeIdentifier, { initiativeId: payload.initiativeId });
      const { valid: _classificationValid, ...classification } = await invokeObjectInputFunction(client.functions.validateInitiativeClassification, {
        serviceCategory: payload.serviceCategory,
        pcCategory: payload.pcCategory,
        theme: payload.theme,
        peopleOutcome: payload.peopleOutcome,
      });
      const result = await invokeObjectInputFunction(client.functions.createInitiative, { ...payload, ...classification });
      if (!result || typeof result.id !== 'string' || typeof result.initiativeId !== 'string') {
        throw new Error('Unexpected create Initiative response.');
      }
      await loadInitiatives();
      window.dispatchEvent(new CustomEvent<CreateInitiativeResult>('rayfin:create-initiative-result', {
        detail: { success: true, result },
      }));
    } catch (error) {
      console.error('Failed to create Initiative', error);
      window.dispatchEvent(new CustomEvent<CreateInitiativeResult>('rayfin:create-initiative-result', {
        detail: { success: false, error: describeFunctionError(error) },
      }));
    }
  })();
});

window.addEventListener('rayfin:update-initiative-request', (event) => {
  const { payload } = (event as CustomEvent<UpdateInitiativeRequest>).detail;
  void (async () => {
    try {
      const { valid: _classificationValid, ...classification } = await invokeObjectInputFunction(client.functions.validateInitiativeClassification, {
        serviceCategory: payload.serviceCategory,
        pcCategory: payload.pcCategory,
        theme: payload.theme,
        peopleOutcome: payload.peopleOutcome,
      });
      const result = await invokeObjectInputFunction(client.functions.updateInitiative, { ...payload, ...classification });
      if (!result || typeof result.id !== 'string') {
        throw new Error('Unexpected update Initiative response.');
      }
      await Promise.all([loadInitiatives(), loadInitiativeDetail(payload.initiativeRecordId)]);
      window.dispatchEvent(new CustomEvent<UpdateInitiativeResult>('rayfin:update-initiative-result', {
        detail: { success: true, result },
      }));
    } catch (error) {
      console.error('Failed to update Initiative', error);
      window.dispatchEvent(new CustomEvent<UpdateInitiativeResult>('rayfin:update-initiative-result', {
        detail: { success: false, error: describeFunctionError(error) },
      }));
    }
  })();
});

window.addEventListener('rayfin:status-change-request', (event) => {
  const { payload } = (event as CustomEvent<StatusChangeRequest>).detail;
  void (async () => {
    try {
      const result = await invokeObjectInputFunction(client.functions.changeInitiativeStatus, payload);
      if (!result || typeof result.initiative?.id !== 'string') {
        throw new Error('Unexpected status change response.');
      }
      await Promise.all([loadInitiatives(), loadInitiativeDetail(payload.initiativeRecordId)]);
      window.dispatchEvent(new CustomEvent<StatusChangeResult>('rayfin:status-change-result', {
        detail: { success: true, result },
      }));
    } catch (error) {
      console.error('Failed to change Initiative status', error);
      window.dispatchEvent(new CustomEvent<StatusChangeResult>('rayfin:status-change-result', {
        detail: { success: false, error: describeFunctionError(error) },
      }));
    }
  })();
});

window.addEventListener('rayfin:archive-initiative-request', (event) => {
  const { initiativeRecordId, reason, notes } = (event as CustomEvent<{ initiativeRecordId: string; reason?: string; notes?: string }>).detail;
  void (async () => {
    try {
      const result = await invokeObjectInputFunction(client.functions.archiveInitiative, { initiativeRecordId, reason, notes });
      await Promise.all([loadInitiatives(), loadInitiativeDetail(initiativeRecordId)]);
      window.dispatchEvent(new CustomEvent<ArchiveResult>('rayfin:archive-initiative-result', { detail: { success: true, result } }));
    } catch (error) {
      console.error('Failed to archive Initiative', error);
      window.dispatchEvent(new CustomEvent<ArchiveResult>('rayfin:archive-initiative-result', { detail: { success: false, error: describeFunctionError(error) } }));
    }
  })();
});

window.addEventListener('rayfin:uat-import-request', () => {
  void (async () => {
    const initiativeIds = Array.from({ length: 10 }, (_, index) => `PRJ-${910 + index}`);
    window.dispatchEvent(new CustomEvent('rayfin:uat-import-started', { detail: { total: initiativeIds.length } }));
    for (const [index, initiativeId] of initiativeIds.entries()) {
      try {
        const result = await invokeObjectInputFunction(client.functions.importUatPilotInitiative, { initiativeId });
        window.dispatchEvent(new CustomEvent<UatImportResult>('rayfin:uat-import-progress', { detail: result }));
      } catch (error) {
        window.dispatchEvent(new CustomEvent<UatImportResult>('rayfin:uat-import-progress', {
          detail: {
            initiativeId,
            initiativeName: initiativeId,
            status: 'failed',
            warningCount: 0,
            warnings: [],
            error: describeFunctionError(error).message,
          },
        }));
      }
      window.dispatchEvent(new CustomEvent('rayfin:uat-import-step', { detail: { completed: index + 1, total: initiativeIds.length } }));
    }
    window.dispatchEvent(new CustomEvent('rayfin:uat-import-complete'));
    await loadInitiatives();
  })();
});

window.addEventListener('rayfin:employee-role-grant-request', (event) => {
  const { email, role } = (event as CustomEvent<{ email: string; role: string }>).detail;
  void (async () => {
    try {
      const result = await client.functions.grantEmployeeRole.invoke({ email, role });
      window.dispatchEvent(new CustomEvent<EmployeeRoleResult>('rayfin:employee-role-result', { detail: { success: true, result } }));
      loadEmployeeRoles();
    } catch (error) {
      window.dispatchEvent(new CustomEvent<EmployeeRoleResult>('rayfin:employee-role-result', { detail: { success: false, error: describeFunctionError(error) } }));
    }
  })();
});

window.addEventListener('rayfin:employee-role-revoke-request', (event) => {
  const { employeeRoleRecordId } = (event as CustomEvent<{ employeeRoleRecordId: string }>).detail;
  void (async () => {
    try {
      const result = await client.functions.revokeEmployeeRole.invoke({ employeeRoleRecordId });
      window.dispatchEvent(new CustomEvent<EmployeeRoleResult>('rayfin:employee-role-result', { detail: { success: true, result } }));
      loadEmployeeRoles();
    } catch (error) {
      window.dispatchEvent(new CustomEvent<EmployeeRoleResult>('rayfin:employee-role-result', { detail: { success: false, error: describeFunctionError(error) } }));
    }
  })();
});

window.addEventListener('rayfin:user-role-grant-request', (event) => {
  const { email, role } = (event as CustomEvent<{ email: string; role: AppFunctionsSchema['grantUserRole']['input']['role'] }>).detail;
  void (async () => {
    try {
      const result = await client.functions.grantUserRole.invoke({ email, role });
      window.dispatchEvent(new CustomEvent<UserRoleResult>('rayfin:user-role-result', { detail: { success: true, result } }));
      loadUserRoles();
    } catch (error) {
      window.dispatchEvent(new CustomEvent<UserRoleResult>('rayfin:user-role-result', { detail: { success: false, error: describeFunctionError(error) } }));
    }
  })();
});

window.addEventListener('rayfin:user-role-revoke-request', (event) => {
  const { userRoleRecordId } = (event as CustomEvent<{ userRoleRecordId: string }>).detail;
  void (async () => {
    try {
      const result = await client.functions.revokeUserRole.invoke({ userRoleRecordId });
      window.dispatchEvent(new CustomEvent<UserRoleResult>('rayfin:user-role-result', { detail: { success: true, result } }));
      loadUserRoles();
    } catch (error) {
      window.dispatchEvent(new CustomEvent<UserRoleResult>('rayfin:user-role-result', { detail: { success: false, error: describeFunctionError(error) } }));
    }
  })();
});

window.addEventListener('rayfin:status-history-retry', (event) => {
  const initiativeId = (event as CustomEvent<string>).detail;
  if (initiativeId) void loadStatusHistory(initiativeId);
});

window.addEventListener('rayfin:initiative-selected', (event) => {
  const initiativeId = (event as CustomEvent<string>).detail;
  if (initiativeId) void loadInitiativeDetail(initiativeId);
});

workplanState?.addEventListener('click', (event) => {
  if ((event.target as HTMLElement).dataset.retryInitiatives === 'true') void loadInitiatives();
});

const displayNameFromUser = (user: NonNullable<RayfinSession['user']>) => {
  const localPart = user.email.split('@')[0] ?? user.email;
  return localPart
    .split(/[._-]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const initialsFromName = (name: string) => name
  .split(/\s+/u)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part.charAt(0).toUpperCase())
  .join('');

const setAuthState = (state: AuthState) => {
  if (!authState || !authLoading || !authRequired || !authExpired || !appShell) return;
  authState.hidden = state === 'authenticated';
  authLoading.hidden = state !== 'loading';
  authRequired.hidden = state !== 'unauthenticated';
  authExpired.hidden = state !== 'expired';
  appShell.hidden = state !== 'authenticated';
};

const renderUser = (session: RayfinSession) => {
  if (!session.user || !userName || !userRole || !userInitials || !greeting) return;
  const name = displayNameFromUser(session.user);
  const firstName = name.split(/\s+/u)[0] ?? name;
  userName.textContent = name;
  userRole.textContent = session.user.role || 'Authenticated user';
  userInitials.textContent = initialsFromName(name);
  greeting.textContent = `Kia ora ${firstName}`;
};

const signIn = async () => {
  signInButtons.forEach((button) => { button.disabled = true; });
  try {
    const session = await ensureSignedInWithFabric(client.auth, {
      workspaceId: 'd0d1d233-2e94-4f83-bd21-3734de5bd952',
      projectId: 'b23dffb3-ff4b-4af5-b10d-7a40a38069ae',
      fabricPortalUrl: 'https://app.fabric.microsoft.com',
      returnOrigin: window.location.origin,
    });
    if (session?.isAuthenticated && session.user) {
      renderUser(session);
      setAuthState('authenticated');
      loadApplicationRole();
      void loadInitiatives();
      loadEmployeeRoles();
      loadUserRoles();
    } else {
      setAuthState('unauthenticated');
    }
  } catch (error) {
    console.error('Rayfin sign-in failed', error);
    setAuthState('unauthenticated');
  } finally {
    signInButtons.forEach((button) => { button.disabled = false; });
  }
};

signInButtons.forEach((button) => button.addEventListener('click', signIn));
client.auth.onSessionChange((session) => {
  if (session?.isAuthenticated && session.user) {
    renderUser(session);
    setAuthState('authenticated');
    loadApplicationRole();
    void loadInitiatives();
    loadEmployeeRoles();
    loadUserRoles();
  } else {
    setAuthState(appShell?.hidden === false ? 'expired' : 'unauthenticated');
  }
});

const initializeAuth = async () => {
  setAuthState('loading');
  try {
    await initEmbeddedAuth(client.auth, {
      workspaceId: 'd0d1d233-2e94-4f83-bd21-3734de5bd952',
      projectId: 'b23dffb3-ff4b-4af5-b10d-7a40a38069ae',
      fabricPortalUrl: 'https://app.fabric.microsoft.com',
      returnOrigin: window.location.origin,
    });
    const session = client.auth.getSession() as RayfinSession;
    if (session?.isAuthenticated && session.user) {
      renderUser(session);
      setAuthState('authenticated');
      loadApplicationRole();
      await loadInitiatives();
      loadEmployeeRoles();
      loadUserRoles();
    } else {
      setAuthState('unauthenticated');
    }
  } catch (error) {
    console.error('Rayfin session initialization failed', error);
    setAuthState('expired');
  }
};

void initializeAuth();
