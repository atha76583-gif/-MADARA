import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle, BookmarkPlus, Download } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

type QrMode = 'url' | 'wifi' | 'vcard' | 'whatsapp';

export function QrGeneratorTool({ onSaveResult }: ToolProps) {
  const [mode, setMode] = useState<QrMode>('url');

  // Mode payloads
  const [urlText, setUrlText] = useState('https://madara.com');
  const [wifiSsid, setWifiSsid] = useState('MADARA_CyberLab');
  const [wifiPass, setWifiPass] = useState('Studio@2026');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  const [vName, setVName] = useState('أحمد ظافر');
  const [vPhone, setVPhone] = useState('+966501234567');
  const [vEmail, setVEmail] = useState('security@madara.com');
  const [vOrg, setVOrg] = useState('مدارا · MADARA.com');

  const [waPhone, setWaPhone] = useState('966501234567');
  const [waMsg, setWaMsg] = useState('مرحباً، أود الاستفسار عن المشروع');

  // Styling
  const [darkColor, setDarkColor] = useState('#0F172A');
  const [lightColor, setLightColor] = useState('#FFFFFF');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [exportSize, setExportSize] = useState<256 | 512 | 1024>(512);
  const [pngUrl, setPngUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [error, setError] = useState<string | null>(null);

  const payload = useMemo(() => {
    switch (mode) {
      case 'url':
        return urlText.trim() || 'https://madara.com';
      case 'wifi':
        return `WIFI:T:${wifiAuth};S:${wifiSsid};P:${wifiAuth === 'nopass' ? '' : wifiPass};;`;
      case 'vcard':
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${vName}`,
          `ORG:${vOrg}`,
          `TEL:${vPhone}`,
          `EMAIL:${vEmail}`,
          'END:VCARD',
        ].join('\n');
      case 'whatsapp': {
        const cleanNum = waPhone.replace(/[^0-9]/g, '');
        return `https://wa.me/${cleanNum}?text=${encodeURIComponent(waMsg)}`;
      }
    }
  }, [mode, urlText, wifiAuth, wifiSsid, wifiPass, vName, vOrg, vPhone, vEmail, waPhone, waMsg]);

  const lowContrastWarning = useMemo(() => {
    return darkColor.toLowerCase() === lightColor.toLowerCase();
  }, [darkColor, lightColor]);

  useEffect(() => {
    let active = true;
    Promise.all([
      QRCode.toDataURL(payload, {
        width: exportSize,
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: darkColor, light: lightColor },
      }),
      QRCode.toString(payload, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: darkColor, light: lightColor },
      }),
    ])
      .then(([dataUrl, svg]) => {
        if (!active) return;
        setPngUrl(dataUrl);
        setSvgMarkup(svg);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('تعذر توليد الرمز للنص المدخل');
      });
    return () => {
      active = false;
    };
  }, [payload, darkColor, lightColor, ecLevel, exportSize]);

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `madara-qr-${mode}-${exportSize}.png`;
    a.click();
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `madara-qr-${mode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Structured Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9] w-fit">
        {[
          { id: 'url', label: 'رابط / نص حر' },
          { id: 'wifi', label: 'شبكة Wi-Fi' },
          { id: 'vcard', label: 'بطاقة اتصال vCard' },
          { id: 'whatsapp', label: 'رابط WhatsApp' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id as QrMode)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === tab.id
                ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          {mode === 'url' && (
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                الرابط أو النص
              </label>
              <textarea
                rows={4}
                value={urlText}
                onChange={(e) => setUrlText(e.target.value)}
                dir="auto"
                className="w-full p-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}

          {mode === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  اسم الشبكة (SSID)
                </label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  dir="ltr"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  نوع التشفير
                </label>
                <select
                  value={wifiAuth}
                  onChange={(e) => setWifiAuth(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">شبكة مفتوحة بدون كلمة سر</option>
                </select>
              </div>
              {wifiAuth !== 'nopass' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    كلمة مرور الشبكة
                  </label>
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    dir="ltr"
                    className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
                  />
                </div>
              )}
            </div>
          )}

          {mode === 'vcard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">الاسم</label>
                <input
                  type="text"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">الشركة / الجهة</label>
                <input
                  type="text"
                  value={vOrg}
                  onChange={(e) => setVOrg(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">رقم الهاتف</label>
                <input
                  type="tel"
                  dir="ltr"
                  value={vPhone}
                  onChange={(e) => setVPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  value={vEmail}
                  onChange={(e) => setVEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
                />
              </div>
            </div>
          )}

          {mode === 'whatsapp' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  رقم الواتساب بالرمز الدولي (بدون +)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="966501234567"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  الرسالة الافتراضية
                </label>
                <textarea
                  rows={2}
                  value={waMsg}
                  onChange={(e) => setWaMsg(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#CBD5E1] text-sm"
                />
              </div>
            </div>
          )}

          {/* Color & Export Config */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
              <label className="block text-[11px] text-[#475569] mb-1.5">لون الرمز</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={darkColor}
                  onChange={(e) => setDarkColor(e.target.value)}
                  className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer"
                />
                <span className="font-mono text-[11px] uppercase ltr-num">{darkColor}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
              <label className="block text-[11px] text-[#475569] mb-1.5">الخلفية</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={lightColor}
                  onChange={(e) => setLightColor(e.target.value)}
                  className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer"
                />
                <span className="font-mono text-[11px] uppercase ltr-num">{lightColor}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
              <label className="block text-[11px] text-[#475569] mb-1.5">التصحيح</label>
              <select
                value={ecLevel}
                onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                className="w-full h-8 px-2 rounded border border-[#CBD5E1] bg-white text-xs font-mono"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>

            <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
              <label className="block text-[11px] text-[#475569] mb-1.5">دقة PNG</label>
              <select
                value={exportSize}
                onChange={(e) => setExportSize(Number(e.target.value) as 256 | 512 | 1024)}
                className="w-full h-8 px-2 rounded border border-[#CBD5E1] bg-white text-xs font-mono"
              >
                <option value={256}>256 px</option>
                <option value={512}>512 px</option>
                <option value={1024}>1024 px</option>
              </select>
            </div>
          </div>

          {lowContrastWarning && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>لون الرمز مطابق للخلفية ولن تتمكن الكاميرات من مسحه.</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#0B0F19] text-[#94A3B8] font-mono text-[11px] ltr-num break-all">
            {payload}
          </div>
        </div>

        {/* Live QR Preview */}
        <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#E4E7EC] rounded-2xl p-6 flex flex-col items-center gap-5">
          {error ? (
            <div className="text-sm text-[#DC2626] py-12">{error}</div>
          ) : (
            <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
              {pngUrl && (
                <img
                  src={pngUrl}
                  alt="رمز QR المولد"
                  className="w-56 h-56 object-contain"
                />
              )}
            </div>
          )}

          <div className="w-full grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={downloadPng}
              disabled={!pngUrl}
              className="h-10 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG ({exportSize}px)</span>
            </button>
            <button
              type="button"
              onClick={downloadSvg}
              disabled={!svgMarkup}
              className="h-10 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#0F172A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>SVG متجهي</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSaveResult(`رمز QR (${mode})`, payload)}
            className="w-full h-9 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#334155] inline-flex items-center justify-center gap-1.5"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>حفظ البيانات في السجل</span>
          </button>
        </div>
      </div>
    </div>
  );
}
