require 'bundler/setup'
# Configure les chemins pour charger les gems du Gemfile


# Les require necessaires



# Injection des hooks dans l'UC


# Chargement dynamique de tous les plugins du dossier operations/

# Initialisations
uc = UniteCentrale.new
ecran = uc.ecran

# Initialisation de la table de hachage des touches
touches = {
  "enter" => TFSpeciale.new("enter", -> { uc.validation })
}
# Les touches numériques
('0'..'9').each { |ch| touches[ch] = TNumerique.new(ch, ecran) }
# la touche Point
touches["."] = TPoint.new(".", ecran)

# REPL Interactif
puts "================================================================="
puts "  CALCULATRICE POSTFIXE ULTIME (Stratégie + Spécifiques + Hooks)"
puts "================================================================"
RegistreOperation.afficher_operations
puts "Commandes disponibles :"
puts "  - Quitter le programme :exit (ou :e,:q)"
puts "  - Saisir une expression 5 enter 3 +"
puts "----------------------------------------------------------------"

loop do
  print "calc> "
  input = gets
  break if input.nil?
  
  input = input.chomp.strip.downcase # Nettoie et met en minuscules
  next if input.empty?
  
  case input
  when ":exit", ":e", ":q"
    puts "Au revoir !"
    break
# when ....
# when ....
# when ....
# when ....

    begin
      tokens = input.split
      tokens.each do |token|
        # On passe le token en minuscules pour s'affranchir de la casse (ENTER, Enter, enter, MS, ms...)
        token_down = token.downcase
        if touches.key?(token)
          touches[token].activeToi
        else
          token.chars.each do |char|
            raise "Caractère inconnu : '#{char}'" unless touches.key?(char)
            touches[char].activeToi
          end
        end
      end
      puts "  #{ecran}"
    rescue => e
      puts "  [Erreur] #{e.message}"
      uc.init
      puts "  [Info] La calculatrice a été réinitialisée suite à l'erreur."
    end
  end
end