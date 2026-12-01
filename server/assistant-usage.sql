CREATE TABLE IF NOT EXISTS fabric_assistant_usage (
  usage_date date PRIMARY KEY,
  requests integer NOT NULL CHECK (requests > 0)
);
