# Anton Stack Architecture

## Thesis

Anton should not be "an AI chat app over notes".

It should be a local-first memory operating system for a person:

1. It ingests evidence from many tools.
2. It converts that evidence into durable personal knowledge.
3. It retrieves that knowledge using lexical, semantic, graph, and temporal signals.
4. It keeps a continuously refreshed model of the user's life: people, projects, decisions, commitments, interests, and open loops.

The winning product is a synthesis of:

- Obsidian's local-first trust and file ownership.
- Tana-style structured knowledge and relationships.
- Reflect-style calendar and daily-context utility.
- Mem / meeting-assistant style capture from email and meetings.
- Notion / Linear style connector breadth.

The difference is that Anton is not a SaaS workspace. It is a personal local memory layer that can sit above many tools.

## Detailed Architecture Files

This top-level file captures the system overview.

Detailed breakdowns live in `docs/architecture/`:

- `01-memory-model.md` - detailed design for what a real second brain must model
- `02-ingestion-and-memory-pipeline.md` - detailed design for turning raw source data into durable memory

## Product Principles

1. Local-first by default.
2. Every answer must be traceable to source evidence.
3. The source of truth is not embeddings. Embeddings are just one index.
4. Time matters as much as meaning.
5. Knowledge should be represented as both raw artifacts and structured memory objects.
6. Plugins should extend ingestion without changing the core memory model.
7. Remote AI is optional. Local AI should work end to end for privacy-sensitive users.
8. The architecture should start as a modular monolith, not distributed microservices.

## What A Real "Second Brain" Must Model

Detailed breakdown: `docs/architecture/01-memory-model.md`

Most tools only model documents. A useful second brain has to model memory.

Anton should represent at least five memory classes:

1. Episodic memory
   - Meetings, journal entries, email threads, bookmarks saved on a specific day, docs read, tabs opened.
   - Must preserve chronology, participants, and source context.

2. Semantic memory
   - Stable facts, concepts, summaries, preferences, project understanding, evergreen notes.
   - Derived from repeated evidence across artifacts.

3. Social memory
   - People, teams, relationships, communication patterns, promised follow-ups, recurring collaborators.

4. Working memory
   - Current focus, today's meetings, active projects, unresolved questions, recently touched docs.

5. Procedural memory
   - Reusable workflows, templates, decision patterns, saved prompts, routines.

If Anton only stores chunks and embeddings, it will fail. That is retrieval, not memory.

## High-Level Architecture

Detailed breakdown: `docs/architecture/02-ingestion-and-memory-pipeline.md`

```text
                     +----------------------+
                     |  UI / Desktop App    |
                     |  timeline, ask, map  |
                     +----------+-----------+
                                |
                                v
                     +----------------------+
                     |  Anton Core Engine   |
                     |  local daemon/lib    |
                     +----------+-----------+
                                |
          +---------------------+----------------------+
          |                     |                      |
          v                     v                      v
 +----------------+   +--------------------+  +--------------------+
 | Connector Host |   | Memory Pipeline    |  | Retrieval / Brain  |
 | plugins        |   | parse/extract/link |  | search/rerank/ctx  |
 +--------+-------+   +---------+----------+  +---------+----------+
          |                     |                       |
          v                     v                       v
 +----------------+   +--------------------+  +--------------------+
 | Raw Artifact   |   | Canonical Memory   |  | Derived Indexes    |
 | Store          |   | Store              |  | FTS/vector/graph   |
 +----------------+   +--------------------+  +--------------------+
```

## Core Architectural Choice

Use a local modular monolith:

- Tauri desktop shell plus React or similar UI.
- Rust core engine for storage, indexing orchestration, sync scheduling, and retrieval.
- Plugins as out-of-process workers over a stable RPC protocol.
- AI providers as pluggable adapters that can target local or remote models.

### Why this is the right default

- Rust is a strong fit for a local-first product that must manage files, concurrency, indexes, and background sync without becoming resource-heavy.
- Tauri keeps distribution lighter than Electron and fits a Rust core naturally.
- An out-of-process plugin model keeps the core stable and lets first-party or third-party connectors be written in TypeScript, Python, or Rust.
- A modular monolith keeps product velocity high early while preserving clean internal boundaries.

### Counterargument

Use pure TypeScript or Electron first for faster prototyping.

### Why I would still not make that the target architecture

