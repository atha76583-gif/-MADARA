import {
  Binary,
  Braces,
  Calculator,
  Code2,
  FileSearch,
  FileText,
  Fingerprint,
  GitCompare,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Palette,
  QrCode,
  Regex,
  ShieldCheck,
  Type,
} from 'lucide-react';
import { ToolId } from '../types/tools';

export function ToolIcon({
  toolId,
  className = 'w-5 h-5',
}: {
  toolId: ToolId;
  className?: string;
}) {
  switch (toolId) {
    case 'log-ioc-hunter':
      return <FileSearch className={className} />;
    case 'http-headers-audit':
      return <ShieldCheck className={className} />;
    case 'aes-rsa-vault':
      return <Lock className={className} />;
    case 'phishing-url-inspector':
      return <Link2 className={className} />;
    case 'payload-encoder-lab':
      return <Binary className={className} />;
    case 'passkey-entropy-lab':
      return <Fingerprint className={className} />;
    case 'json-formatter':
      return <Braces className={className} />;
    case 'color-contrast':
      return <Palette className={className} />;
    case 'qr-generator':
      return <QrCode className={className} />;
    case 'password-hash':
      return <KeyRound className={className} />;
    case 'markdown-studio':
      return <FileText className={className} />;
    case 'regex-tester':
      return <Regex className={className} />;
    case 'text-transformer':
      return <Type className={className} />;
    case 'unit-converter':
      return <Calculator className={className} />;
    case 'css-studio':
      return <Layers className={className} />;
    case 'text-diff':
      return <GitCompare className={className} />;
    default:
      return <Code2 className={className} />;
  }
}
