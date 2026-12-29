import { Application } from '@hotwired/stimulus';
import { afterEach, beforeEach, expect, suite, test, vi } from 'vite-plus/test';

import { CollapsedFieldsEditorController } from './collapsed_fields_editor_controller';
import { TypeDeChampEditorController } from './type_de_champ_editor_controller';

const nextFrame = () => new Promise(requestAnimationFrame);

const path = '/admin/procedures/1/types_de_champ';
const fieldId = (stableId: number) =>
  `type_de_champ_editor_type_de_champ_${stableId}`;

const card = (stableId: number, content = '') => `
  <li id="${fieldId(stableId)}" class="type-de-champ" data-controller="type-de-champ-editor">
    <form action="${path}/${stableId}" method="post">
      <input type="hidden" name="_method" value="patch">
      <input type="text" name="type_de_champ[libelle]" value="Champ ${stableId}">
    </form>
    ${content}
    <button type="button" data-action="collapsed-fields-editor#collapse" data-collapsed-fields-editor-url-param="${path}/${stableId}/row">
      Replier
    </button>
  </li>
`;

const row = (stableId: number, attributes = '') => `
  <li id="${fieldId(stableId)}" class="type-de-champ type-de-champ-row">
    <button type="button" data-action="collapsed-fields-editor#open" data-collapsed-fields-editor-url-param="${path}/${stableId}/card" ${attributes}>
      Modifier
    </button>
  </li>
`;

function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => (resolve = r));
  return { promise, resolve };
}

const noContent = () => new Response(null, { status: 204 });
const spyOnFetch = () =>
  vi.spyOn(window, 'fetch').mockImplementation(async () => noContent());

