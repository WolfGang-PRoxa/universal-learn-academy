ActiveRecord::Base.establish_connection(
  :adapter  => "sqlite3",
  :database => "demoL3.db",
  :timeout => 5000
)