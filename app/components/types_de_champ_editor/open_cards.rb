# frozen_string_literal: true

# The public fields a collapsed editor (EditorComponent.collapsed?) shows as
# cards: the others show as rows (FieldRowComponent), each opening its card on
# demand. A request that does not say which cards are open finds them all open.
class TypesDeChampEditor::OpenCards
  def self.none = new([])
  def self.all = new(nil)

  def initialize(stable_ids)
    @stable_ids = stable_ids&.to_set
  end

  def include?(type_de_champ) = @stable_ids.nil? || @stable_ids.include?(type_de_champ.stable_id)

  def row?(type_de_champ) = !include?(type_de_champ)
end