suite('CollapsedFieldsEditorController', () => {
  let application: Application;
  let element: HTMLElement;
  let fetch: ReturnType<typeof spyOnFetch>;

  const field = (stableId: number) =>
    document.getElementById(fieldId(stableId)) as HTMLElement;
  // form actions come absolute
  const requestedUrls = () =>
    fetch.mock.calls.map(
      ([url]) => new URL(String(url), location.href).pathname
    );
  const requestedHeader = (index: number) =>
    (fetch.mock.calls[index][1]?.headers as Headers).get('X-Open-Cards');
  const collapseButton = (stableId: number) =>
    field(stableId).querySelector<HTMLButtonElement>(
      ':scope > [data-action="collapsed-fields-editor#collapse"]'
    )!;
  const openButton = (stableId: number) =>
    field(stableId).querySelector<HTMLButtonElement>('button')!;

  const render = async (fields: string) => {
    element.innerHTML = `<ul>${fields}</ul>`;
    await nextFrame();
  };

  const type = (stableId: number, value: string) => {
    const input =
      field(stableId).querySelector<HTMLInputElement>('input[type="text"]')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const renderStream = async (
    target: string,
    template: string,
    attributes = ''
  ) => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<turbo-stream action="replace" target="${target}" ${attributes}><template>${template}</template></turbo-stream>`
    );
    await vi.waitFor(() =>
      expect(document.querySelector('turbo-stream')).toBeNull()
    );
  };

  beforeEach(async () => {
    fetch = spyOnFetch();
    application = Application.start();
    application.register(
      'collapsed-fields-editor',
      CollapsedFieldsEditorController
    );
    application.register('type-de-champ-editor', TypeDeChampEditorController);
    element = document.createElement('div');
    element.setAttribute('data-controller', 'collapsed-fields-editor');
    document.body.appendChild(element);
    await nextFrame();
  });

  afterEach(() => {
    element.remove();
    application.stop();
    vi.restoreAllMocks();
  });

  test('names the open cards in the Turbo requests of the editor', async () => {
    await render(card(1) + row(2) + card(3));
    const headers: Record<string, string> = {};

    field(1)
      .querySelector('form')!
      .dispatchEvent(
        new CustomEvent('turbo:before-fetch-request', {
          bubbles: true,
          detail: { fetchOptions: { headers } }
        })
      );

    expect(headers['X-Open-Cards']).toBe('1,3');
  });

  test('names the open cards in the saves of a card', async () => {
    await render(card(1) + row(2));

    type(1, 'Nom');

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(requestedUrls()).toEqual([`${path}/1`]);
    expect(requestedHeader(0)).toBe('1');
  });

  test('opens a card once, however often its button is clicked', async () => {
    await render(card(1) + row(2));
    fetch.mockReturnValueOnce(deferred().promise);

    openButton(2).click();
    openButton(2).click();

    expect(requestedUrls()).toEqual([`${path}/2/card`]);
    expect(requestedHeader(0)).toBe('1');
  });

  test('collapses a card once its pending save is answered', async () => {
    await render(card(1));
    const save = deferred();
    fetch.mockReturnValueOnce(save.promise);

    type(1, 'Prénom');
    collapseButton(1).click();

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(requestedUrls()).toEqual([`${path}/1`]);
    expect(field(1).inert).toBe(true);
    expect(field(1).getAttribute('data-turbo-force')).toBe('browser');

    await nextFrame();
    expect(fetch).toHaveBeenCalledTimes(1);

    save.resolve(noContent());

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(requestedUrls()[1]).toBe(`${path}/1/row`);
  });

  test('collapses a repetition once the saves of the cards it holds are answered', async () => {
    await render(card(1, `<ul>${card(2)}</ul>`));
    const save = deferred();
    fetch.mockReturnValue(save.promise);

    type(2, 'Prénom');
    collapseButton(1).click();

    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await nextFrame();
    expect(requestedUrls()).not.toContain(`${path}/1/row`);

    fetch.mockImplementation(async () => noContent());
    save.resolve(noContent());

    await vi.waitFor(() => expect(requestedUrls()).toContain(`${path}/1/row`));
    expect(requestedUrls().at(-1)).toBe(`${path}/1/row`);
  });

  test('collapses a card once the forms Turbo submits from it are answered', async () => {
    await render(card(1));
    const form = field(1).querySelector('form')!;

    form.dispatchEvent(
      new CustomEvent('turbo:submit-start', { bubbles: true })
    );
    collapseButton(1).click();

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(fetch).not.toHaveBeenCalled();

    form.dispatchEvent(new CustomEvent('turbo:submit-end', { bubbles: true }));

    await vi.waitFor(() => expect(requestedUrls()).toEqual([`${path}/1/row`]));
  });

  test('collapses a card once, however often its button is clicked', async () => {
    await render(card(1));

    collapseButton(1).click();
    collapseButton(1).click();

    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    await nextFrame();
    expect(requestedUrls()).toEqual([`${path}/1/row`]);
  });

  test('makes the card editable again when its row does not come', async () => {
    await render(card(1));
    fetch.mockResolvedValueOnce(new Response(null, { status: 404 }));

    collapseButton(1).click();

    await vi.waitFor(() => expect(field(1).inert).toBe(false));
    expect(field(1).hasAttribute('data-turbo-force')).toBe(false);
  });

  test('keeps as displayed a field a response renders otherwise', async () => {
    await render(card(1) + row(2));

    await renderStream(fieldId(2), card(2));

    expect(field(2).classList.contains('type-de-champ-row')).toBe(true);
  });

  test('lets the stream of a card replace its row', async () => {
    await render(card(1) + row(2));

    await renderStream(fieldId(2), card(2), 'data-turbo-force="server"');

    expect(field(2).classList.contains('type-de-champ-row')).toBe(false);
  });

  test('gives the focus back to the row a card collapsed into', async () => {
    await render(card(1));

    field(1).outerHTML = row(
      1,
      'data-collapsed-fields-editor-target="returnFocus"'
    );
    await nextFrame();

    expect(document.activeElement).toBe(openButton(1));
  });

  test('leaves the focus where it moved while the card collapsed', async () => {
    await render(card(1) + card(2));
    const input =
      field(2).querySelector<HTMLInputElement>('input[type="text"]')!;
    input.focus();

    field(1).outerHTML = row(
      1,
      'data-collapsed-fields-editor-target="returnFocus"'
    );
    await nextFrame();

    expect(document.activeElement).toBe(input);
  });
});
