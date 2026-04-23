# How Anton Should Ingest Information And Store It As Memory

## Goal

This document defines what should happen after Anton has raw source data such as:

- email messages and threads
- Obsidian markdown files
- meeting recaps and transcripts
- bookmarks
- PDFs and local files
- future connectors such as Notion, Linear, Slack, Calendar, Drive, and others

The problem is not just ingestion.

The real problem is controlled transformation:

1. turn raw source objects into canonical artifacts
2. segment those artifacts into evidence-bearing fragments
3. extract structure and meaning without losing provenance
4. consolidate repeated evidence into durable memory objects
5. keep those memories continuously updated as new evidence arrives

Anton should not be a one-pass ETL system.

It should be a continuously consolidating memory engine.

## The Core Design Position

Anton should use a multi-stage, evidence-first memory pipeline:

1. source capture
2. raw version storage
3. canonical normalization
4. fragment and structure extraction
5. entity and episode binding
6. memory object creation
7. consolidation and revision
8. index projection
9. working-context refresh
10. feedback-driven improvement

This is better than a direct source-to-vector approach because the product's job is not only to retrieve text. It is to maintain a consistent, explainable personal memory model over time.

## What Anton Must Not Do

Before defining the best pipeline, it helps to reject weaker architectures.

### Do not map each source directly to one memory type

Bad mental model:

- Obsidian note -> semantic memory
- email -> social memory
- meeting recap -> episodic memory

Why this fails:

- one artifact often feeds several memory systems at once
- an email can create episodic, social, semantic, and prospective memory simultaneously
- a note can contain procedure, preference, fact, decision, and project context

Resolution:

- classification should be multi-dimensional, not one-bucket.

### Do not let connectors write final memory tables directly

Why this fails:

- every source will encode its own assumptions
- cross-source consistency will collapse
- evolving the core memory model becomes painful

Resolution:

- connectors emit raw objects and normalized source envelopes
- the core pipeline owns canonical memory construction

### Do not let LLM extraction be the only structuring mechanism

Why this fails:

- hallucination risk
- unstable output shape
- poor replayability
- hard to compare extraction quality across versions

Resolution:

- use deterministic parsing first
- use model-assisted extraction second
- require evidence and confidence for every derived memory object

### Do not overwrite knowledge in place without history

Why this fails:

- users need to know what changed and when
- facts may be superseded, not simply replaced
- learning systems need revision history

Resolution:

- preserve raw versions
- preserve memory revisions
- track supersession rather than destructive overwrite

## The Pipeline At A Glance

```text
Source Connector
   ->
Source Object + Version Ledger
   ->
Raw Blob Store / Raw Payload Store
   ->
Canonical Artifact Normalizer
   ->
Artifact Parts + Fragments + Source Spans
   ->
Deterministic Structure Extraction
   ->
Model-Assisted Extraction
   ->
Entity Resolution + Episode Formation
   ->
Memory Consolidation
   ->
Facts / Commitments / Procedures / Summaries / Profiles
   ->
FTS / Vector / Graph / Temporal / Working-Context Projections
   ->
User Feedback + Continuous Reprocessing
```

## The Ingestion Contract For Any Source

Anton should scale to future sources by forcing every connector into the same contract.

Each connector should produce three things:

1. `SourceObject`
   - the external thing as the source understands it
   - examples: email message, thread, markdown file, page, issue, event

2. `SourceObjectVersion`
   - a specific observed state of that object
   - immutable once written

3. `NormalizedArtifactEnvelope`
   - a source-independent representation used by the core memory pipeline

### Required fields for every source object

- connector id
- account or workspace id
- external object id
- external parent id if any
- object kind
- source timestamps
- checksum or change token
- access path or source locator
- raw payload reference

### Why this contract matters

If every connector is allowed to invent its own internal shape:

- cross-source joins become brittle
- extraction logic becomes source-specific forever
- the memory model stops being universal

