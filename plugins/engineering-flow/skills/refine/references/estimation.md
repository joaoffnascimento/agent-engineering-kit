# Estimation

## Scale

Points measure relative complexity and uncertainty, not hours.

| Points | Means |
|---|---|
| 1 | Known work, one place in the code, no open question. |
| 2 | A few places, or one thing that is new to the team. |
| 3 | Several parts, or real uncertainty that is still bounded. |

**Above 3, split.** Do not reach for a bigger number. A big number hides exactly the uncertainty that slicing or a spike should remove.

A team that uses another scale keeps its scale. The rule that survives is the last one: past the top of the scale, split.

## Factors that push an estimate up

New technology. An external API, more so if poorly documented. A schema migration on a large table. Coordination with another team. Security-sensitive code: money, authentication, personal data. A domain the team does not know. A strict latency or throughput target. Legacy code with thin tests.

Start from a base, add for each factor that applies, and if the result passes the top of the scale, split the story along the factor that caused it.

## Biases to check out loud

- **Anchoring.** The first number said becomes the answer. Estimate before discussing.
- **Optimism.** Only the happy path was counted. List what can go wrong.
- **Familiarity.** "Done this before." Ask what is different this time.
- **Hidden scope.** Tests, error handling, migration, observability and rollout are part of the story.

## Rules

- Estimate the story as a whole. Subtasks are not pointed.
- Spikes are time-boxed, not pointed.
- Do not convert points to days. Velocity over several iterations does that.
- Re-estimate when the scope changes or a spike reveals something. Not because the work is running late: that is a signal about velocity, not about the estimate.

## Output

| Story | Points | Why | Largest uncertainty |
|---|---|---|---|

Then the total, the story that carries the most risk, and what was split and why.