- The long-term hard parts are sync, indexing, local performance, offline correctness, and safe plugin execution, not rendering forms.
- Replatforming the core later is expensive because the storage and background execution model leak everywhere.
- If the team wants maximum speed for an early prototype, the UI can move faster, but the protocol boundaries should still assume a local core engine from day one.

## Storage Architecture

The storage model should separate the system of record from derived indexes.

### 1. Raw Artifact Store

Purpose:

- Keep immutable raw payloads so parsing and extraction can be replayed as the pipeline improves.

Examples:

- Obsidian markdown files and attachments.
- Gmail message payloads, thread metadata, labels, headers.
- Meeting recap emails and transcript files.
- Connector snapshots, webhook events, exports.

Recommended shape:

```text
data/
  raw/{connector}/{account_id}/{object_id}/{version}/payload.json
  blobs/{sha256}
```

### 2. Canonical Memory Store

Purpose:

- Source of truth for normalized knowledge.

Recommendation:

- SQLite with WAL mode as the default system of record.

Why:

- Single-file portability.
- Excellent local reliability.
- Transactions and relational modeling for memory objects.
- Good enough for most personal knowledge workloads.
- Easy backup, export, and repair story.

Counterargument:

- Use Postgres plus pgvector.

Why not initially:

- Too heavy for a consumer local-first app.
- Adds install and ops friction.
- Pushes the product toward "self-hosted SaaS" instead of "personal local app".

### 3. Full-Text Search Index

Recommendation:

- Start with SQLite FTS5.
- Keep the abstraction open to add Tantivy later if search scale or quality demands it.

Why:

- Strong exact-match, prefix, phrase, and lightweight BM25-style ranking locally.
- Avoids introducing another engine before the product proves its retrieval model.

Counterargument:

- Use Tantivy from day one.

Why not initially:

- Better specialization, but it is one more derived index to synchronize and debug.
- The initial bottleneck will be ranking and memory modeling, not raw lexical throughput.

### 4. Vector Index

Recommendation:

- Start with vectors stored as a derived local index behind a clean interface.
- Prefer a simple local setup first, even if that means SQLite-backed or embedded vector search.
- If scale or ANN performance becomes limiting, swap in LanceDB or Qdrant as a derived index.

Why:

- Embeddings are not the system of record.
- Index rebuildability matters more than theoretical ANN performance early.

Counterargument:

- Use a specialized vector database immediately.

Why not initially:

- More moving parts.
- More synchronization bugs.
- Harder backup and portability story for a local app.

### 5. Graph Store

Recommendation:

- Do not start with a separate graph database.
- Model graph nodes and edges in relational tables first.
- Build graph traversals and projections in the core retrieval engine.
- Add an embedded graph engine later only if multi-hop reasoning or graph analytics become a real bottleneck.

Why:

- The hard problem is not graph traversal. It is high-quality edge extraction and entity resolution.
- Most "knowledge graph" systems collapse because the graph quality is weak, not because the graph store is slow.

Counterargument:

- Use Neo4j or Kuzu immediately because this is a second-brain product.

Why not initially:

- Premature specialization.
- One more persistence layer to keep consistent.
- You will likely spend more time fixing edge semantics than benefiting from a graph query language.

## Canonical Knowledge Model

This matters more than the exact vector database choice.

Anton should normalize all sources into a stable personal memory schema.

### Primary objects

1. `SourceAccount`
   - A connected vault, Gmail account, Notion workspace, Linear workspace, and later others.

2. `Artifact`
   - A raw user-facing item from a source.
   - Examples: markdown note, email message, email thread, bookmark, meeting recap, page, issue.

3. `Episode`
   - A time-bound event or container.
   - Examples: a meeting, a day, an email thread over time, a project sprint, a journal day.

4. `Fragment`
   - A searchable piece of content.
   - Examples: paragraph chunk, transcript segment, quoted email section, task list block.

5. `Entity`
   - Person, company, project, note topic, place, tool, concept, book, meeting series.

6. `Fact`
   - A claim grounded in evidence.
   - Examples: "Alice owns Project Atlas", "meeting moved to Friday", "user prefers short weekly recaps".

7. `MemoryEdge`
   - Relationship between entities, artifacts, episodes, or facts.
   - Examples: mentions, replies_to, worked_with, belongs_to_project, contradicts, derived_from.

8. `Commitment`
   - Action items, promises, pending responses, follow-ups, deadlines.

