import { SoftwareTool } from '../types/tools';
import { JsonFormatterTool } from './JsonFormatterTool';
import { ColorContrastTool } from './ColorContrastTool';
import { QrGeneratorTool } from './QrGeneratorTool';
import { PasswordHashTool } from './PasswordHashTool';
import { MarkdownStudioTool } from './MarkdownStudioTool';
import { RegexTesterTool } from './RegexTesterTool';
import { TextTransformerTool } from './TextTransformerTool';
import { UnitConverterTool } from './UnitConverterTool';
import { CssStudioTool } from './CssStudioTool';
import { TextDiffTool } from './TextDiffTool';
import { HttpHeadersAuditTool } from './HttpHeadersAuditTool';
import { AesCryptoVaultTool } from './AesCryptoVaultTool';
import { PhishingUrlInspectorTool } from './PhishingUrlInspectorTool';
import { LogIocHunterTool } from './LogIocHunterTool';
import { PayloadEncoderLabTool } from './PayloadEncoderLabTool';
import { PasskeyEntropyLabTool } from './PasskeyEntropyLabTool';
import { CustomToolRunner } from './CustomToolRunner';

interface ToolWorkbenchProps {
  tool: SoftwareTool;
  onSaveResult: (title: string, content: string) => void;
}

export function ToolWorkbench({ tool, onSaveResult }: ToolWorkbenchProps) {
  if (tool.isCustom) {
    return <CustomToolRunner tool={tool} onSaveResult={onSaveResult} />;
  }

  switch (tool.id) {
    case 'log-ioc-hunter':
      return <LogIocHunterTool onSaveResult={onSaveResult} />;
    case 'http-headers-audit':
      return <HttpHeadersAuditTool onSaveResult={onSaveResult} />;
    case 'aes-rsa-vault':
      return <AesCryptoVaultTool onSaveResult={onSaveResult} />;
    case 'phishing-url-inspector':
      return <PhishingUrlInspectorTool onSaveResult={onSaveResult} />;
    case 'payload-encoder-lab':
      return <PayloadEncoderLabTool onSaveResult={onSaveResult} />;
    case 'passkey-entropy-lab':
      return <PasskeyEntropyLabTool onSaveResult={onSaveResult} />;
    case 'json-formatter':
      return <JsonFormatterTool onSaveResult={onSaveResult} />;
    case 'color-contrast':
      return <ColorContrastTool onSaveResult={onSaveResult} />;
    case 'qr-generator':
      return <QrGeneratorTool onSaveResult={onSaveResult} />;
    case 'password-hash':
      return <PasswordHashTool onSaveResult={onSaveResult} />;
    case 'markdown-studio':
      return <MarkdownStudioTool onSaveResult={onSaveResult} />;
    case 'regex-tester':
      return <RegexTesterTool onSaveResult={onSaveResult} />;
    case 'text-transformer':
      return <TextTransformerTool onSaveResult={onSaveResult} />;
    case 'unit-converter':
      return <UnitConverterTool onSaveResult={onSaveResult} />;
    case 'css-studio':
      return <CssStudioTool onSaveResult={onSaveResult} />;
    case 'text-diff':
      return <TextDiffTool onSaveResult={onSaveResult} />;
    default:
      return <LogIocHunterTool onSaveResult={onSaveResult} />;
  }
}
