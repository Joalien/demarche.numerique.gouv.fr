import { Application } from '@hotwired/stimulus';
import { afterEach, beforeEach, expect, suite, test } from 'vite-plus/test';

import { FieldRowErrorsController } from './field_row_errors_controller';

const nextFrame = () => new Promise(requestAnimationFrame);

const fieldId = (stableId: number) =>
  `type_de_champ_editor_type_de_champ_${stableId}`;

const field = (stableId: number, className: string) => `
  <li id="${fieldId(stableId)}" class="${className}">
    <div class="type-de-champ-container" id="editor_error_type_de_champ_${stableId}">
      <div class="head">
        <div class="position">${stableId}</div>
        <div class="libelle">Champ ${stableId}</div>
      </div>
    </div>
  </li>
`;
const row = (stableId: number) =>
  field(stableId, 'type-de-champ type-de-champ-row');
const card = (stableId: number) => field(stableId, 'type-de-champ');

const summary = (errors: [number, string][]) => `
  <ul>
    ${errors
      .map(
        ([stableId, message]) => `
          <li>
            <a class="error-anchor" href="/admin/procedures/1/champs#editor_error_type_de_champ_${stableId}">Champ ${stableId}</a>
            ${message}
          </li>
        `
      )
      .join('')}
  </ul>
`;

suite('FieldRowErrorsController', () => {
  let application: Application;
  let element: HTMLElement;

  const marker = (stableId: number) =>
    document
      .getElementById(fieldId(stableId))
      ?.querySelector('.type-de-champ-row-error');
  const tooltip = (stableId: number) => {
    const icon = marker(stableId)?.querySelector('[role="img"]');
    return document.getElementById(
      icon?.getAttribute('aria-describedby') ?? ''
    );
  };

  const render = async (fields: string, errors: [number, string][]) => {
    element.innerHTML = `
      <div id="errors-summary">${summary(errors)}</div>
      <ul>${fields}</ul>
    `;
    await nextFrame();
  };

  beforeEach(async () => {
    application = Application.start();
    application.register('field-row-errors', FieldRowErrorsController);
    element = document.createElement('div');
    element.setAttribute('data-controller', 'field-row-errors');
    element.setAttribute(
      'data-field-row-errors-label-value',
      'Champ en erreur'
    );
    document.body.appendChild(element);
    await nextFrame();
  });

  afterEach(() => {
    element.remove();
    application.stop();
  });

  test('marks the rows of the fields in error, with their errors in a tooltip', async () => {
    await render(row(1) + row(2), [
      [2, 'doit être rempli.'],
      [2, 'est trop long.']
    ]);

    expect(marker(1)).toBeFalsy();
    expect(marker(2)?.previousElementSibling?.className).toBe('position');
    const icon = marker(2)?.querySelector('[role="img"]');
    expect(icon?.getAttribute('aria-label')).toBe('Champ en erreur');
    expect(icon?.getAttribute('tabindex')).toBe('0');
    expect(tooltip(2)?.getAttribute('role')).toBe('tooltip');
    expect(tooltip(2)?.textContent).toBe('doit être rempli. est trop long.');
  });

  test('leaves an open card alone, as it shows its errors', async () => {
    await render(card(1), [[1, 'doit être rempli.']]);

    expect(marker(1)).toBeFalsy();
  });

  test('follows the summary as the responses of the editor refresh it', async () => {
    await render(row(1) + row(2), [[1, 'doit être rempli.']]);

    document.getElementById('errors-summary')!.innerHTML = summary([
      [2, 'est trop long.']
    ]);
    await nextFrame();

    expect(marker(1)).toBeFalsy();
    expect(tooltip(2)?.textContent).toBe('est trop long.');
  });

  test('marks again a row rendered again', async () => {
    await render(row(1), [[1, 'doit être rempli.']]);

    document.getElementById(fieldId(1))!.outerHTML = row(1);
    await nextFrame();

    expect(tooltip(1)?.textContent).toBe('doit être rempli.');
    expect(element.querySelectorAll('.type-de-champ-row-error')).toHaveLength(
      1
    );
  });
});