9. `Summary`
   - Derived summaries at multiple levels.
   - Artifact summary, thread summary, person summary, project summary, weekly summary.

### Time fields

Every memory object should preserve multiple timestamps:

- `occurred_at`: when the thing actually happened.
- `captured_at`: when Anton ingested it.
- `source_modified_at`: when the source updated it.
- `indexed_at`: when current derived indexes were built.
- `valid_from` / `valid_to`: when a fact is believed true.

This is critical. A second brain that does not separate "when it happened" from "when it was imported" will produce bad recall and bad summaries.

### Evidence model

Every derived object should keep citation-level links back to the exact source span that supported it.

Examples:

- Email message ID and quoted lines.
- Note file path and markdown block range.
- Meeting recap paragraph IDs.

No summary or fact should exist without evidence pointers.

## Connector Architecture

Connectors are how Anton expands from Obsidian and Gmail to everything else.

### Core rule

Connectors should adapt source APIs into a stable event protocol. They should not write directly into the canonical database.

### Plugin shape

Each connector plugin should expose:

- `manifest.json`
- declared scopes and permissions
- supported sync modes: full sync, incremental sync, webhook, filesystem watch
- schema version
- object kinds emitted

Runtime contract:

- `connect()`
- `discover()`
- `full_sync()`
- `incremental_sync(cursor)`
- `fetch_object(id)`
- `normalize(raw)`
- `health_check()`

### Why plugins should be out-of-process

- Fault isolation.
- Language-agnostic ecosystem.
- Easier sandboxing and permission prompts.
- Cleaner long-term third-party SDK story.

### Counterargument

- In-process plugins are faster and simpler.

### Why I would avoid that

- They compromise stability.
- They blur trust boundaries.
- They make versioning and dependency conflicts painful.

## Sync Architecture

Anton should distinguish between syncing source data and syncing derived knowledge.

### Stage A: Source sync

Goal:

- Mirror external changes into the raw artifact store and sync ledger.

Mechanics:

- per-connector cursor state
- idempotency keys
- content hashes
- append-only event log
- retry queue

### Stage B: Parse and normalize

Goal:

- Convert source-specific payloads into canonical artifacts, fragments, entities, and episodes.

### Stage C: Knowledge derivation

Goal:

- Build embeddings, summaries, facts, edges, commitments, and higher-level memory views.

### Stage D: Index refresh

Goal:

- Refresh lexical, vector, graph, and temporal projections.

### Important design rule

All derived stages must be versioned.

At minimum:

- `chunking_version`
- `embedding_model_version`
- `extraction_version`
- `reranker_version`
- `summary_version`

Why:

- Reindexing is inevitable.
- You need to compare model quality over time.
- Knowledge sync is not the same thing as data sync.

## Ingestion Strategy For Initial Sources

### Obsidian

Treat Obsidian as a first-class local filesystem source:

- watch vault directories
- parse markdown, frontmatter, wikilinks, tags, tasks, headings, callouts
- preserve note paths and block-level anchors
- model backlinks and note graph as evidence, not truth

Important decision:

- Do not force Obsidian content into your own note format.
- Anton should ingest and enrich, not own the author's writing workflow.

### Gmail

Treat Gmail as a communication and meeting-memory source:

- sync threads, messages, labels, participants, timestamps
- detect meetings and recap emails
- detect action items and commitments
- group by thread and participants
- preserve quoted text boundaries

Important decision:

- Model both message-level memory and thread-level summaries.
- Many user questions are about ongoing conversations, not isolated emails.

### Future sources

Use the same connector contract for:

- Notion
- Linear
- Slack
- Google Calendar
- Drive
- Readwise
- Browser history and bookmarks
- local files and PDFs

The product should scale by adding connectors, not by redesigning the memory schema every time.

## AI / Model Architecture

Anton should treat models as interchangeable workers, not hardcoded dependencies.

### Provider interfaces

1. Embeddings
2. Reranking
3. Extraction
4. Summarization
5. Generation

### Provider backends

- local Ollama
- local llama.cpp
- local MLX
- local LM Studio
- remote OpenAI or other hosted APIs

### Why this matters

- Some users want full privacy.
- Some users want best-quality remote models.
- Some workflows need fast cheap local embeddings but remote reasoning.

### Counterargument

- Just support one remote provider first.

Why that is insufficient for Anton:

- The product's core promise includes local control.
- If remote AI becomes mandatory, Anton becomes another cloud workspace with better branding.

