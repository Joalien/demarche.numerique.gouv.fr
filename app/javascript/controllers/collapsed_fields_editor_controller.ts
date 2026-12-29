import type { ActionEvent } from '@hotwired/stimulus';
import { httpRequest } from '@utils';

import { ApplicationController } from './application_controller';

const OPEN_CARDS_HEADER = 'X-Open-Cards';
const FIELD = 'li.type-de-champ';
const ROW = 'type-de-champ-row';
const FORCED = '[data-turbo-force="server"]';

type TurboFetchRequestEvent = CustomEvent<{
  fetchOptions: { headers: Record<string, string> };
}>;
type EditorFetchRequestEvent = CustomEvent<{ headers: Headers }>;

// A collapsed field editor (TypesDeChampEditor::EditorComponent.collapsed?):
// a row per field, which opens into its card on demand, and a card collapses
// back into its row. Only these two requests turn one into the other: every
// other response renders the fields as the page showed them.
export class CollapsedFieldsEditorController extends ApplicationController {
  static targets = ['returnFocus'];

  #opening = new Set<string>();

  connect() {
    // the server renders as cards only the fields open here
    this.on('turbo:before-fetch-request', (event: TurboFetchRequestEvent) => {
      event.detail.fetchOptions.headers[OPEN_CARDS_HEADER] = this.#openCards();
    });
    this.on(
      'type-de-champ-editor:before-fetch-request',
      (event: EditorFetchRequestEvent) => {
        event.detail.headers.set(OPEN_CARDS_HEADER, this.#openCards());
      }
    );
    this.on(document, 'turbo:before-stream-render', (event) =>
      this.#keepDisplayed(event.target as Element)
    );
  }

  // Outside of the Turbo navigator, whose next submission would cancel this
  // request, and the other way around.
  async open(event: ActionEvent) {
    const { url } = event.params as { url: string };
    if (this.#opening.has(url)) {
      return;
    }
    this.#opening.add(url);
    try {
      await httpRequest(url, { headers: this.#headers() }).turbo();
    } catch {
      // the row stays, and its button with it
    } finally {
      this.#opening.delete(url);
    }
  }

  // The row is requested once what was typed or chosen in the card, and in
  // the cards it holds, is saved: no later response reopens the card.
  async collapse(event: ActionEvent) {
    const { url } = event.params as { url: string };
    const card = (event.currentTarget as Element).closest<HTMLElement>(FIELD);
    if (!card || card.inert) {
      return;
    }
    this.#freeze(card, true);
    try {
      const saves: Promise<void>[] = [];
      for (const field of [card, ...card.querySelectorAll(FIELD)]) {
        field.dispatchEvent(
          new CustomEvent('type-de-champ-editor:flush', {
            bubbles: true,
            detail: { saves }
          })
        );
      }
      await Promise.all(saves);
      await httpRequest(url, { headers: this.#headers() }).turbo();
    } catch {
      this.#freeze(card, false);
    }
  }

  // the row a card collapsed into, unless the focus moved meanwhile
  returnFocusTargetConnected(button: HTMLElement) {
    const active = document.activeElement;
    if (
      !active ||
      active == document.body ||
      button.closest(FIELD)?.contains(active)
    ) {
      button.focus();
    }
  }

  // Until its row comes, the card takes no input, which would be saved after
  // the row, and the responses preceding the row leave it as it is. The row
  // overrides it (FieldRowComponent, focused). Neither class nor ARIA
  // attribute: the morph would carry them over to the row.
  #freeze(card: HTMLElement, frozen: boolean) {
    card.inert = frozen;
    if (frozen) {
      card.setAttribute('data-turbo-force', 'browser');
    } else {
      card.removeAttribute('data-turbo-force');
    }
  }

  // A response refreshes, as in any editor, the fields around the one it
  // touched, as rows and cards as they were when the request left. A field
  // opened or collapsed since stays as displayed: the morph leaves its copy as
  // it is.
  #keepDisplayed(stream: Element) {
    if (stream.getAttribute('action') != 'replace' || stream.matches(FORCED)) {
      return;
    }
    const content = stream.querySelector('template')?.content;
    if (!content) {
      return;
    }
    for (const field of content.querySelectorAll(FIELD)) {
      const displayed = document.getElementById(field.id);
      if (
        displayed &&
        content.contains(field) &&
        this.element.contains(displayed) &&
        displayed.classList.contains(ROW) != field.classList.contains(ROW)
      ) {
        field.replaceWith(displayed.cloneNode(true));
      }
    }
  }

  #headers() {
    return { [OPEN_CARDS_HEADER]: this.#openCards() };
  }

  // the stable ids ending their ids, dom_id(type_de_champ, :type_de_champ_editor)
  #openCards() {
    return [...this.element.querySelectorAll(`${FIELD}:not(.${ROW})`)]
      .map((card) => card.id.match(/_(\d+)$/)?.[1])
      .filter(Boolean)
      .join(',');
  }
}
