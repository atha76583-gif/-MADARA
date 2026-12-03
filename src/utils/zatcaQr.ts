/**
 * Encodes seller & invoice metadata into ZATCA-compliant TLV (Tag-Length-Value)
 * UTF-8 bytes converted to Base64 string for QR code scanning.
 */
function encodeTlvField(tag: number, value: string): Uint8Array {
  const encoder = new TextEncoder();
  const valueBytes = encoder.encode(value);
  const length = Math.min(255, valueBytes.length);
  const out = new Uint8Array(2 + length);
  out[0] = tag;
  out[1] = length;
  out.set(valueBytes.slice(0, length), 2);
  return out;
}

export function generateZatcaTlvBase64(params: {
  sellerName: string;
  vatNumber: string;
  timestampIso: string;
  totalWithVat: string;
  vatTotal: string;
}): string {
  const t1 = encodeTlvField(1, params.sellerName || 'MADARA.com');
  const t2 = encodeTlvField(2, params.vatNumber || '300000000000003');
  const t3 = encodeTlvField(3, params.timestampIso);
  const t4 = encodeTlvField(4, params.totalWithVat);
  const t5 = encodeTlvField(5, params.vatTotal);

  const combined = new Uint8Array(
    t1.length + t2.length + t3.length + t4.length + t5.length
  );
  let offset = 0;
  for (const chunk of [t1, t2, t3, t4, t5]) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  let binary = '';
  for (let i = 0; i < combined.length; i++) {
    binary += String.fromCharCode(combined[i]);
  }
  return btoa(binary);
}
