import { useState } from 'react';
import { Check, Copy, KeyRound, Lock, Save, ShieldCheck, Unlock } from 'lucide-react';

interface AesCryptoVaultToolProps {
  onSaveResult: (title: string, content: string) => void;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toPem(buffer: ArrayBuffer, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const b64 = bytesToBase64(new Uint8Array(buffer));
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function AesCryptoVaultTool({ onSaveResult }: AesCryptoVaultToolProps) {
  const [tab, setTab] = useState<'aes' | 'hmac' | 'keys'>('aes');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // AES-256-GCM state
  const [aesMode, setAesMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [plainInput, setPlainInput] = useState(
    'API_SECRET=mdr_live_98a7f1c2e40b\nDB_URL=postgres://admin@internal.madara.com:5432/vault'
  );
  const [passphrase, setPassphrase] = useState('Madara#ZeroTrust2026!');
  const [aesOutput, setAesOutput] = useState('');
  const [aesMeta, setAesMeta] = useState<{ saltHex: string; ivHex: string } | null>(null);
  const [aesError, setAesError] = useState('');

  // HMAC state
  const [hmacAlgo, setHmacAlgo] = useState<'SHA-256' | 'SHA-512'>('SHA-256');
  const [hmacSecret, setHmacSecret] = useState('whsec_madara_signing_key_2026');
  const [hmacPayload, setHmacPayload] = useState('{"event":"invoice.paid","amount":6152.5}');
  const [hmacHex, setHmacHex] = useState('');
  const [hmacB64, setHmacB64] = useState('');
  const [hmacVerifySig, setHmacVerifySig] = useState('');

  // Keypair state
  const [keyAlgo, setKeyAlgo] = useState<'ECDSA' | 'RSA-OAEP'>('ECDSA');
  const [pubPem, setPubPem] = useState('');
  const [privPem, setPrivPem] = useState('');
  const [jwkPreview, setJwkPreview] = useState('');
  const [generatingKeys, setGeneratingKeys] = useState(false);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const runAes = async () => {
    setAesError('');
    if (!passphrase) {
      setAesError('يرجى إدخال عبارة المرور السرية.');
      return;
    }

    try {
      if (aesMode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(passphrase, salt);
        const encoded = new TextEncoder().encode(plainInput);
        const cipherBuf = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv: iv as unknown as BufferSource },
          key,
          encoded
        );
        const cipherBytes = new Uint8Array(cipherBuf);
        const magic = new TextEncoder().encode('MDR1');
        const packed = new Uint8Array(magic.length + salt.length + iv.length + cipherBytes.length);
        packed.set(magic, 0);
        packed.set(salt, 4);
        packed.set(iv, 20);
        packed.set(cipherBytes, 32);

        setAesOutput(bytesToBase64(packed));
        setAesMeta({ saltHex: bytesToHex(salt), ivHex: bytesToHex(iv) });
      } else {
        const packed = base64ToBytes(plainInput);
        if (packed.length < 34) {
          throw new Error('صيغة البيانات المشفرة غير صالحة.');
        }
        const header = new TextDecoder().decode(packed.slice(0, 4));
        if (header !== 'MDR1') {
          throw new Error('ترويسة حزمة التشفير غير مطابقة لصيغة MDR1.');
        }
        const salt = packed.slice(4, 20);
        const iv = packed.slice(20, 32);
        const cipherBytes = packed.slice(32);
        const key = await deriveAesKey(passphrase, salt);
        const plainBuf = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: iv as unknown as BufferSource },
          key,
          cipherBytes as unknown as BufferSource
        );
        setAesOutput(new TextDecoder().decode(plainBuf));
        setAesMeta({ saltHex: bytesToHex(salt), ivHex: bytesToHex(iv) });
      }
    } catch (err) {
      setAesOutput('');
      setAesMeta(null);
      setAesError(
        err instanceof Error && err.message.includes('MDR1')
          ? err.message
          : 'فشل فك التشفير: عبارة المرور غير صحيحة أو البيانات تالفة.'
      );
    }
  };

  const computeHmac = async () => {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(hmacSecret),
      { name: 'HMAC', hash: hmacAlgo },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(hmacPayload));
    const sigBytes = new Uint8Array(sigBuf);
    setHmacHex(bytesToHex(sigBytes));
    setHmacB64(bytesToBase64(sigBytes));
  };

  const generateKeypair = async () => {
    setGeneratingKeys(true);
    try {
      const pair =
        keyAlgo === 'ECDSA'
          ? await crypto.subtle.generateKey(
              { name: 'ECDSA', namedCurve: 'P-256' },
              true,
              ['sign', 'verify']
            )
          : await crypto.subtle.generateKey(
              {
                name: 'RSA-OAEP',
                modulusLength: 2048,
                publicExponent: new Uint8Array([1, 0, 1]),
                hash: 'SHA-256',
              },
              true,
              ['encrypt', 'decrypt']
            );

      const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
      const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
      const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);

      setPubPem(toPem(spki, 'PUBLIC KEY'));
      setPrivPem(toPem(pkcs8, 'PRIVATE KEY'));
      setJwkPreview(JSON.stringify(pubJwk, null, 2));
    } finally {
      setGeneratingKeys(false);
    }
  };

  const normalizedVerify = hmacVerifySig.trim().toLowerCase().replace(/^sha(256|512)=/, '');
  const hmacMatches =
    Boolean(hmacHex) &&
    Boolean(normalizedVerify) &&
    (normalizedVerify === hmacHex.toLowerCase() ||
      hmacVerifySig.trim() === hmacB64);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('aes')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'aes' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            تشفير وفك تشفير AES-256-GCM
          </button>
          <button
            type="button"
            onClick={() => setTab('hmac')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'hmac' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            توقيع والتحقق من HMAC
          </button>
          <button
            type="button"
            onClick={() => setTab('keys')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'keys' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            توليد مفاتيح ECDSA / RSA
          </button>
        </div>

        {(aesOutput || hmacHex || pubPem) && (
          <button
            type="button"
            onClick={() =>
              onSaveResult(
                tab === 'aes'
                  ? `نتيجة ${aesMode === 'encrypt' ? 'تشفير' : 'فك تشفير'} AES-256-GCM`
                  : tab === 'hmac'
                    ? `توقيع HMAC-${hmacAlgo}`
                    : `مفتاح عام ${keyAlgo}`,
                tab === 'aes' ? aesOutput : tab === 'hmac' ? hmacHex : pubPem
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-medium"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ في السجل</span>
          </button>
        )}
      </div>

      {tab === 'aes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAesMode('encrypt');
                  setAesError('');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border ${
                  aesMode === 'encrypt'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#334155] border-[#E2E8F0]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>تشفير (Encrypt)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAesMode('decrypt');
                  if (aesOutput && aesMode === 'encrypt') {
                    setPlainInput(aesOutput);
                  }
                  setAesError('');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border ${
                  aesMode === 'decrypt'
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-white text-[#334155] border-[#E2E8F0]'
                }`}
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>فك التشفير (Decrypt)</span>
              </button>
            </div>

            <span className="text-xs text-[#64748B] font-mono ltr-num">
              PBKDF2 100,000 SHA-256 · AES-256-GCM
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              عبارة المرور السرية (Passphrase)
            </label>
            <input
              type="text"
              dir="ltr"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              {aesMode === 'encrypt' ? 'النص السري المراد تشفيره' : 'حزمة Base64 المشفرة (MDR1)'}
            </label>
            <textarea
              dir="ltr"
              rows={4}
              value={plainInput}
              onChange={(e) => setPlainInput(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={runAes}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
          >
            {aesMode === 'encrypt' ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            <span>{aesMode === 'encrypt' ? 'تشغيل التشفير العسكري AES-256-GCM' : 'فك التشفير والتحقق من السلامة'}</span>
          </button>

          {aesError && (
            <div className="p-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#B91C1C]">
              {aesError}
            </div>
          )}

          {aesOutput && (
            <div className="space-y-3 bg-[#0B0F19] text-white rounded-2xl p-5 border border-[#1E293B]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#60A5FA]">
                  {aesMode === 'encrypt' ? 'الحزمة المشفرة (Base64)' : 'النص الأصلي المفكوك'}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('aes-out', aesOutput)}
                  className="inline-flex items-center gap-1 text-xs text-[#CBD5E1] hover:text-white"
                >
                  {copiedId === 'aes-out' ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'aes-out' ? 'تم النسخ' : 'نسخ الناتج'}</span>
                </button>
              </div>
              <pre dir="ltr" className="font-mono text-xs text-[#E2E8F0] whitespace-pre-wrap break-all leading-relaxed">
                {aesOutput}
              </pre>
              {aesMeta && (
                <div dir="ltr" className="pt-3 border-t border-white/10 font-mono text-[11px] text-[#94A3B8] flex flex-wrap gap-4">
                  <span>SALT: {aesMeta.saltHex}</span>
                  <span>IV (96-bit): {aesMeta.ivHex}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'hmac' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">الخوارزمية</label>
              <select
                value={hmacAlgo}
                onChange={(e) => setHmacAlgo(e.target.value as 'SHA-256' | 'SHA-512')}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
              >
                <option value="SHA-256">HMAC-SHA256</option>
                <option value="SHA-512">HMAC-SHA512</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1">المفتاح السري (Signing Secret)</label>
              <input
                type="text"
                dir="ltr"
                value={hmacSecret}
                onChange={(e) => setHmacSecret(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">بيانات الطلب (Webhook Payload)</label>
            <textarea
              dir="ltr"
              rows={4}
              value={hmacPayload}
              onChange={(e) => setHmacPayload(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
            />
          </div>

          <button
            type="button"
            onClick={computeHmac}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>حساب التوقيع الرقمي HMAC</span>
          </button>

          {hmacHex && (
            <div className="space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-5">
              <div>
                <div className="flex items-center justify-between text-xs text-[#475569] mb-1">
                  <span>التوقيع بصيغة Hex</span>
                  <button
                    type="button"
                    onClick={() => copyText('hmac-hex', hmacHex)}
                    className="text-[#2563EB] font-medium"
                  >
                    {copiedId === 'hmac-hex' ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <div dir="ltr" className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs break-all">
                  {hmacHex}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#475569] mb-1">
                  <span>التوقيع بصيغة Base64</span>
                  <button
                    type="button"
                    onClick={() => copyText('hmac-b64', hmacB64)}
                    className="text-[#2563EB] font-medium"
                  >
                    {copiedId === 'hmac-b64' ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <div dir="ltr" className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs break-all">
                  {hmacB64}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0]">
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  التحقق من توقيع وارد (اختياري)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={hmacVerifySig}
                  onChange={(e) => setHmacVerifySig(e.target.value)}
                  placeholder="الصق ترويسة التوقيع مثل sha256=..."
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] bg-white font-mono text-xs"
                />
                {hmacVerifySig.trim() && (
                  <div
                    className={`mt-2 text-xs font-semibold ${
                      hmacMatches ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                  >
                    {hmacMatches
                      ? 'التوقيع مطابق تماماً — الطلب أصلي ولم يتم التلاعب به.'
                      : 'التوقيع غير مطابق للبيانات أو المفتاح السري.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'keys' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={keyAlgo}
              onChange={(e) => setKeyAlgo(e.target.value as 'ECDSA' | 'RSA-OAEP')}
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
            >
              <option value="ECDSA">ECDSA P-256 (التوقيع الرقمي السريع)</option>
              <option value="RSA-OAEP">RSA-OAEP 2048-bit (التشفير غير المتماثل)</option>
            </select>

            <button
              type="button"
              onClick={generateKeypair}
              disabled={generatingKeys}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{generatingKeys ? 'جاري التوليد...' : 'توليد زوج مفاتيح جديد'}</span>
            </button>
          </div>

          {pubPem && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                  <span>المفتاح العام (Public Key PEM)</span>
                  <button
                    type="button"
                    onClick={() => copyText('pub-pem', pubPem)}
                    className="text-[#2563EB]"
                  >
                    {copiedId === 'pub-pem' ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <pre dir="ltr" className="p-3.5 rounded-xl bg-[#0B0F19] text-[#86EFAC] font-mono text-[11px] overflow-x-auto max-h-56">
                  {pubPem}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                  <span>المفتاح الخاص (Private Key PKCS#8)</span>
                  <button
                    type="button"
                    onClick={() => copyText('priv-pem', privPem)}
                    className="text-[#2563EB]"
                  >
                    {copiedId === 'priv-pem' ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <pre dir="ltr" className="p-3.5 rounded-xl bg-[#0B0F19] text-[#FCA5A5] font-mono text-[11px] overflow-x-auto max-h-56">
                  {privPem}
                </pre>
              </div>

              <div className="lg:col-span-2 space-y-2">
                <div className="text-xs font-semibold text-[#475569]">صيغة JWK للمفتاح العام</div>
                <pre dir="ltr" className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11px] text-[#334155] overflow-x-auto">
                  {jwkPreview}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