### Counterargument

- forcing everything through one contract loses source-specific richness

Why that concern is valid:

- some sources have structure others do not
- email threads and Linear issues are not the same

Resolution:

- require a shared minimum contract
- preserve source-specific detail in typed metadata blobs and source-specific parser stages
- normalize only what should be shared

## The Two-Layer Truth Model

Anton should separate:

1. source truth
2. memory truth

### Source truth

This is what the external system said or stored.

Examples:

- the exact email body
- the exact markdown file contents
- the Gmail labels at a point in time
- the exact issue description from Linear

### Memory truth

This is what Anton currently believes after interpretation.

Examples:

- the thread implies Alice owns the next draft
- this note is part of the Atlas project
- these three artifacts describe the same meeting
- the user's standing preference is weekly summaries, not daily ones

### Why this separation is mandatory

A second brain must preserve both:

- what happened in the source
- what Anton inferred from it

Without this separation:

- provenance disappears
- contradictions are hard to manage
- model upgrades become destructive

## The Canonical Storage Strategy

Anton should use three persistence layers:

1. immutable raw source storage
2. canonical relational memory store
3. rebuildable derived indexes

### 1. Immutable raw source storage

Purpose:

- replay parsing and extraction
- audit sync correctness
- compare parser versions
- recover from bugs in downstream logic

Recommended contents:

- raw payload JSON
- raw MIME email bodies
- attachment blobs
- binary files
- transcript files
- parser snapshots if needed

### 2. Canonical relational memory store

Purpose:

- source of truth for memory objects and their links

Why relational storage is still the best center

- memory has many explicit relationships
- revisions and provenance need transactions
- future connectors should reuse the same schema
- graph and vector layers should remain projections, not truth

### 3. Rebuildable derived indexes

Purpose:

- fast search and ranking

Examples:

- FTS tables
- embeddings
- vector index
- graph projections
- temporal rollups
- working-memory snapshots

## The Most Important Data Modeling Decision

Anton should use a hybrid schema:

- a generic `memory_node` registry for all first-class memory objects
- a generic `memory_edge` registry for typed relationships
- subtype tables for kind-specific fields

This is the right balance between:

- extensibility
- query clarity
- cross-type linking
- connector independence

### Why not only separate tables with ad hoc foreign keys

That approach looks simpler at first.

But over time:

- every new memory type adds more custom joins
- links across kinds become inconsistent
- the graph layer becomes bolted on instead of native

### Why not only one giant polymorphic table

That approach is too loose.

- subtype constraints become weak
- schema validation becomes messy
- application logic becomes full of nullable fields and kind checks

### Resolution

Use:

- one shared node registry
- one shared edge registry
- specialized tables per memory kind

## Canonical Database Shape

The following structure is conceptual. The exact SQL can evolve, but these responsibilities should remain stable.

## Source Layer Tables

### `connector`

Represents a connector type.

Key fields:

- `id`
- `name`
- `version`
- `capabilities_json`
- `created_at`

### `source_account`

Represents a connected source instance.

Examples:

- one Obsidian vault
- one Gmail account
- one Notion workspace
- one Linear workspace

Key fields:

- `id`
- `connector_id`
- `external_account_id`
- `display_name`
- `status`
- `settings_json`
- `created_at`
- `updated_at`

### `source_cursor`

Tracks incremental sync position per source scope.

Key fields:

- `id`
- `source_account_id`
- `cursor_scope`
- `cursor_value`
- `cursor_version`
- `last_synced_at`
- `last_success_at`
- `last_error_at`

### `source_object`

Represents a stable external object identity.

Examples:

- one email message
- one email thread
- one markdown file path identity
- one Notion page
- one Linear issue

Key fields:

- `id`
- `source_account_id`
- `external_object_id`
- `external_parent_object_id`
- `object_kind`
- `object_status`
- `source_locator_json`
- `first_seen_at`
- `last_seen_at`

