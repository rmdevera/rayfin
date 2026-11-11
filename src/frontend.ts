import { RayfinClient } from '@microsoft/rayfin-client';
import { ensureSignedInWithFabric, initEmbeddedAuth } from '@microsoft/rayfin-auth-provider-fabric';
import type { PncPortfolioSchema } from '../data/schema.js';
import type { AppFunctionsSchema } from '../functions/src/types.js';
import type { Initiative } from '../data/entities.js';

type AuthState = 'loading' | 'authenticated' | 'unauthenticated' | 'expired';

type RayfinSession = {
  isAuthenticated: boolean;
  user: {
    id: string;
    email: string;
    role?: string;
  } | null;
};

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
const workplanRows = document.querySelector<HTMLTableSectionElement>('#workplan-rows');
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

const statusClass = (status: Initiative['status']) => {
  if (status === 'Active' || status === 'Completed') return 'status-track';
  if (status === 'On-hold') return 'status-risk';
  return 'status-neutral';
};

const renderInitiatives = (initiatives: Initiative[]) => {
  if (!workplanRows) return;
  workplanRows.replaceChildren();
  const statusCounts = new Map<string, number>();
  initiatives.forEach((initiative) => statusCounts.set(initiative.status, (statusCounts.get(initiative.status) ?? 0) + 1));

  initiatives.forEach((initiative) => {
    const row = document.createElement('tr');
    row.dataset.status = initiative.status;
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
    initiativeCell.append(name);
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

  const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('.filter-button')];
  const statuses = [...statusCounts.keys()].slice(0, filterButtons.length - 1);
  filterButtons.forEach((button, index) => {
    if (index === 0) {
      button.dataset.filter = 'All';
      button.innerHTML = `All <span>${initiatives.length}</span>`;
      return;
    }
    const status = statuses[index - 1];
    button.dataset.filter = status ?? '__unused__';
    button.innerHTML = status ? `${status} <span>${statusCounts.get(status)}</span>` : '';
    button.hidden = !status;
  });
  setWorkplanState(initiatives.length === 0 ? 'empty' : 'hidden');
  window.dispatchEvent(new CustomEvent('rayfin:initiatives-rendered'));
};

let initiativesLoadPromise: Promise<void> | null = null;
const loadInitiatives = () => {
  if (initiativesLoadPromise) return initiativesLoadPromise;
  initiativesLoadPromise = (async () => {
    setWorkplanState('loading');
    try {
      const initiatives = await client.data.Initiative
        .select([
          'id',
          'initiativeId',
          'initiativeName',
          'status',
          'currentStage',
          'changeScale',
          'businessOwner',
          'lead',
          'updatedAt',
        ])
        .orderBy({ updatedAt: 'desc' })
        .first(100)
        .execute();
      renderInitiatives(initiatives);
    } catch (error) {
      console.error('Failed to load Initiative records', error);
      setWorkplanState('error');
    } finally {
      initiativesLoadPromise = null;
    }
  })();
  return initiativesLoadPromise;
};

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
  userName.textContent = name;
  userRole.textContent = session.user.role || 'Authenticated user';
  userInitials.textContent = initialsFromName(name);
  greeting.textContent = `Good morning, ${name}.`;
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
      void loadInitiatives();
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
    void loadInitiatives();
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
      await loadInitiatives();
    } else {
      setAuthState('unauthenticated');
    }
  } catch (error) {
    console.error('Rayfin session initialization failed', error);
    setAuthState('expired');
  }
};

void initializeAuth();
