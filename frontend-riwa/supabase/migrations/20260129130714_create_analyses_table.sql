CREATE TABLE IF NOT EXISTS analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  water_percentage numeric(5, 2) NOT NULL,
  status text NOT NULL CHECK (status IN ('CRITICAL', 'NORMAL')),
  ai_alert_report text NOT NULL,
  segmented_image text,
  original_filename text,
  analyzed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read access to analyses"
  ON analyses
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public insert to analyses"
  ON analyses
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE INDEX idx_analyses_analyzed_at ON analyses(analyzed_at DESC);
CREATE INDEX idx_analyses_status ON analyses(status);