Unique index:

- `(source_account_id, external_object_id, object_kind)`

### `source_object_version`

Immutable observed version of a source object.

Key fields:

- `id`
- `source_object_id`
- `version_token`
- `checksum`
- `raw_payload_blob_id`
- `observed_at`
- `source_created_at`
- `source_modified_at`
- `ingest_reason`
- `is_deleted`

### `blob`

Content-addressed storage for binary or large text payloads.

Key fields:

- `id`
- `sha256`
- `mime_type`
- `size_bytes`
- `storage_path`
- `created_at`

### `ingest_event`

Append-only ledger of ingest activity.

Key fields:

- `id`
- `source_account_id`
- `source_object_id`
- `source_object_version_id`
- `event_type`
- `event_status`
- `trigger_type`
- `created_at`

## Canonical Artifact Layer Tables

The artifact layer is source-independent content that downstream stages can reason about.

### `artifact`

Represents a user-facing piece of content derived from a source object version.

Examples:

- normalized email message
- normalized note
- normalized thread shell
- normalized meeting recap

Key fields:

- `id`
- `memory_node_id`
- `source_object_id`
- `source_object_version_id`
- `artifact_kind`
- `title`
- `language`
- `artifact_status`
- `occurred_at`
- `captured_at`
- `source_modified_at`
- `metadata_json`

### `artifact_part`

Represents structured pieces within an artifact.

Examples:

- subject line
- body section
- markdown heading section
- task list block
- quote block
- transcript segment
- attachment text extraction

Key fields:

- `id`
- `artifact_id`
- `part_kind`
- `ordinal`
- `heading_path`
- `time_start_ms`
- `time_end_ms`
- `text_blob_id`
- `metadata_json`

### `source_span`

Represents a precise citation target in the original source or normalized artifact.

This is how Anton should attach evidence.

Key fields:

- `id`
- `artifact_part_id`
- `source_object_version_id`
- `span_locator_json`
- `char_start`
- `char_end`
- `text_hash`
- `created_at`

### `fragment`

Searchable and model-friendly content unit.

Key fields:

- `id`
- `artifact_part_id`
- `source_span_id`
- `fragment_kind`
- `ordinal`
- `token_count`
- `text_blob_id`
- `embedding_status`
- `fts_status`
- `created_at`

### Why `artifact_part` and `fragment` should both exist

`artifact_part` preserves source structure.

`fragment` supports retrieval and extraction.

If Anton stores only chunks:

- source structure is lost
- citations degrade
- deterministic parsing becomes harder

If Anton stores only large parts:

- retrieval quality drops
- reranking and embeddings become clumsy

Resolution:

- preserve both structure and chunks.

## Memory Graph Core Tables

### `memory_node`

Global registry for first-class memory objects.

Kinds should include at least:

- `artifact`
- `episode`
- `entity`
- `fact`
- `commitment`
- `procedure`
- `summary`
- `preference`
- `project_profile`
- `person_profile`

Key fields:

- `id`
- `kind`
- `status`
- `salience`
- `confidence`
- `valid_from`
- `valid_to`
- `created_at`
- `updated_at`
- `superseded_by_node_id`

### `memory_edge`

Typed relationship between nodes.

Examples:

- `mentions`
- `belongs_to_project`
- `participated_in`
- `caused`
- `derived_from`
- `summarizes`
- `assigned_to`
- `contradicts`
- `same_as_candidate`

Key fields:

- `id`
- `src_node_id`
- `dst_node_id`
- `edge_type`
- `confidence`
- `status`
- `valid_from`
- `valid_to`
- `created_at`
- `updated_at`

### `node_evidence`

Links memory nodes back to source spans.

Key fields:

- `id`
- `memory_node_id`
- `source_span_id`
- `evidence_role`
- `weight`
- `created_at`

### `edge_evidence`

Links edges back to source spans.

Key fields:

- `id`
- `memory_edge_id`
- `source_span_id`
- `evidence_role`
- `weight`
- `created_at`

## Specialized Memory Tables

These hold typed fields for different memory systems.

### `entity`

Represents identifiable actors or concepts.

Examples:

- people
- teams
- companies
- projects
- tools
- topics
- books
- places

Key fields:

- `memory_node_id`
- `entity_type`
- `canonical_name`
- `description`
- `disambiguation_key`
- `metadata_json`

### `entity_alias`

Alternative names for matching and resolution.

Key fields:

- `id`
- `entity_node_id`
- `alias`
- `alias_type`
- `confidence`

### `entity_observation`

Observed mention of an entity candidate in a fragment or span.

Key fields:

- `id`
- `entity_node_id`
- `source_span_id`
- `observation_type`
- `confidence`
- `created_at`

### `episode`

Represents a time-bound memory unit.

Examples:

- meeting
- day
- research session
- email thread over a time window
- project milestone

Key fields:

- `memory_node_id`
- `episode_type`
- `title`
- `start_at`
- `end_at`
- `timezone`
- `metadata_json`

### `episode_member`

Links artifacts and entities into an episode.

Key fields:

- `id`
- `episode_node_id`
- `member_node_id`
- `member_role`
- `confidence`

### `fact`

Represents a claim Anton currently believes.

Key fields:

- `memory_node_id`
- `fact_type`
- `subject_node_id`
- `predicate`
- `object_node_id`
- `object_value_json`
- `fact_scope`
- `belief_state`
- `last_reaffirmed_at`

### `commitment`

Represents a future obligation or open loop.

Key fields:

- `memory_node_id`
- `title`
- `owner_node_id`
- `about_node_id`
- `due_at`
- `trigger_json`
- `state`
- `priority`
- `stale_after_at`

### `procedure`

Represents reusable know-how.

Key fields:

- `memory_node_id`
- `title`
- `trigger_context_json`
- `steps_json`
- `branching_json`
- `success_criteria_json`

### `preference`

Represents explicit or inferred user preference.

Key fields:

- `memory_node_id`
- `preference_domain`
- `preference_key`
- `value_json`
- `source_type`
- `stability`

### `summary`

Represents a derived summary of a node or node set.

Key fields:

- `memory_node_id`
- `summary_type`
- `subject_node_id`
- `time_scope_json`
- `summary_blob_id`
- `summary_version`
- `freshness_state`

### `working_context_snapshot`

Represents a momentary or periodic derived view of what matters now.

Key fields:

- `id`
- `snapshot_kind`
- `generated_at`
- `time_scope_json`
- `context_blob_id`
- `input_hash`

### `working_context_item`

Links nodes into a working-context snapshot.

Key fields:

- `id`
- `snapshot_id`
- `memory_node_id`
- `reason_code`
- `score`

## Pipeline And Model Control Tables

The system should not only store content. It must also track how content was derived.

### `pipeline_run`

Represents a run of a parser, extractor, resolver, summarizer, or consolidator.

Key fields:

- `id`
- `run_type`
- `target_scope`
- `target_id`
- `version_id`
- `status`
- `started_at`
- `completed_at`
- `metrics_json`

### `model_version`

Represents a model or algorithm version used by a pipeline stage.

Key fields:

- `id`
- `model_kind`
- `model_name`
- `model_version`
- `prompt_version`
- `config_hash`
- `created_at`

### `reprocess_request`

Queues intentional recomputation.

Key fields:

- `id`
- `scope_type`
- `scope_id`
- `reason`
- `priority`
- `status`
- `requested_at`

### `feedback_event`

Captures explicit and implicit feedback.

Key fields:

- `id`
- `feedback_type`
- `subject_kind`
- `subject_id`
- `signal_json`
- `created_at`

## How Objects Should Be Linked

The best mental model is:

- source objects anchor provenance
- artifacts represent normalized content
- fragments represent searchable and extractable evidence
- nodes represent durable memory objects
- edges represent relationships
- evidence tables explain why the nodes and edges exist

### Example: email message

Email message raw payload
->
`source_object`
->
`source_object_version`
->
`artifact` of kind `email_message`
->
`artifact_part` rows for subject, body, quoted sections, signature, attachment text
->
`fragment` rows for retrieval and extraction
->
entities for people, project names, dates
->
episode for the ongoing thread or meeting follow-up
->
fact such as "deadline moved to Friday"
->
commitment such as "Alice to send revised copy"
->
evidence rows pointing back to exact email spans

### Example: Obsidian note

Markdown file raw contents
->
`source_object_version`
->
`artifact` of kind `note`
->
`artifact_part` rows for frontmatter, headings, blocks, task lists, links
->
`fragment` rows
->
entities for people, projects, concepts, notes
->
procedure if the note describes a recurring workflow
->
fact if the note states a durable truth
->
summary if the note becomes an evergreen reference

## The Ingestion Pipeline In Detail

## Stage 0: Source Capture

This stage accepts new or changed source objects from connectors.

Triggers:

- webhook or push notification
- file watcher event
- periodic sync poll
- manual refresh
- initial full import

Output:

- `source_object`
- `source_object_version`
- raw payload blob
- `ingest_event`

### What must happen here

- deduplicate by version token or checksum
- store immutable raw payload
- update source cursor
- enqueue downstream work

### Counterargument

- Normalize immediately and skip raw storage to save space.

Why that is wrong:

- reprocessing becomes impossible
- extraction bugs become permanent
- provenance debugging becomes painful

Resolution:

- raw storage is mandatory
- storage cost is acceptable compared to trust and replay value

## Stage 1: Canonical Normalization

This stage turns source-specific payloads into canonical artifacts.

Examples:

- Gmail message JSON becomes normalized email artifact
- markdown file becomes normalized note artifact
- Linear issue becomes normalized issue artifact
- calendar event becomes normalized event artifact

### Output

- `artifact`
- `artifact_part`
- `source_span`

### Design rule

This stage should be mostly deterministic.

It should use parsers, not heavy interpretation.

### Counterargument

- Let the LLM do normalization because source formats vary.

Why that is weaker:

- deterministic structure is available for many sources
- LLM normalization is slower and less replayable
- source parsers should preserve shape before interpretation

Resolution:

- use deterministic canonicalization first
- reserve LLMs for interpretation and ambiguous extraction

## Stage 2: Fragmentation

This stage creates search and model-friendly units.

### Fragment policy

Fragments should be:

- stable enough that reprocessing does not thrash IDs constantly
- small enough for embeddings and reranking
- aligned to structure where possible

Examples:

- one markdown block
- one email paragraph
- one transcript time slice
- one task list block

### Counterargument

- fixed token windows are simpler

Why that is not ideal:

- they break source structure
- they make citations messy
- they split semantic units awkwardly

Resolution:

- prefer structure-aware chunking first
- use token limits as a secondary constraint

## Stage 3: Deterministic Structure Extraction

This stage extracts things that should not require AI when the source already encodes them.

Examples:

- email headers and participants
- markdown links, tags, and tasks
- thread parents and replies
- calendar times
- issue states and assignees
- attachment metadata

### Why this stage matters

Deterministic extraction is:

- cheaper
- faster
- more stable
- easier to test

### Counterargument

- Since AI is already in the stack, one extractor can do everything.

Why that becomes a mistake:

- weakens correctness
- mixes obvious structure with interpretive semantics
- makes regression debugging harder

Resolution:

- deterministic first
- interpretive second

## Stage 4: Model-Assisted Extraction

This stage extracts higher-order candidates from fragments and artifact groups.

Examples:

- candidate facts
- candidate commitments
- decision statements
- user preferences
- procedural steps
- meeting recap summaries
- tone or theme labels where useful

### Output

