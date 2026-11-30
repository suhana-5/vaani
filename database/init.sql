CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  ticket_id VARCHAR(8) UNIQUE NOT NULL,
  category VARCHAR(64) NOT NULL,
  department VARCHAR(96) NOT NULL,
  location VARCHAR(160) NOT NULL,
  phone VARCHAR(24),
  description TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted','Assigned','In Progress','Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at DESC);

INSERT INTO complaints (ticket_id, category, department, location, phone, description, status)
VALUES ('VN-4082','Garbage','Sanitation Department','Gandhi Chowk',NULL,'Garbage collection has been delayed near Gandhi Chowk.','In Progress')
ON CONFLICT (ticket_id) DO NOTHING;
INSERT INTO complaints (ticket_id, category, department, location, phone, description, status)
VALUES ('VN-1045','Damaged Roads','Public Works Department','MG Road',NULL,'There is a large pothole on MG Road.','Assigned')
ON CONFLICT (ticket_id) DO NOTHING;
INSERT INTO complaints (ticket_id, category, department, location, phone, description, status)
VALUES ('VN-7721','Water Supply','Water Board','Indiranagar',NULL,'Water supply is unavailable in the area.','Resolved')
ON CONFLICT (ticket_id) DO NOTHING;
