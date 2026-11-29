require "sequel"

# Connexion à la base SQLite3 avec Sequel
# En Sequel, la connexion est généralement assignée à la constante DB.
# Sequel::Model s'associe automatiquement à cette base de données.
db_path = File.exist?("demoL3.db") ? "demoL3.db" : File.expand_path("demoL3.db", __dir__)
DB = Sequel.sqlite(db_path, :timeout => 5000)

