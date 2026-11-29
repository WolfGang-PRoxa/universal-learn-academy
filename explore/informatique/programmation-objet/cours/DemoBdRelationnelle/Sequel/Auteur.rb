class Auteur < Sequel::Model

  def to_s
    "<Auteur> '#{prenom} #{nom}', son identifiant : '#{id}'"
  end
end

