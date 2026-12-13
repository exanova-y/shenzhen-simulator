## Huaqiangbei simulator

## Renderer branches and worktrees

Keep each renderer in its own local Git worktree. Run `git worktree list` and
`git branch --show-current` before editing. Open the matching directory for the requested version.

| Renderer | Branch | Local directory | Renderer code |
| --- | --- | --- | --- |
| Default (paved Ink) | `version/default` | `walking-street` | `src/rendering/default/` |
| Photoreal (WebGPU) | `version/photoreal` | `walking-street-photoreal` | `src/rendering/photoreal/` |
| Ink-v2 (flooded) | `version/ink-v2` | `walking-street-ink-v2` | `src/rendering/ink-v2/` |

- Run `pnpm dev` from the selected worktree. Vite reads the branch at startup.
  Explicit Vite modes, `?optics=` and the tab's saved choice can override the renderer without changing branches.
- Keep renderer-specific edits in the matching worktree. Default and Ink-v2 share
  `src/rendering/ink/`. Review shared changes separately and test each affected version.
- Preserve other worktrees' pending edits. Avoid switching a dirty checkout or merging
  a whole renderer branch to transfer a shared fix. Use a focused patch or an authorized cherry-pick.

## systems thinking
Systems thinking
First, reduce complexity by minimizing these three variables:

1. Reduce change amplification: Seemingly simple changes require code modifications in many different places
2. Reduce cognitive load: 
- There needs to be a simple file structure so any developer or agent can understand entire repo within 30 seconds
- Limit unknown unknowns: It's not obvious which pieces of code must be modified to complete a task
3. Deep modules: Complex implementations should be hidden behind simple interfaces with sensible defaults that work for the most common use cases. 
- Reduce the number of places where exceptions must be handled

### Where do humans write to?
- Human will write to AGENT.md, DESIGN.md mostly for notes, and README.md
- Humans use the port 5173. 
- Agents: README.md, CHANGELOG.md, CONTEXT.md. Agents are free to spin up subagents
- Any agent handling long tasks should spin up 3 - 5 subagents and have them leave comments on their work when they pass it along each other

## Heuristics
- Include a tree of the files in readme per the directory for easy parsing
- Names should be specific and precise, explaining the file without opening it. Prefer mutually exclusive, collectively exhaustive domain boundaries. Be precise. Names should be borrowed from physics, cs, engineering or cognitive science.  A good name sounds kind of like an engineering paper and kind of like Magic the Gathering cards. e.g. `jensenJacket.tsx` is a file constructing a jacket worn by Jensen Huang. Comments should be used to explain things that can’t be expressed in code, like the rationale for why a certain decision was made.
- No authored source file may exceed 200 lines. Aim below 150 when the responsibilities divide naturally. The source-file check includes Astro, CSS, JavaScript, TypeScript, scripts, and tests.
- All colour for scene should go into a few central .json or .ts files that reference the colour palette
- Green hats are not allowed.
- Current state in README.md. Include screenshots. be creative!
- As your context gets filled up, record changes made to CHANGELOG.md. add takeaways, theoretical considerations or future questions to CONTEXT.md. Record in this format: initial state, goal state, obstacle, scale.
- When picking new tools, compare possible tools by features, complexity, community size and date published

## deploy

Deploy to adiabatic.garden/walk

## Typescript and Python

Use pnpm add for TypeScript dependencies and uv add for Python dependencies.
Use oxlint and Prettier for TypeScript and Ruff for future Python research.
Run Python through uv run, never bare python or python3.
Observability: Track model-fitting runs in Weights & Biases; use Cloudflare observability for runtime operations.
Place run instructions in README.md after each significant update
Do not remove user comments in any scripts
Put representative visual output in examples; keep scratch output untracked.
Never commit plaintext secrets. Use committed .env.op references after the
Pause after a stage and update the README with minimal edits.
Do not automatically commit or deploy after a stage.

## Typescript and python verification

uv sync + Python tests pass with slim deps.
pnpm -C torrent lint / typecheck / test green
under 500 ms network latency
Orchestrator falls back to Terminal.app windows (tmux isn't installed here) — verify that path.
