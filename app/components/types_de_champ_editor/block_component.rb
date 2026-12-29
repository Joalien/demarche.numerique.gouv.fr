# frozen_string_literal: true

class TypesDeChampEditor::BlockComponent < ApplicationComponent
  # block: the revision, or a repetition and what it holds
  # open_cards: in a collapsed editor, the fields shown as cards (OpenCards)
  def initialize(block:, type_de_champs:, open_cards: nil)
    @block = block
    @type_de_champs = type_de_champs
    @open_cards = open_cards
  end

  private

  def block_id
    dom_id(@block, :types_de_champ_editor_block)
  end

  def row?(type_de_champ)
    @open_cards&.row?(type_de_champ)
  end
end
