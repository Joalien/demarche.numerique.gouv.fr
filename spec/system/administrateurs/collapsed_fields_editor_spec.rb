# frozen_string_literal: true

describe 'As an administrateur I can edit the fields of a procedure one card at a time', js: true do
  let(:procedure) { procedures.individual }

  before do
    Flipper.enable(:collapsed_fields_editor, procedure)
    login_as administrateurs.default.user, scope: :user
    visit champs_admin_procedure_path(procedure)
  end

  scenario 'opening a field, editing it and collapsing it back into its row' do
    expect(page).to have_css('li.type-de-champ-row', count: 6)
    expect(page).not_to have_field('Libellé du champ')

    click_button 'Modifier le champ « Nom du projet »'

    expect(page).to have_field('Libellé du champ', with: 'Nom du projet', focused: true)
    expect(page).to have_css('button[aria-expanded="true"]', text: 'Replier le champ « Nom du projet »')

    fill_in 'Libellé du champ', with: 'Nom de l’association'
    click_button 'Replier'

    expect(page).to have_button('Modifier le champ « Nom de l’association »', focused: true)
    expect(page).not_to have_field('Libellé du champ')
    expect(page).to have_css('li.type-de-champ-row', count: 6)
  end

  scenario 'seeing on its row that a field is in error' do
    click_button 'Modifier le champ « Nom du projet »'
    fill_in 'Libellé du champ', with: ''
    expect(page).to have_css('#errors-summary', text: 'Le libellé du champ en position 1 doit être rempli')
    click_button 'Replier'
    expect(page).not_to have_field('Libellé du champ')

    within(first('li.type-de-champ-row')) do
      expect(page).to have_css('[role="img"][aria-label="Champ en erreur"]')
      expect(page).to have_css('[role="tooltip"]', text: 'Le libellé du champ en position 1 doit être rempli', visible: :all)
    end
  end
end
