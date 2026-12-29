# frozen_string_literal: true

class TypesDeChampEditor::EditorComponent < ApplicationComponent
  # public fields, what repetitions hold included, beyond which the editor
  # collapses on its own
  MAX_FIELD_CARDS = 100

  # A collapsed editor shows a row per public field and loads its card on
  # demand: the cards of a few hundred fields weigh megabytes, while one field
  # is edited at a time. Private annotations keep their cards.
  def self.collapsed?(revision)
    revision.procedure.feature_enabled?(:collapsed_fields_editor) ||
      revision.public_flat_type_de_champs.size > MAX_FIELD_CARDS
  end

  def initialize(revision:, is_annotation: false)
    @revision = revision
    @is_annotation = is_annotation
  end

  private

  def annotations?
    @is_annotation
  end

  def collapsed?
    !annotations? && self.class.collapsed?(@revision)
  end

  # none open on the page: each card opens on demand
  def open_cards
    TypesDeChampEditor::OpenCards.none if collapsed?
  end

  # a collapsed editor shows on each row whether its field is in error
  def html_data
    return { turbo: 'true' } unless collapsed?

    {
      turbo: 'true',
      controller: 'collapsed-fields-editor field-row-errors',
      field_row_errors_label_value: t('.field_in_error'),
    }
  end

  def type_de_champs
    if annotations?
      @revision.private_root_type_de_champs
    else
      @revision.public_root_type_de_champs
    end
  end

  def validation_context
    if annotations?
      :private_type_de_champs_editor
    else
      :public_type_de_champs_editor
    end
  end
end
