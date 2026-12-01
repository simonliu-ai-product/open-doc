import type { AgentProvider } from '../provider.ts';
import type { AgentProviderId } from '../types.ts';
import { createAgyProvider } from './agy.ts';
import { createAntigravityProvider } from './antigravity.ts';
import { createCodexProvider } from './codex.ts';

export function createProviders(): Record<AgentProviderId, AgentProvider> {
  return {
    // The order of the panel's cards: the two that reuse a local sign-in
    // first, the one that needs an API key after.
    codex: createCodexProvider(),
    agy: createAgyProvider(),
    antigravity: createAntigravityProvider(),
  };
}
