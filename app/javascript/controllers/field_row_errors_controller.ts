import { ApplicationController } from './application_controller';

const SUMMARY_LINKS = '#errors-summary li > a.error-anchor';
const FIELD = 'li.type-de-champ';
const ROW = 'type-de-champ-row';
const MARKER = 'type-de-champ-row-error';

// The warning icon on the rows of a collapsed field editor whose field is in
// error, with its errors in a tooltip: an open card shows its errors itself.
// They come from the errors summary, each link of which targets the field
// (Procedure::ErrorsSummary), as every response of the editor refreshes it
// while it renders only the fields around the one touched.
export class FieldRowErrorsController extends ApplicationController {
  static values = { label: String };

  declare readonly labelValue: string;

  #observer = new MutationObserver(() => this.#sync());

  connect() {
    this.#observer.observe(this.element, {
      childList: true,
      subtree: true,
      characterData: true
    });
    this.#sync();
  }

  disconnect() {
    super.disconnect();
    this.#observer.disconnect();
  }

  // changes only the markers that differ: its own changes call it again
  #sync() {
    const errors = this.#rowErrors();
    for (const marker of this.element.querySelectorAll(`.${MARKER}`)) {
      const row = marker.closest(FIELD);
      if (!row || errors.get(row) != tooltipOf(marker)?.textContent) {
        marker.remove();
      }
    }
    for (const [row, message] of errors) {
      if (!row.querySelector(`:scope > div > .head > .${MARKER}`)) {
        row
          .querySelector(':scope > div > .head > .position')
          ?.after(this.#marker(row, message));
      }
    }
  }

  // the rows shown, with the errors the summary links to them
  #rowErrors() {
    const errors = new Map<Element, string>();
    for (const link of this.element.querySelectorAll<HTMLAnchorElement>(
      SUMMARY_LINKS
    )) {
      const row = document.getElementById(link.hash.slice(1))?.closest(FIELD);
      if (!row?.classList.contains(ROW) || !this.element.contains(row)) {
        continue;
      }
      // the summary writes the error after the link to its field
      const message = (link.parentElement?.textContent ?? '')
        .replace(link.textContent ?? '', '')
        .replace(/\s+/g, ' ')
        .trim();
      errors.set(row, [errors.get(row), message].filter(Boolean).join(' '));
    }
    return errors;
  }

  #marker(row: Element, message: string) {
    const id = `${row.id}_error`;
    const marker = document.createElement('span');
    marker.className = MARKER;
    const icon = document.createElement('span');
    icon.className = 'fr-icon-warning-fill fr-icon--sm';
    icon.tabIndex = 0;
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', this.labelValue);
    icon.setAttribute('aria-describedby', id);
    const tooltip = document.createElement('span');
    tooltip.id = id;
    tooltip.className = 'fr-tooltip fr-placement';
    tooltip.setAttribute('role', 'tooltip');
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.textContent = message;
    marker.append(icon, tooltip);
    return marker;
  }
}

function tooltipOf(marker: Element) {
  return marker.querySelector('[role="tooltip"]');
}