- candidate nodes
- candidate edges
- candidate summaries
- candidate classifications

### Design rule

Model-assisted extraction should produce candidates, not unquestioned truth.

Everything generated here must include:

- evidence spans
- confidence
- extractor version
- optional contradiction flags

### Counterargument

- Require everything to be user-approved before storage.

Why that is too restrictive:

- the system becomes labor-intensive
- many obvious memories would never consolidate

Resolution:

- allow automatic storage for low-risk, well-grounded candidates
- use stronger thresholds or review queues for risky operations such as identity merges and soft social inferences

## Stage 5: Entity Resolution

This stage decides when two references point to the same entity.

Examples:

- "Alice Johnson", "Alice", and `alice@company.com`
- "Atlas", "Project Atlas", and "migration effort"

### Inputs

- aliases
- source identifiers
- co-occurrence patterns
- source scope
- prior links
- user corrections

### Counterargument

- Resolve aggressively to make the graph more connected.

Why that is dangerous:

- false merges poison the memory system
- fixing merged identities later is expensive and confusing

Resolution:

- Anton should prefer ambiguity over false certainty
- keep candidate equivalence edges before hard merges when confidence is not high enough

## Stage 6: Episode Formation

This stage groups artifacts into time-bound episodes.

Examples:

- a meeting and its notes, recap email, and follow-up tasks
- an email thread over three days
- a research session with many notes and tabs

### Inputs

- time proximity
- shared participants
- shared entities
- explicit thread or event ids
- user-authored references

### Counterargument

- Episodes are expensive to infer and can be reconstructed later.

Why they are worth materializing:

- multi-source retrieval improves
- summaries become coherent
- social and prospective memory become easier to compute

Resolution:

- materialize durable episodes when confidence is sufficient
- allow lightweight virtual episodes for weaker cases

## Stage 7: Memory Consolidation

This is the stage where Anton becomes more than an archive.

Consolidation means:

- repeated evidence becomes durable semantic knowledge
- obligations become explicit commitments
- repeated workflows become procedures
- repeated signals become preferences or profiles
- project and person pages become persistent state, not ephemeral views

### Consolidation rules

Anton should consolidate when at least one of the following is true:

- the user explicitly authored the memory in a stable form
- multiple independent evidence points agree
- the same pattern recurs over time
- the same fact is reaffirmed by a trusted source
- the user explicitly confirms the interpretation

### Counterargument

- Consolidation should happen immediately for responsiveness.

Why that is risky:

- weak evidence gets promoted too fast
- temporary statements become durable memory
- contradictions multiply

Resolution:

- support fast candidate creation
- delay promotion to stable memory when evidence is still thin

## Stage 8: Revision And Supersession

Memories should not be treated as eternal.

When new evidence arrives, Anton should:

- reaffirm an existing memory
- revise it
- mark it stale
- supersede it
- split one memory into two
- merge duplicates

### Example

Earlier memory:

- "Launch target is June 1."

New evidence:

- "Launch moved to June 15."

Correct behavior:

- keep the old fact as historically true
- create or promote the new fact as currently valid
- connect them through supersession

### Counterargument

- Updating in place is simpler.

Why that is not sufficient:

- users lose history
- temporal recall breaks
- trust drops when answers silently drift

Resolution:

- preserve memory lineage

## Stage 9: Projection And Indexing

After canonical memory is updated, Anton should refresh derived projections.

These include:

- FTS rows
- embeddings
- vector index entries
- graph projections
- temporal rollups
- working-context snapshots

### Important rule

Projections should be rebuildable.

The canonical relational memory store remains the truth.

### Counterargument

- Put everything directly in the search engine or vector DB.

Why that is weaker:

- rebuild and audit get harder
- cross-feature consistency drops
- source-of-truth semantics become blurry

Resolution:

- indexes are disposable
- canonical memory is not

## How To Categorize Knowledge