### Recommended model split

- Embeddings: local by default.
- Extraction and summarization: local if good enough, remote optional.
- Reranking: local small cross-encoder where feasible.
- Final answer generation: configurable local or remote.

## Retrieval Architecture

This is where the product wins or loses.

Do not treat retrieval as "vector search plus rerank".

Anton should retrieve through a planner that combines multiple memory signals.

### Query pipeline

1. Query understanding
   - detect time constraints, person names, projects, exact-match intent, recap intent, task intent

2. Query planning
   - choose which indexes matter
   - examples:
     - "what did Alice promise last week?" -> people + commitments + temporal + email threads
     - "find the note where I compared Rust and Go" -> lexical + vector + note graph
     - "catch me up on Atlas" -> project summary + recent episodes + unresolved commitments

3. Candidate generation
   - BM25 / FTS over titles, bodies, tags, entities
   - vector search over fragments, episodes, and entity summaries
   - graph expansion from matched entities or projects
   - temporal retrieval over recent or period-matched items
   - source priors from user habits and active context

4. Fusion
   - reciprocal rank fusion first
   - later optionally learn-to-rank from user interactions

5. Reranking
   - local or remote cross-encoder
   - optimize for evidence quality and answerability, not generic similarity

6. Context packing
   - group evidence by source episode or thread
   - preserve chronology
   - deduplicate near-identical chunks
   - keep citations attached

7. Answer generation
   - grounded answer only
   - confidence estimate
   - explicit source citations

### Recommended scoring signals

Final ranking should combine at least:

- lexical score
- semantic similarity
- entity overlap
- temporal relevance
- graph proximity
- personal salience
- freshness
- source reliability

The best second brain will win on ranking quality, not on model size.

## Temporal Memory Layer

Most knowledge tools underinvest in time. Anton should overinvest in it.

### Temporal primitives

- timeline view
- daily memory snapshots
- recurring meeting series
- "what changed since X"
- "what was true at the time"
- resurfacing forgotten but relevant items

### Why this matters

- Human memory is context- and time-dependent.
- A meeting note from yesterday is not the same as a design note from 18 months ago.
- A system that only optimizes semantic similarity misses the user's real intent.

## Graph Memory Layer

Anton should maintain a memory graph, but not worship the graph.

### Use the graph for

- connecting people to projects, meetings, docs, and commitments
- expanding retrieval around central entities
- showing "how do I know this"
- conflict detection between facts
- cluster summaries and topic maps

### Do not use the graph for

- replacing search
- inventing unsupported relationships
- heavy autonomous reasoning without evidence

### Important rule

Edges need confidence and provenance.

Every edge should track:

- source evidence
- extraction method
- confidence
- created_at
- superseded_by if replaced

## Brain State Layer

To feel like a second brain, Anton needs continuously refreshed derived views, not just search results.

Recommended "brain state" objects:

1. Today context
   - current meetings, recent conversations, active tasks, important docs touched recently

2. Project sheets
   - goals, recent work, open decisions, blockers, involved people, next likely actions

3. People sheets
   - who they are, recent interactions, unresolved asks, shared projects, communication rhythm

4. Open loops
   - unanswered email, promised follow-up, stale tasks, unresolved questions

5. Memory health
   - duplicate entities, stale summaries, broken links, low-confidence facts

This is the layer that makes Anton feel alive instead of like a searchable archive.

## UX Surfaces That Matter

1. Ask Anton
   - grounded answers with citations

2. Timeline
   - all knowledge in chronological context

3. People
   - relationship memory and follow-up context

4. Projects
   - rolling summaries and activity streams

5. Daily brief
   - what matters today based on memory and calendar context

6. Source explorer
   - inspect raw source sync state and evidence lineage

7. Recall inspector
   - why this result ranked highly and what signals contributed

The recall inspector is especially important. Trust is a feature.

## Recommended MVP Scope

Do not try to build "the universal second brain" in v1.

### Phase 0: Foundations

- local desktop shell
- core database and raw artifact store
- connector host and plugin protocol
- job queue and sync ledger
- canonical memory schema

### Phase 1: Obsidian + Gmail

- Obsidian vault ingestion
- Gmail thread and message ingestion
- chunking and indexing
- hybrid search: FTS + vector
- retrieval fusion
- answer citations

### Phase 2: Temporal and commitments

