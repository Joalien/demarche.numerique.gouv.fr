# frozen_string_literal: true

# A field of a collapsed editor (EditorComponent.collapsed?) closed into a row:
# its number, label, type and badges, and the button loading its card in its
# place. Row and card share the same id, so the streams of the editor target
# either one.
class TypesDeChampEditor::FieldRowComponent < ApplicationComponent
  attr_reader :type_de_champ

  # index: its index in its block, when the caller iterates over it
  # openable: false for the fields of a repetition closed into a row
  # focused: the row a card collapsed into, which takes the focus back
  def initialize(type_de_champ:, index: nil, openable: true, focused: false)
    @type_de_champ = type_de_champ
    @index = index
    @openable = openable
    @focused = focused
  end

  private

  delegate :revision, to: :type_de_champ
  delegate :procedure, to: :revision

  def index
    @index ||= type_de_champ.flat_siblings.index(type_de_champ)
  end

  def libelle
    type_de_champ.display_libelle
  end

  # the stream of a collapse overrides the card as the browser keeps it
  # meanwhile (collapsed_fields_editor_controller.ts)
  def html_options
    {
      id: dom_id(type_de_champ, :type_de_champ_editor),
      class: class_names('type-de-champ type-de-champ-row', 'type-header-section': type_de_champ.header_section?),
      data: @focused ? { turbo_force: :server } : nil,
    }
  end

  def type_label
    t(type_de_champ.type_champ, scope: 'activerecord.attributes.type_de_champ.type_champs', app_name: APPLICATION_NAME)
  end

  def open_button_options
    {
      type: 'button',
      class: 'fr-btn fr-btn--sm fr-btn--tertiary-no-outline fr-btn--icon-left fr-icon-edit-line',
      aria: { expanded: 'false' },
      data: {
        action: 'collapsed-fields-editor#open',
        collapsed_fields_editor_url_param: card_admin_procedure_type_de_champ_path(procedure, type_de_champ.stable_id),
        collapsed_fields_editor_target: ('returnFocus' if @focused),
      },
    }
  end

  def children
    type_de_champ.repetition? ? type_de_champ.flat_children : []
  end
end
