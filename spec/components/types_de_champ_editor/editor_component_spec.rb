# frozen_string_literal: true

describe TypesDeChampEditor::EditorComponent, type: :component do
  let(:revision) { procedure.draft_revision }
  let(:procedure) { create(:procedure, private_type_de_champs:, public_type_de_champs:) }
  let(:private_type_de_champs) { [{ type: :repetition, children: [], libelle: 'private' }] }
  let(:public_type_de_champs) { [{ type: :repetition, children: [], libelle: 'public' }] }

  describe 'render' do
    subject { render_inline(described_class.new(revision:, is_annotation:)) }

    context 'public_type_de_champs' do
      let(:is_annotation) { false }

      it 'does not render private champs errors' do
        expect(subject).not_to have_text("private")
        expect(subject).to have_selector("a", text: "public")
        expect(subject).to have_text("doit comporter au moins un champ répétable")
      end
    end

    context 'private_type_de_champs' do
      let(:is_annotation) { true }

      it 'does not render public champs errors' do
        expect(subject).to have_selector("a", text: "private")
        expect(subject).to have_text("doit comporter au moins un champ répétable")
        expect(subject).not_to have_text("public")
      end
    end

    context 'collapsed' do
      let(:public_type_de_champs) do
        [
          { type: :text, libelle: 'Nom', mandatory: true },
          { type: :repetition, libelle: 'Enfants', children: [{ type: :text, libelle: 'Prénom' }] },
        ]
      end

      before { Flipper.enable(:collapsed_fields_editor, procedure) }

      context 'public fields' do
        let(:is_annotation) { false }

        it 'renders a row per field, what a repetition holds included, and no card' do
          expect(subject).to have_selector('[data-controller~="collapsed-fields-editor"]')
          expect(subject).to have_selector('li.type-de-champ-row', count: 3)
          expect(subject).not_to have_selector('li.type-de-champ:not(.type-de-champ-row)')
          expect(subject).to have_button('Modifier le champ « Nom »')
          expect(subject).to have_button('Modifier le champ « Enfants »')
          expect(subject).not_to have_button('Modifier le champ « Prénom »')
        end

        it 'shows on each row whether its field is in error' do
          expect(subject).to have_selector('[data-controller~="field-row-errors"][data-field-row-errors-label-value="Champ en erreur"]')
        end
      end

      context 'private annotations' do
        let(:is_annotation) { true }

        it 'keeps the cards' do
          expect(subject).not_to have_selector('[data-controller~="collapsed-fields-editor"]')
          expect(subject).not_to have_selector('li.type-de-champ-row')
          expect(subject).to have_selector('li.type-de-champ input[value="private"]')
        end
      end
    end

    context 'not collapsed' do
      let(:is_annotation) { false }

      it 'renders cards' do
        expect(subject).not_to have_selector('li.type-de-champ-row')
        expect(subject).to have_selector('li.type-de-champ input[value="public"]')
      end
    end

    context 'beyond the public fields the editor shows as cards' do
      let(:is_annotation) { false }
      let(:public_type_de_champs) { [{ type: :text }, { type: :repetition, children: [{ type: :text }] }] }
      let(:private_type_de_champs) { [{ type: :text }, { type: :text }, { type: :text }] }

      before { stub_const('TypesDeChampEditor::EditorComponent::MAX_FIELD_CARDS', max_field_cards) }

      context 'counting what repetitions hold' do
        let(:max_field_cards) { 2 }

        it 'collapses on its own' do
          expect(subject).to have_selector('li.type-de-champ-row', count: 3)
        end
      end

      context 'not counting private annotations' do
        let(:max_field_cards) { 3 }

        it 'keeps the cards' do
          expect(subject).not_to have_selector('li.type-de-champ-row')
        end
      end
    end
  end
end
