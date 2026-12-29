# frozen_string_literal: true

# The button of a card of a collapsed editor (EditorComponent.collapsed?)
# closing it back into its row (FieldRowComponent).
class TypesDeChampEditor::CollapseButtonComponent < ApplicationComponent
  def initialize(type_de_champ:)
    @type_de_champ = type_de_champ
  end

  def call
    tag.button(**button_options) do
      safe_join([t('.collapse'), ' ', tag.span(t('.collapse_field', libelle: @type_de_champ.display_libelle), class: 'fr-sr-only')])
    end
  end

  private

  def button_options
    {
      type: 'button',
      class: 'fr-btn fr-btn--tertiary-no-outline fr-btn--icon-left fr-icon-arrow-up-s-line',
      aria: { expanded: 'true' },
      data: {
        action: 'collapsed-fields-editor#collapse',
        collapsed_fields_editor_url_param: row_admin_procedure_type_de_champ_path(@type_de_champ.revision.procedure, @type_de_champ.stable_id),
      },
    }
  end
end
