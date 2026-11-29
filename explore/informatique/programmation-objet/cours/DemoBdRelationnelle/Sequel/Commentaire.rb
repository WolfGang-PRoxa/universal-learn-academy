class Commentaire < Sequel::Model

  # Permet d'accepter :article => un_article lors de l'initialisation Commentaire.new(...)
  def initialize(values = {})
    article_obj = values.delete(:article) if values.is_a?(Hash)
    super
    self.article = article_obj if article_obj
  end

  # Avant la sauvegarde, synchronise la clé étrangère article_id si un article est associé
  def before_save
    if respond_to?(:article) && article
      article.save if article.new?
      self.article_id = article.id
    end
    super
  end

  def to_s
    "<Commentaire> contenu : '#{contenu}', identifiant : '#{id}' "+
    "concerne l'article N'#{article_id}'"
  end
end