- meeting recap detection
- commitments and action-item extraction
- timeline view
- daily brief
- "what changed" and recap flows

### Phase 3: Graph and brain state

- people and project sheets
- entity resolution
- relationship graph
- open loop detection
- stale fact handling

### Phase 4: Plugin ecosystem

- Notion
- Linear
- Calendar
- Slack
- Drive

### Phase 5: Quality moat

- personalized ranking
- memory resurfacing
- contradiction detection
- user feedback loops for recall quality

## Recommended Initial Repo Shape

```text
anton-stack/
  apps/
    desktop/
  crates/
    anton-core/
    anton-storage/
    anton-index/
    anton-retrieval/
    anton-sync/
    anton-models/
    anton-plugin-host/
  plugins/
    obsidian/
    gmail/
  docs/
    architecture.md
```

## Debate On Key Decisions

### Decision: Modular monolith instead of microservices

Why:

- local-first product
- easier developer velocity
- simpler debugging
- fewer operational boundaries

Counterargument:

- microservices scale better

Resolution:

- irrelevant at current stage; the bottleneck is product correctness, not service isolation

### Decision: System of record in SQLite

Why:

- portable
- reliable
- local-first friendly

Counterargument:

- specialized databases are more powerful

Resolution:

- keep specialized stores as rebuildable derived indexes, not truth

### Decision: Out-of-process plugins

Why:

- safety and language flexibility

Counterargument:

- more IPC complexity

Resolution:

- worth it because connector breadth is central to the product strategy

### Decision: Graph as projection first, graph DB later

Why:

- edge quality matters more than graph engine choice

Counterargument:

- graph-native tooling gives better reasoning

Resolution:

- delay graph DB until graph workload, not graph hype, justifies it

### Decision: Evidence-first answer generation

Why:

- trust and product defensibility

Counterargument:

- fully agentic synthesis feels smarter

Resolution:

- grounded synthesis first, autonomous behavior later and only with guardrails

## What Will Make Anton Better Than The Market

1. Better trust
   - local-first, transparent retrieval, citations, recall inspector

2. Better memory model
   - artifacts plus entities plus episodes plus commitments plus time

3. Better retrieval
   - hybrid search with temporal and graph signals, not just embeddings

4. Better interoperability
   - connectors as first-class product surface

5. Better ongoing context
   - project sheets, people sheets, daily brief, open loops

Many products are strong in one or two of these. Anton can win by combining all five coherently.

## Metrics To Track From The Start

1. Sync freshness
   - median and p95 time from source change to indexed memory

2. Retrieval quality
   - recall@k, nDCG, reranker gain, grounded answer precision

3. Citation quality
   - percentage of answers with valid evidence spans

4. Memory quality
   - duplicate entity rate, stale fact rate, unresolved extraction conflicts

5. User trust
   - accept rate for answers, correction rate, inspector usage, saved-result reopen rate

## Major Risks

1. Poor entity resolution
   - "Atlas" the project vs "Atlas" the document vs "Atlas" the customer

2. Overeager extraction
   - invented commitments or relationships will destroy trust quickly

3. Sync complexity
   - Gmail incremental state, deletions, edits, label changes, partial failures

4. Retrieval opacity
   - if ranking feels random, the product will feel dumb even with good models

5. Plugin inconsistency
   - every connector will want to leak its source-specific semantics into the core

The answer to all five is the same: strong canonical modeling, evidence-first derivation, and explicit versioned pipelines.

## Recommended First Build

If I were starting implementation tomorrow, I would build exactly this:

1. Tauri desktop shell.
2. Rust core daemon embedded in the app.
3. SQLite as system of record.
4. SQLite FTS for lexical search first.
5. Simple vector interface with local embeddings.
6. Out-of-process plugin host.
7. Obsidian filesystem connector.
8. Gmail connector with incremental sync ledger.
9. Retrieval planner using FTS + vector + temporal fusion.
10. Grounded Q&A with citations and timeline view.

Everything else should be layered on top of that.

## Source Notes

Relevant current sources used while shaping this architecture:

- Obsidian official help and product pages: https://obsidian.md
- Gmail API documentation for mailbox sync patterns: https://developers.google.com/gmail/api
- Notion API documentation: https://developers.notion.com
- Linear API documentation: https://developers.linear.app
- Reflect official site: https://reflect.app
- Mem official site: https://mem.ai
- Tana official site: https://tana.inc
