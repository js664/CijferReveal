import {listenRoutes} from './route-controller';

const headerContainers = 'sl-header > sl-tab-bar, sl-header > .actions';
const linkClass = 'po-lineup-link';
const desktop = matchMedia('(min-width: 1024px)');
const studioUrl = chrome.runtime.getURL('team-creator/index.html');
let opened: {panel: HTMLElement; frame: HTMLIFrameElement; trigger: HTMLButtonElement; header: Element; layout: ResizeObserver} | null = null;

function closeLineup(restoreFocus = false) {
 if (!opened) return;
 const {panel, trigger, layout} = opened;
 opened = null;
 layout.disconnect();
 panel.remove();
 trigger.setAttribute('aria-expanded', 'false');
 if (restoreFocus && trigger.isConnected) trigger.focus();
}

function toggleLineup(trigger: HTMLButtonElement) {
 if (opened) {
  closeLineup(true);
  return;
 }
 const header = trigger.closest('sl-header');
 if (!header) return;
 const panel = document.createElement('section');
 panel.id = 'po-lineup-panel';
 panel.setAttribute('aria-label', 'Opstelling');
 const frame = document.createElement('iframe');
 frame.title = 'Opstelling · CijferReveal';
 frame.src = studioUrl;
 frame.allow = 'clipboard-write';
 frame.referrerPolicy = 'no-referrer';
 panel.append(frame);
 const position = () => panel.style.setProperty('--po-lineup-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
 const layout = new ResizeObserver(position);
 position();
 layout.observe(header);
 document.body.append(panel);
 opened = {panel, frame, trigger, header, layout};
 trigger.setAttribute('aria-expanded', 'true');
 frame.focus();
}

function createLineupLink() {
 const link = document.createElement('button');
 link.className = linkClass;
 link.type = 'button';
 link.title = 'Opstelling';
 link.setAttribute('aria-label', 'Opstelling');
 link.setAttribute('aria-expanded', 'false');
 link.addEventListener('click', event => {
  event.stopPropagation();
  toggleLineup(link);
 });
 link.innerHTML = `
   <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect x="3" y="5" width="18" height="14" rx="2"/>
    <path d="M12 5v14M3 9h4v6H3m18-6h-4v6h4"/>
    <circle cx="12" cy="12" r="2.5"/>
   </svg>
   <span>Opstelling</span>
 `;
 return link;
}

function mountLineupLinks() {
 if (opened && !opened.header.isConnected) closeLineup();
 for (const header of document.querySelectorAll('sl-header')) {
  const bar = desktop.matches ? header.querySelector(':scope > sl-tab-bar') : null;
  const tabs = Array.from(bar?.querySelectorAll(':scope > sl-tab-item, :scope > sl-tab') ?? []);
  const after = tabs.find(tab => tab.textContent?.trim().startsWith('Cijfers')) ?? tabs.at(-1);
  const actions = header.querySelector(':scope > .actions');
  if (!after && !actions) continue;

  const link = header.querySelector(`.${linkClass}`) ?? createLineupLink();
  if (after) {
   if (after.nextElementSibling !== link) after.after(link);
  } else if (link.parentElement !== actions) {
   actions?.prepend(link);
  }
 }
}

// SOMtoday rebuilds the header when moving between sections.
const observer = new MutationObserver(records => {
 const headerChanged = records.some(({target, addedNodes}) =>
  (target instanceof Element && target.matches(`sl-header, ${headerContainers}`)) ||
  [...addedNodes].some(node => node instanceof Element &&
   (node.matches(headerContainers) || node.querySelector(headerContainers))));
 if (headerChanged || (opened && !opened.header.isConnected)) mountLineupLinks();
});
observer.observe(document.body, {subtree: true, childList: true});
desktop.addEventListener('change', mountLineupLinks);
document.addEventListener('click', event => {
 if (opened && event.target instanceof Element && event.target.closest('sl-tab-bar sl-tab-item, sl-tab-bar sl-tab')) closeLineup();
}, true);
document.addEventListener('keydown', event => {
 if (opened && event.key === 'Escape' && !event.defaultPrevented) closeLineup(true);
});
window.addEventListener('message', event => {
 if (opened && event.source === opened.frame.contentWindow && event.origin === new URL(studioUrl).origin &&
  event.data === 'cijferreveal:close-lineup') closeLineup(true);
});
listenRoutes(() => closeLineup());
mountLineupLinks();
