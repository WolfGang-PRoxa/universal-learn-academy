class Auteur < ActiveRecord::Base

  def to_s
    "<Auteur> '#{prenom} #{nom}', son identifiant : '#{id}'"
  end
end