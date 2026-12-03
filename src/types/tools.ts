export type PageId =
  | 'home'
  | 'invoices'
  | 'directory'
  | 'workspace'
  | 'workflows'
  | 'upload'
  | 'history';

export type ToolCategoryId =
  | 'all'
  | 'cyber'
  | 'security'
  | 'code'
  | 'design'
  | 'text'
  | 'converters'
  | 'custom';

export type BuiltinToolId =
  | 'http-headers-audit'
  | 'aes-rsa-vault'
  | 'phishing-url-inspector'
  | 'log-ioc-hunter'
  | 'payload-encoder-lab'
  | 'passkey-entropy-lab'
  | 'json-formatter'
  | 'color-contrast'
  | 'qr-generator'
  | 'password-hash'
  | 'markdown-studio'
  | 'regex-tester'
  | 'text-transformer'
  | 'unit-converter'
  | 'css-studio'
  | 'text-diff';

export type ToolId = BuiltinToolId | `custom-${string}`;

export interface SoftwareTool {
  id: ToolId;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  category: Exclude<ToolCategoryId, 'all'>;
  categoryLabel: string;
  featured: boolean;
  runtimeNote: string;
  capabilities: string[];
  shortcutHint: string;
  previewSample: string;
  isCustom?: boolean;
  customKind?: 'html' | 'script';
  customHtml?: string;
  customScript?: string;
  customInputPlaceholder?: string;
  createdAt?: string;
}

export interface WorkflowPreset {
  id: string;
  title: string;
  audience: string;
  summary: string;
  steps: {
    toolId: ToolId;
    actionTitle: string;
    detail: string;
  }[];
}

export interface SavedResult {
  id: string;
  toolId: ToolId;
  toolName: string;
  title: string;
  content: string;
  createdAt: string;
}
