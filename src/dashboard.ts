const modal = document.querySelector<HTMLElement>('#modal');
const openModalButton = document.querySelector<HTMLButtonElement>('#open-modal');
const closeModalButton = document.querySelector<HTMLButtonElement>('#close-modal');
const cancelModalButton = document.querySelector<HTMLButtonElement>('#cancel-modal');
const newPlanForm = document.querySelector<HTMLFormElement>('#new-plan-form');
const searchInput = document.querySelector<HTMLInputElement>('#search-input');
let rows = [...document.querySelectorAll<HTMLTableRowElement>('#workplan-rows tr')];
const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('.filter-button')];
const mobileMenu = document.querySelector<HTMLButtonElement>('.mobile-menu');
const sidebar = document.querySelector<HTMLElement>('.sidebar');

const setModalVisibility = (isVisible: boolean) => {
  if (!modal) return;
  modal.hidden = !isVisible;
  document.body.style.overflow = isVisible ? 'hidden' : '';
  if (isVisible) modal.querySelector<HTMLInputElement>('input')?.focus();
};

openModalButton?.addEventListener('click', () => setModalVisibility(true));
closeModalButton?.addEventListener('click', () => setModalVisibility(false));
cancelModalButton?.addEventListener('click', () => setModalVisibility(false));
modal?.addEventListener('click', (event) => {
  if (event.target === modal) setModalVisibility(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modal && !modal.hidden) setModalVisibility(false);
});

let selectedFilter = 'All';
const applyFilters = () => {
  if (!searchInput) return;
  const query = searchInput.value.toLowerCase().trim();
  rows.forEach((row) => {
    const matchesFilter = selectedFilter === 'All' || row.dataset.status === selectedFilter;
    const matchesSearch = row.textContent?.toLowerCase().includes(query) ?? false;
    row.hidden = !matchesFilter || !matchesSearch;
  });
};

window.addEventListener('rayfin:initiatives-rendered', () => {
  rows = [...document.querySelectorAll<HTMLTableRowElement>('#workplan-rows tr')];
  applyFilters();
});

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
  rows = [...document.querySelectorAll<HTMLTableRowElement>('#workplan-rows tr')];
  newPlanForm.reset();
  setModalVisibility(false);
  applyFilters();
});
