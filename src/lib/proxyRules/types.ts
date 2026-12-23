/** The definitions document format these pages are written for. */
export const DEFINITIONS_FORMAT = 1;

export interface ProxyParamRule {
  name: string;
  type?: string;
  required: boolean;
}

export interface ProxyMessageRule {
  name: string;
  aliases?: string[];
  url: string;
  since?: string;
  params: ProxyParamRule[];
}

/** A capability a command depends on, quoting the guide sentence that says so. */
export interface CapabilityLink {
  capability: string;
  kind: 'gate' | 'values';
  evidence: string;
}

export interface ProxyCommandRule extends ProxyMessageRule {
  capabilities?: CapabilityLink[];
}

export interface ProxyCapability {
  name: string;
  url: string;
}

export interface ProxyRules {
  proxy: string;
  aliases?: string[];
  title: string;
  source: { url: string; revision: string };
  /** Absent in releases published before capabilities were recorded. */
  capabilities?: ProxyCapability[];
  commands: ProxyCommandRule[];
  notifications: ProxyMessageRule[];
}

export interface Definitions {
  format: number;
  platform: string;
  proxies: ProxyRules[];
}

export interface DefinitionsManifest {
  version: string;
  platform: string;
  format: number;
  releasedAt: string;
  artifacts: { name: string; url: string; sha256: string; contents: string[] }[];
}

export interface DefinitionsRelease {
  manifest: DefinitionsManifest;
  definitions: Definitions;
}
