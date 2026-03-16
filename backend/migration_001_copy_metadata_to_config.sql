UPDATE steps
SET config = metadata
WHERE metadata IS NOT NULL
  AND (config IS NULL OR config = '{}'::jsonb);

SELECT
  id,
  name,
  metadata AS old_metadata,
  config AS new_config
FROM steps
WHERE metadata IS NOT NULL
LIMIT 10;