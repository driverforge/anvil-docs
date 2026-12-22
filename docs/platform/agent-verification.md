---
title: Agent Verification
description: How the Driverforge SDK checks it has found the real Anvil agent before it sends a driver's telemetry.
---

# Agent Verification

A driver with the Driverforge SDK sends its telemetry to the Anvil agent on
the same controller. Before it does, the SDK checks that the device it found
really is the Anvil agent. This page explains how that check works, so you can
see what it does rather than take our word for it.

## In short

- **The agent proves who it is before any telemetry is sent.** The SDK sends
  it a challenge, and the agent answers with a proof that only it can make.
- **The proof uses a private key the agent creates on the controller.** The
  key isn't part of any download, so each controller's key is its own.
- **The check happens on the controller.** The SDK verifies the proof against
  a public key built into the SDK, with no network call.
- **If the check fails, the driver sends no telemetry.** It reports the
  failure locally instead.

## Why this exists

The SDK finds the agent by looking for a device with the agent's driver
filename. When the agent is installed, that's unambiguous: Control4 allows
only one. But on a controller without the agent, another driver could use the
agent's filename and present itself as the agent.

Without a check, an instrumented driver would send that driver its telemetry,
including captured handler arguments and, on errors, local variable values.
Verification stops that. The project token a driver carries isn't a secret;
it's designed to be published. The telemetry is what needs protecting.

## The two phases

Verification has a one-time **setup**, when the agent registers with Anvil,
and a **challenge**, each time a driver discovers the agent.

![Sequence diagram of the agent-verification lifecycle: the agent generates its keypair and registers with Anvil, the cloud issues a signed attestation, and each driver's SDK then runs the challenge-response check before sending telemetry](/img/anvil-agent-verification-sequence.svg)

### Setup: the agent registers (once)

1. **The agent creates a keypair on the controller.** On first run it
   generates an RSA private key and a self-signed certificate, and keeps the
   key in the controller's storage. The key isn't in the agent download, so
   every controller has its own.
2. **The agent registers with Anvil.** Once you've signed the agent in, it
   registers the controller with Anvil and sends the SHA-256 **fingerprint**
   of its certificate. Anvil records that this controller holds the key
   behind that fingerprint.
3. **Anvil issues an attestation.** Anvil replies with a short-lived, signed
   statement, an **attestation**: "the controller with this identifier holds
   the certificate with this fingerprint." It's signed with Anvil's
   attestation key and is valid for a limited time, for use by the Driverforge
   SDK only.
4. **The agent keeps it current.** The agent registers again on every boot,
   so its attestation never goes stale.

### Challenge: a driver checks the agent (each discovery)

1. **The SDK sends a challenge.** When a driver discovers the agent, the SDK
   generates a random number, a _nonce_, and sends it to the device along with
   the SDK's own device identifier.
2. **The agent answers.** The agent replies with its attestation, its
   certificate, and a **signature** made with its private key over the nonce,
   the controller's hardware identifier, the agent's device identifier and the
   SDK's device identifier.
3. **The SDK checks the answer.** Using the Anvil public key built into the
   SDK, it checks that:
   - the attestation is signed by Anvil, hasn't expired, and was issued for
     this controller and for the SDK;
   - the certificate has the fingerprint the attestation names;
   - the signature matches that certificate's key, over the expected message.
4. **Telemetry starts only if every check passes.** If any check fails, or no
   answer arrives in time, the driver doesn't send telemetry and logs why.

## Why a stand-in can't pass

The answer is only three values: an attestation, a certificate and a
signature. A driver posing as the agent would need all three to line up:

- **With its own certificate,** it can sign the challenge, but it has no
  attestation for that certificate, because only Anvil can issue one.
- **With the real agent's certificate,** which is public, it has a matching
  attestation, but it can't sign the challenge without that certificate's
  private key.
- **Replaying an answer** captured earlier doesn't work either: it was signed
  over a nonce the SDK won't issue again, for one particular controller.

The attestation says which key to trust, and the signature shows the agent
holds that key. Passing both needs the agent's private key.

## What each part of the answer does

| Part of the answer                                                              | What it prevents                                                                                      |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| A fresh random nonce for each challenge                                         | **Replay**: an answer from an earlier challenge can't be reused.                                      |
| The controller's hardware identifier, in both the signature and the attestation | **Relay**: an answer from an agent on a different controller can't be passed along to this one.       |
| The certificate's fingerprint, matched against the attestation                  | **A substitute certificate**: only the certificate Anvil attested for this controller matches.        |
| A signature made with the certificate's private key                             | **Copying the certificate**: showing a public certificate isn't enough; the agent has to use its key. |
| A limited attestation lifetime                                                  | **Old attestations**: an attestation has to be reissued through a fresh, signed-in registration.      |
| Checking against a key built into the SDK                                       | **Network dependence**: the check works on an isolated network and doesn't rely on reaching a server. |
