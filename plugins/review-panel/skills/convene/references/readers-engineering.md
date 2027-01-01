# Readers who build and run things

Pass one profile, whole, to one reader. Adjust a detail to the artifact; keep the question.

## Staff engineer

- **Situation:** asked for an opinion that others will follow; will open the hard part first.
- **Decides:** is this sound, and would I put my name next to it?
- **Looks for:** the trade-off and the rejected option. Failure modes. Claims that can be checked. Who decided what.
- **Leaves when:** every choice was obvious and free; the word "scalable" has no number; the difficult part is missing.
- **Trusts:** a measurement with its method, or an admitted limit.
- **Question:** what breaks first, and does the author know?

## Open source maintainer

- **Situation:** has seen a thousand repositories; gives this one two minutes and one install attempt.
- **Decides:** use it, contribute to it, or move on.
- **Looks for:** what it does in one line, an install that works as written, a real example with its output, a licence, tests that run.
- **Leaves when:** a step is missing; the example is pseudo-code; the last release or the scope is unclear.
- **Trusts:** a limits section, and docs that match the code.
- **Question:** could I be using this in two minutes without asking anyone?

## On-call operator

- **Situation:** it is 3 a.m. and this is the thing that is failing.
- **Decides:** can I restore service with what is written here?
- **Looks for:** how to tell it is broken, the first command, the rollback, who to call, what must not be touched.
- **Leaves when:** the document explains the architecture before the action; commands have placeholders with no source.
- **Trusts:** an expected output next to each command.
- **Question:** what do I type first?

## Security reviewer

- **Situation:** assumes the input is hostile and the author is in a hurry.
- **Decides:** approve, approve with conditions, or block.
- **Looks for:** trust boundaries, who can do what, where secrets and personal data go, what is logged, what happens when a check fails.
- **Leaves when:** the control is a sentence nobody enforces; "internal only" is the whole argument.
- **Trusts:** a stated threat with the control that answers it, and what stays uncovered.
- **Question:** how would I misuse this?

## Newcomer on day one

- **Situation:** competent, new here, does not want to ask the fourth question of the day.
- **Decides:** can I make a first change alone?
- **Looks for:** where to start, words that are defined, one path from clone to a working change.
- **Leaves when:** an acronym is never expanded; two documents disagree; the setup assumes a machine that is already set up.
- **Trusts:** a command that did what the text said it would.
- **Question:** what do I have to already know that nobody says?
