class Article < Sequel::Model

  # Permet d'accepter :auteur => un_auteur lors de l'initialisation Article.new(...)
  def initialize(values = {})
    auteur_obj = values.delete(:auteur) if values.is_a?(Hash)
    super
    self.auteur = auteur_obj if auteur_obj
  end

  # Avant la sauvegarde, synchronise la clé étrangère auteur_id si un auteur est associé
  def before_save
    if respond_to?(:auteur) && auteur
      auteur.save if auteur.new?
      self.auteur_id = auteur.id
    end
    super
  end

  def to_s
    "<Article> '#{titre}', contenu : '#{contenu}', identifiant : '#{id}',"+
    " identifiant de l'auteur : '#{auteur_id}'"
  end
end