Anton should classify each piece of knowledge along several axes, not one.

## Axis 1: Artifact type

Examples:

- email_message
- email_thread
- note
- recap
- transcript
- issue
- event
- bookmark
- document

## Axis 2: Memory class contribution

Examples:

- episodic
- semantic
- social
- procedural
- prospective
- self-model

An artifact may contribute to several memory classes.

## Axis 3: Entity scope

Examples:

- people
- teams
- projects
- topics
- tools
- documents
- organizations

## Axis 4: Temporal scope

Examples:

- momentary
- day-bound
- meeting-bound
- project-phase
- long-term

## Axis 5: Stability

Examples:

- raw
- candidate
- active
- reaffirmed
- stale
- superseded
- archived

## Axis 6: Risk

Examples:

- low-risk structural extraction
- medium-risk factual inference
- high-risk identity merge
- high-risk social inference

### Why multi-axis classification is best

- retrieval becomes more precise
- consolidation policies become clearer
- refresh strategies can differ by object type and risk

## What Should Run One Time, Event Driven, Or Periodically

Anton needs all three. A good memory engine is not purely real time and not purely batch.

## One-time tasks

These should run only on setup, migration, or intentional reprocessing.

Examples:

- initial connector registration
- first full import of a source
- schema migration
- one-time backfill of embeddings for old artifacts
- reprocessing everything for a new canonical parser version
- rebuilding a damaged or replaced index

### Counterargument

- Everything should be incremental.

Why that is unrealistic:

- model upgrades happen
- parser bugs happen
- schema changes happen

Resolution:

- design for both incremental work and full replay

## Event-driven tasks

These should run immediately or near-immediately when data changes.

Examples:

- new email arrives
- note file changes
- transcript is added
- issue changes state
- calendar event updated

Recommended event-driven work:

- raw capture
- canonical normalization
- fragmentation
- deterministic extraction
- low-latency indexing
- high-confidence commitment detection
- working-context refresh for affected entities

### Counterargument

- Run everything immediately for freshness.

Why that is wasteful:

- heavy summarization and consolidation may thrash under frequent edits
- not every change deserves a full downstream cascade

Resolution:

- event-driven stages should prioritize freshness-critical work
- heavier consolidation can be deferred or coalesced

## Periodic tasks

These should run on schedules because they improve quality over time.

Examples:

- stale memory review
- low-confidence entity resolution retry
- summary refresh
- project sheet regeneration
- person profile refresh
- working-context snapshots
- contradiction detection
- reminder and open-loop sweeps
- embedding refresh for changed models
- ranking-statistics aggregation

### Recommended cadence examples

- every few minutes:
  - sync polls for sources without push
  - open-loop sweep for urgent commitments

- every hour:
  - lightweight profile refresh
  - working-context recomputation for active entities

- daily:
  - person and project summary refresh
  - stale fact detection
  - recap generation

- weekly:
  - heavy consolidation passes
  - low-confidence merge review
  - ranking and salience recalibration

### Counterargument

- Periodic jobs are a sign the data model is weak.

Why that is not true:

- some intelligence requires time-windowed aggregation
- consolidation often benefits from waiting for more evidence
- periodic passes reduce write amplification during active editing

Resolution:

- use periodic jobs as a quality layer, not as a substitute for good event handling

## How To Build A Continuous Learning System Without Losing Trust

Anton should be self-improving, but not self-deluding.

The right design is bounded learning.

## Learning Loop 1: explicit feedback

Examples:

- user corrects an entity link
- user dismisses an inferred commitment
- user pins a note to a project
- user edits a summary

What should happen:

- record `feedback_event`
- update confidence or ranking priors
- trigger targeted reprocessing of related objects

## Learning Loop 2: implicit behavior

Examples:

- user repeatedly opens the same project page before certain meetings
- user consistently ignores a class of reminders
- user prefers some result types when asking for recaps

What should happen:

- update personalization signals
- adjust ranking or salience
- never silently create high-risk semantic claims from this alone

## Learning Loop 3: cross-source corroboration

Examples:

- the same owner appears in notes, email, and issue tracker
- multiple sources confirm a project status change

What should happen:

- increase confidence
- promote candidate memories to stable ones when thresholds are met

## Learning Loop 4: model and parser upgrades

Examples:

- better entity resolver
- better commitment extractor
- better summarization prompt

What should happen:

- preserve old runs
- reprocess selectively
- compare quality metrics before promotion

### Counterargument

- Let the system update itself autonomously after every interaction.

Why that is dangerous:

- reinforces noise
- makes behavior hard to explain
- can create drift from sparse signals

Resolution:

- learning should update scores, thresholds, and candidate status under policy
- it should not freely rewrite durable memory without evidence or control

## The Promotion Policy

One of the most important architectural choices is promotion thresholding.

Not everything extracted should become durable memory immediately.

Anton should distinguish:

1. raw observation
2. candidate memory
3. stable memory
4. stale or superseded memory

### Promotion examples

Raw observation:

- "Alice mentioned Friday in one email."

Candidate memory:

- possible deadline change inferred from one email

Stable memory:

- deadline change confirmed in the meeting recap and follow-up thread

### Counterargument

- Users want instant answers; slow promotion will feel sluggish.

Why that concern matters:

- some information is useful immediately

Resolution:

- use candidate memory for immediate retrieval with lower confidence
- reserve stable memory status for higher evidence thresholds

## Confidence, Risk, And Policy

Anton should not treat all derivations equally.

Define policy classes:

### Low risk

Examples:

- extracting email participants
- parsing markdown tasks
- linking a note to its own wikilink target

Policy:

- auto-accept

### Medium risk

Examples:

- deriving a project status fact
- identifying a likely commitment
- grouping artifacts into a meeting episode

Policy:

- auto-store as candidate or stable memory depending on confidence and corroboration

### High risk

Examples:

- merging two people into one identity
- inferring personal traits
- inferring emotionally loaded social claims

Policy:

- require stronger thresholds and optionally review workflows

## Why This Architecture Scales To Future Sources

The architecture scales because it assumes:

- connectors only need to satisfy the source contract
- artifacts normalize source-specific content into a common shape
- evidence spans remain source-grounded
- memory construction logic stays in the core
- new sources mainly add parsers and source-specific extractors, not a new memory theory

### Example future sources

Notion:

- page content becomes artifacts and fragments
- database properties become deterministic structured fields
- comments and mentions feed social and episodic memory

Linear:

- issues and comments become artifacts
- assignees and states become deterministic extraction
- project status and ownership feed semantic and prospective memory

Slack:

- threads become episodes
- messages become artifacts
- mentions and replies feed social memory
- action items feed commitments

Calendar:

- event structure is deterministic
- episodes become easier to materialize
- working-context quality improves substantially

## The Best-Practice Rules For This Pipeline

1. Raw versions must be immutable.
2. Connectors must not own memory semantics.
3. Normalization should be deterministic before it is interpretive.
4. Every derived memory needs evidence.
5. Stable memory should be promoted, not assumed.
6. Identity merges should be conservative.
7. History should be preserved through revision and supersession.
8. Indexes should be disposable and rebuildable.
9. Event-driven freshness and periodic quality passes should both exist.
10. Learning should be bounded by evidence, risk policy, and feedback.

## Final Position

The best ingestion architecture for Anton is not:

- raw data -> chunks -> embeddings -> chat

It is:

- raw source truth
- canonical artifact normalization
- structured evidence extraction
- memory-node and edge creation
- consolidation into durable memory systems
- continuous revision, salience management, and feedback-driven improvement

That is the architecture that can support:

- Obsidian now
- Gmail now
- any reasonable future connector later
- trustworthy memory over time
- a genuine second-brain experience instead of a brittle AI retrieval layer
