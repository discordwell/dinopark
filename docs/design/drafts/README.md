# Mechanics drafts

Five designers wrote these blind from [`../briefs/mechanics-draft.md`](../briefs/mechanics-draft.md) on 2026-12-16. Each folder holds a `design.md`, a throwaway simulation under `sim/` that runs with plain Node, the table it produced in `sim/results.md`, and the designer's working notes.

They are the record. The design the game is built from is [`../01-mechanics.md`](../01-mechanics.md), which says what it took from each draft and what it dropped.

| Folder | Started from | Model |
|---|---|---|
| `seat-a` | The builder: a park builder worth playing for its own sake. | Claude (Opus) |
| `seat-b` | The breach: a first-person half made of the player's own choices. | Claude (Opus) |
| `seat-c` | Twist resistance: no build dominates for a player who knows what is coming. | Claude (Opus) |
| `seat-d` | The smallest game that keeps every line of the owner's notes. | Claude (Opus) |
| `seat-e` | The plain brief, with no angle. | GPT Astra (Codex) |

The folder names hid the angle and the model from the judges. Their reports are under `judges/`.

Simulation output files over 100 kB were removed from the tree after the first commit. Running a draft's simulation writes them again.
