# frozen_string_literal: true

describe TypesDeChampEditor::FieldRowComponent, type: :component do
  include Logic

  let_it_be(:procedure) do
    create(:procedure, public_type_de_champs: [
      { type: :yes_no, libelle: 'Avez-vous des enfants ?', stable_id: 1, mandatory: true },
      { type: :repetition, libelle: 'Enfants', stable_id: 2, condition: ds_eq(champ_value(1), constant(true)), children: [{ type: :text, libelle: 'Prénom', stable_id: 3 }] },
    ])
  end
  let(:type_de_champ) { procedure.draft_revision.type_de_champ(stable_id) }
  let(:component) { described_class.new(type_de_champ:) }

  before { render_inline(component) }

  context 'a field' do
    let(:stable_id) { 1 }

    it 'shows its number, label, type and requirement, and opens its card' do
      card_path = Rails.application.routes.url_helpers.card_admin_procedure_type_de_champ_path(procedure, 1)

      expect(page).to have_css('li#type_de_champ_editor_type_de_champ_1.type-de-champ-row:not([data-turbo-force])')
      expect(page).to have_css('.position', text: '1')
      expect(page).to have_css('.libelle', text: 'Avez-vous des enfants ?')
      expect(page).to have_css('.fr-badge', text: 'Oui/Non')
      expect(page).to have_css('.fr-badge', text: 'Obligatoire')
      expect(page).not_to have_css('.fr-badge', text: 'Conditionnel')
      expect(page).to have_css("button[aria-expanded='false'][data-collapsed-fields-editor-url-param='#{card_path}']:not([data-collapsed-fields-editor-target])", text: 'Modifier le champ « Avez-vous des enfants ? »')
    end

    it 'holds the anchor of its errors' do
      expect(page).to have_css('#editor_error_type_de_champ_1')
    end
  end

  context 'a repetition' do
    let(:stable_id) { 2 }

    it 'shows its condition, and what it holds as rows that do not open' do
      expect(page).to have_css('.position', text: '2')
      expect(page).to have_css('.fr-badge', text: 'Conditionnel')
      expect(page).to have_button('Modifier le champ « Enfants »')
      expect(page).to have_css('li.type-de-champ-row li#type_de_champ_editor_type_de_champ_3.type-de-champ-row', text: 'Prénom')
      expect(page).to have_css('#editor_error_type_de_champ_3')
      expect(page).not_to have_button('Modifier le champ « Prénom »')
    end
  end

  context 'the row a card collapsed into' do
    let(:stable_id) { 1 }
    let(:component) { described_class.new(type_de_champ:, focused: true) }

    it 'overrides the card as the browser holds it, and takes the focus back' do
      expect(page).to have_css('li.type-de-champ-row[data-turbo-force="server"]')
      expect(page).to have_css('button[data-collapsed-fields-editor-target="returnFocus"]', text: 'Modifier')
    end
  end
end
