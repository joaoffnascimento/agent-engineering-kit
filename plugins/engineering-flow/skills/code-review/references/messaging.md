# Messaging and webhooks

## Producers

- The message carries an id, a timestamp, its source and a correlation id.
- A partition or ordering key is set when order per entity matters.
- State change and publish: both happen, or neither. Publishing after the commit with no outbox loses events on a crash. Publishing before it announces things that never happened.
- The payload is a typed contract. Changing or removing a field breaks consumers you cannot see.

## Consumers

- Idempotent: the same message twice leaves the same state. Delivery is at least once, so duplicates are normal, not exceptional.
- A message that keeps failing goes to a dead-letter destination after bounded retries, instead of blocking its partition.
- The acknowledgement happens after the work, not before.
- A handler does not depend on arrival order across keys.
- A slow handler holds the partition. Check for calls with no timeout.

## Webhooks

- The signature is verified before the body is trusted or parsed.
- Processing is idempotent by event id. Providers retry.
- Respond fast and work asynchronously. A slow handler turns into retries and duplicates.
- When money or access is at stake, treat the webhook as a hint and re-read the state from the provider.

## Naming and contracts

- Topic and event names follow the convention already in the codebase. A new convention in one pull request is a finding.
- A new event has an owner and a documented schema. A changed event is additive, or versioned.

## Failure questions to ask of any change here

1. What happens if the broker is down when this runs?
2. What happens if this message arrives twice? Or a day late? Or before the one it depends on?
3. What happens to messages in flight during the deploy?
