CREATE TABLE IF NOT EXISTS media.upload (
    upload_id uuid PRIMARY KEY,
    username text NOT NULL,
    request jsonb NOT NULL,
    snapshot_key text,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'queued')),
    created_at timestamptz NOT NULL DEFAULT now()
);
