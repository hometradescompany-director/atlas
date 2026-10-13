-- Internal class D experiment. No tables, seeds, routes, activation or doctrine promotion.
-- Explicit service-role writes serialize on one namespace; system_events is sole state.
CREATE OR REPLACE FUNCTION public.triadic_registry_history()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  e public.system_events%ROWTYPE;
  p jsonb;
  n jsonb;
  parent jsonb;
  expected jsonb;
  nodes jsonb := '{}'::jsonb;
  history jsonb := '[]'::jsonb;
  requests uuid[] := ARRAY[]::uuid[];
  ordinal bigint := 0;
  segment integer;
  path_key text;
  hypothesis text;
  seeds constant jsonb := '[
    {"id":"atlas:0","parentId":null,"path":[],"root":null,"schemaVersion":1},
    {"id":"atlas:1","parentId":"atlas:0","path":[1],"root":"infrastructure","schemaVersion":1},
    {"id":"atlas:2","parentId":"atlas:0","path":[2],"root":"evolving-system","schemaVersion":1},
    {"id":"atlas:3","parentId":"atlas:0","path":[3],"root":"twin-steward","schemaVersion":1}
  ]'::jsonb;
BEGIN
  -- A single SQL statement snapshot supplies the complete stream (no API row limit).
  FOR e IN
    SELECT * FROM public.system_events
    WHERE starts_with(name, 'triadic_registry.') OR cell_kind = 'TriadicRegistry'
    ORDER BY (payload->>'sequence')::bigint
  LOOP
    ordinal := ordinal + 1;
    p := e.payload;
    IF e.name NOT IN ('triadic_registry.initialized', 'triadic_registry.child_allocated')
      OR e.pillar <> 'steward' OR e.cell_kind IS DISTINCT FROM 'TriadicRegistry'
      OR e.actor_user_id IS NULL OR jsonb_typeof(p) IS DISTINCT FROM 'object'
      OR p->'version' IS DISTINCT FROM '1'::jsonb
      OR p->'sequence' IS DISTINCT FROM to_jsonb(ordinal)
      OR jsonb_typeof(p->'requestId') IS DISTINCT FROM 'string'
      OR (p->>'requestId') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      OR e.dedup_key IS DISTINCT FROM 'triadic_registry:' || (p->>'requestId')
      OR jsonb_typeof(p->'evidenceRefs') IS DISTINCT FROM 'array'
      OR ordinal > 9007199254740991 THEN
      RAISE EXCEPTION 'Invalid triadic history envelope';
    END IF;
    IF (p->>'requestId')::uuid = ANY(requests) THEN
      RAISE EXCEPTION 'Duplicate triadic request';
    END IF;
    requests := array_append(requests, (p->>'requestId')::uuid);
    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(p->'evidenceRefs') ref
      WHERE jsonb_typeof(ref) <> 'string' OR length(ref #>> '{}') NOT BETWEEN 1 AND 512
        OR (ref #>> '{}') ~ U&'[\0001-\0020\007f]'
    ) OR (SELECT count(*) <> count(DISTINCT ref)
      FROM jsonb_array_elements(p->'evidenceRefs') ref) THEN
      RAISE EXCEPTION 'Invalid opaque evidence references';
    END IF;
    IF e.name = 'triadic_registry.initialized' THEN
      IF ordinal <> 1 OR p->'nodes' IS DISTINCT FROM seeds OR e.cell_id IS DISTINCT FROM 'atlas:0'
        OR (p - ARRAY['version','sequence','requestId','evidenceRefs','nodes']) <> '{}'::jsonb THEN
        RAISE EXCEPTION 'Invalid triadic initialization';
      END IF;
      FOR n IN SELECT value FROM jsonb_array_elements(seeds) LOOP
        nodes := nodes || jsonb_build_object(n->>'id', n);
      END LOOP;
    ELSE
      IF ordinal = 1 OR (p - ARRAY['version','sequence','requestId','evidenceRefs','node']) <> '{}'::jsonb
        OR jsonb_typeof(p->'node') IS DISTINCT FROM 'object' THEN
        RAISE EXCEPTION 'Missing initialization or malformed allocation';
      END IF;
      n := p->'node';
      parent := nodes->(n->>'parentId');
      IF parent IS NULL OR jsonb_typeof(n->'path') IS DISTINCT FROM 'array'
        OR jsonb_array_length(n->'path') <> jsonb_array_length(parent->'path') + 1 THEN
        RAISE EXCEPTION 'Invalid stored parent or path';
      END IF;
      IF jsonb_typeof(n->'path'->-1) IS DISTINCT FROM 'number' THEN
        RAISE EXCEPTION 'Invalid stored segment';
      END IF;
      IF (n->'path'->>-1)::numeric NOT BETWEEN 1 AND 2147483647
        OR (n->'path'->>-1)::numeric <> trunc((n->'path'->>-1)::numeric) THEN
        RAISE EXCEPTION 'Invalid stored segment';
      END IF;
      segment := (n->'path'->>-1)::integer;
      path_key := CASE WHEN parent->>'id' = 'atlas:0' THEN segment::text
        ELSE substring(parent->>'id' FROM 7) || '.' || segment::text END;
      hypothesis := CASE WHEN parent->>'id' <> 'atlas:0' THEN parent->>'root'
        WHEN segment = 1 THEN 'infrastructure' WHEN segment = 2 THEN 'evolving-system'
        WHEN segment = 3 THEN 'twin-steward' ELSE NULL END;
      expected := jsonb_build_object('id', 'atlas:' || path_key, 'parentId', parent->>'id',
        'path', (parent->'path') || to_jsonb(segment), 'root', hypothesis, 'schemaVersion', 1);
      IF n IS DISTINCT FROM expected OR nodes ? (n->>'id')
        OR e.cell_id IS DISTINCT FROM n->>'id' THEN
        RAISE EXCEPTION 'Noncanonical or duplicate stored allocation';
      END IF;
      nodes := nodes || jsonb_build_object(n->>'id', n);
    END IF;
    history := history || jsonb_build_array(jsonb_build_object(
      'id', e.id, 'name', e.name, 'actorUserId', e.actor_user_id,
      'occurredAt', e.occurred_at, 'payload', p));
  END LOOP;
  RETURN history;
END;
$$;

CREATE OR REPLACE FUNCTION public.triadic_registry_write(
  _operation text, _request_id uuid, _actor_user_id uuid,
  _evidence_refs text[], _parent_id text, _segment integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  history jsonb;
  prior jsonb;
  parent jsonb;
  n jsonb;
  p jsonb;
  path_key text;
  hypothesis text;
  event_name text;
BEGIN
  IF _request_id IS NULL OR _actor_user_id IS NULL
    OR NOT coalesce(public.is_staff(_actor_user_id), false) THEN
    RAISE EXCEPTION 'An attributable staff actor and request UUID are required';
  END IF;
  IF _operation IS NULL OR _operation NOT IN ('initialize','allocate')
    OR _evidence_refs IS NULL OR coalesce(array_ndims(_evidence_refs), 1) <> 1
    OR EXISTS (SELECT 1 FROM unnest(_evidence_refs) ref
      WHERE ref IS NULL OR length(ref) NOT BETWEEN 1 AND 512 OR ref ~ U&'[\0001-\0020\007f]')
    OR (SELECT count(*) <> count(DISTINCT ref) FROM unnest(_evidence_refs) ref)
    OR (_operation = 'initialize' AND (_parent_id IS NOT NULL OR _segment IS NOT NULL))
    OR (_operation = 'allocate' AND (_parent_id IS NULL OR _segment IS NULL OR _segment <= 0)) THEN
    RAISE EXCEPTION 'Invalid triadic request';
  END IF;
  PERFORM pg_advisory_xact_lock(742193, 1);
  history := public.triadic_registry_history();
  SELECT value INTO prior FROM jsonb_array_elements(history)
    WHERE value->'payload'->>'requestId' = _request_id::text;
  event_name := CASE WHEN _operation = 'initialize' THEN 'triadic_registry.initialized'
    ELSE 'triadic_registry.child_allocated' END;
  IF prior IS NOT NULL THEN
    IF prior->>'name' <> event_name OR prior->>'actorUserId' <> _actor_user_id::text
      OR prior->'payload'->'evidenceRefs' <> to_jsonb(_evidence_refs)
      OR (_operation = 'allocate' AND (
        prior->'payload'->'node'->>'parentId' IS DISTINCT FROM _parent_id
        OR (prior->'payload'->'node'->'path'->>-1)::integer IS DISTINCT FROM _segment)) THEN
      RAISE EXCEPTION 'Conflicting triadic request retry';
    END IF;
    RETURN history;
  END IF;
  p := jsonb_build_object('version', 1, 'sequence', jsonb_array_length(history)::bigint + 1,
    'requestId', _request_id, 'evidenceRefs', to_jsonb(_evidence_refs));
  IF _operation = 'initialize' THEN
    IF jsonb_array_length(history) <> 0 THEN RAISE EXCEPTION 'Already initialized'; END IF;
    p := p || jsonb_build_object('nodes', '[
      {"id":"atlas:0","parentId":null,"path":[],"root":null,"schemaVersion":1},
      {"id":"atlas:1","parentId":"atlas:0","path":[1],"root":"infrastructure","schemaVersion":1},
      {"id":"atlas:2","parentId":"atlas:0","path":[2],"root":"evolving-system","schemaVersion":1},
      {"id":"atlas:3","parentId":"atlas:0","path":[3],"root":"twin-steward","schemaVersion":1}
    ]'::jsonb);
  ELSE
    IF jsonb_array_length(history) = 0 THEN RAISE EXCEPTION 'Uninitialized triadic registry'; END IF;
    SELECT value INTO parent FROM (
      SELECT seed.value FROM jsonb_array_elements(history->0->'payload'->'nodes') seed
      UNION ALL
      SELECT event.value->'payload'->'node' FROM jsonb_array_elements(history) event
        WHERE event.value->>'name' = 'triadic_registry.child_allocated'
    ) candidates WHERE value->>'id' = _parent_id;
    IF parent IS NULL THEN RAISE EXCEPTION 'Unknown triadic parent'; END IF;
    path_key := CASE WHEN _parent_id = 'atlas:0' THEN _segment::text
      ELSE substring(_parent_id FROM 7) || '.' || _segment::text END;
    IF EXISTS (SELECT 1 FROM public.system_events
      WHERE cell_kind = 'TriadicRegistry' AND cell_id = 'atlas:' || path_key)
      OR path_key IN ('0','1','2','3') THEN
      RAISE EXCEPTION 'Duplicate triadic lineage path';
    END IF;
    hypothesis := CASE WHEN _parent_id <> 'atlas:0' THEN parent->>'root'
      WHEN _segment = 1 THEN 'infrastructure' WHEN _segment = 2 THEN 'evolving-system'
      WHEN _segment = 3 THEN 'twin-steward' ELSE NULL END;
    n := jsonb_build_object('id', 'atlas:' || path_key, 'parentId', _parent_id,
      'path', (parent->'path') || to_jsonb(_segment), 'root', hypothesis, 'schemaVersion', 1);
    p := p || jsonb_build_object('node', n);
  END IF;
  INSERT INTO public.system_events(name, pillar, actor_user_id, cell_kind, cell_id, payload, dedup_key)
    VALUES(event_name, 'steward', _actor_user_id, 'TriadicRegistry',
      CASE WHEN _operation = 'initialize' THEN 'atlas:0' ELSE n->>'id' END,
      p, 'triadic_registry:' || _request_id::text);
  -- Validate after append in the same transaction. Failure rolls the write back.
  RETURN public.triadic_registry_history();
END;
$$;

REVOKE ALL ON FUNCTION public.triadic_registry_history() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.triadic_registry_write(text, uuid, uuid, text[], text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.triadic_registry_history() TO service_role;
GRANT EXECUTE ON FUNCTION public.triadic_registry_write(text, uuid, uuid, text[], text, integer)
  TO service_role;
