import { useMemo, useState } from 'react';
import { BookmarkPlus } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

function parseIpv4(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    num = (num << 8) | n;
  }
  return num >>> 0;
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function UnitConverterTool({ onSaveResult }: ToolProps) {
  const [tab, setTab] = useState<'subnet' | 'storage' | 'css' | 'epoch'>('subnet');

  // Subnet CIDR State
  const [ipInput, setIpInput] = useState('192.168.10.25');
  const [cidrPrefix, setCidrPrefix] = useState(24);

  // Storage & Bandwidth Transfer
  const [gbSize, setGbSize] = useState(25);
  const [mbpsSpeed, setMbpsSpeed] = useState(100);

  // CSS Units
  const [pxValue, setPxValue] = useState(18);
  const [basePx, setBasePx] = useState(16);

  // Epoch
  const [unixTs, setUnixTs] = useState(() => Math.floor(Date.now() / 1000));

  const subnetInfo = useMemo(() => {
    const ipInt = parseIpv4(ipInput);
    if (ipInt === null) return null;
    const mask = cidrPrefix === 0 ? 0 : (~0 << (32 - cidrPrefix)) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const totalAddrs = Math.pow(2, 32 - cidrPrefix);
    const usableHosts = cidrPrefix >= 31 ? totalAddrs : Math.max(0, totalAddrs - 2);
    const firstHost = cidrPrefix >= 31 ? network : (network + 1) >>> 0;
    const lastHost = cidrPrefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

    return {
      network: intToIp(network),
      broadcast: intToIp(broadcast),
      netmask: intToIp(mask),
      firstHost: intToIp(firstHost),
      lastHost: intToIp(lastHost),
      usableHosts,
    };
  }, [ipInput, cidrPrefix]);

  const transferSeconds =
    mbpsSpeed > 0 ? (gbSize * 8 * 1000) / mbpsSpeed : 0;
  const transferMins = Math.floor(transferSeconds / 60);
  const transferRemSecs = Math.round(transferSeconds % 60);

  const remVal = basePx > 0 ? (pxValue / basePx).toFixed(4).replace(/\.?0+$/, '') : '0';
  const ptVal = (pxValue * 0.75).toFixed(2);
  const dateObj = new Date(unixTs * 1000);
  const isoString = Number.isNaN(dateObj.getTime()) ? 'طابع زمني غير صالح' : dateObj.toISOString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9] w-fit">
        {[
          { id: 'subnet', label: 'حاسبة الشبكات IPv4 CIDR' },
          { id: 'storage', label: 'حجم البيانات وسرعة النقل' },
          { id: 'css', label: 'وحدات CSS (px / rem)' },
          { id: 'epoch', label: 'محول Unix Epoch' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as 'subnet' | 'storage' | 'css' | 'epoch')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'subnet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-6 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                عنوان IPv4
              </label>
              <input
                type="text"
                dir="ltr"
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="192.168.10.25"
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#0F172A] mb-1.5">
                <span>بادئة الشبكة (CIDR Prefix)</span>
                <span className="font-mono text-[#2563EB] ltr-num">/{cidrPrefix}</span>
              </div>
              <input
                type="range"
                min={8}
                max={32}
                value={cidrPrefix}
                onChange={(e) => setCidrPrefix(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>

            {subnetInfo && (
              <button
                type="button"
                onClick={() =>
                  onSaveResult(
                    `شبكة ${subnetInfo.network}/${cidrPrefix}`,
                    `Network: ${subnetInfo.network}\nNetmask: ${subnetInfo.netmask}\nRange: ${subnetInfo.firstHost} - ${subnetInfo.lastHost}\nBroadcast: ${subnetInfo.broadcast}\nUsable Hosts: ${subnetInfo.usableHosts}`
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>حفظ تفاصيل الشبكة</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-7 p-6 rounded-2xl border border-[#E4E7EC] bg-white">
            {subnetInfo ? (
              <div className="divide-y divide-[#F1F5F9] text-sm">
                {[
                  { label: 'عنوان الشبكة (Network Address)', val: `${subnetInfo.network}/${cidrPrefix}` },
                  { label: 'قناع الشبكة الفرعية (Subnet Mask)', val: subnetInfo.netmask },
                  { label: 'أول عنوان صالح (First Usable IP)', val: subnetInfo.firstHost },
                  { label: 'آخر عنوان صالح (Last Usable IP)', val: subnetInfo.lastHost },
                  { label: 'عنوان البث (Broadcast Address)', val: subnetInfo.broadcast },
                  { label: 'عدد الأجهزة القابلة للعنونة', val: subnetInfo.usableHosts.toLocaleString('en-US') },
                ].map((r) => (
                  <div key={r.label} className="py-3 flex items-center justify-between gap-4">
                    <span className="text-[#475569]">{r.label}</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums ltr-num">
                      {r.val}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-sm text-[#DC2626]">
                صيغة عنوان IPv4 غير صحيحة (مثال صحيح: 192.168.1.1)
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'storage' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              حاسبة حجم البيانات وزمن التحميل
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#475569] mb-1.5">الحجم (GB)</label>
                <input
                  type="number"
                  min={0}
                  value={gbSize}
                  onChange={(e) => setGbSize(Number(e.target.value) || 0)}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm ltr-num"
                />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1.5">سرعة الاتصال (Mbps)</label>
                <input
                  type="number"
                  min={1}
                  value={mbpsSpeed}
                  onChange={(e) => setMbpsSpeed(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm ltr-num"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0F19] text-white flex items-baseline justify-between">
              <span className="text-xs text-[#94A3B8]">الزمن التقديري للنقل</span>
              <span className="font-mono text-lg font-bold text-[#38BDF8] tabular-nums">
                {transferMins} دقيقة و {transferRemSecs} ثانية
              </span>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-[#E4E7EC] bg-white divide-y divide-[#F1F5F9] text-sm font-mono tabular-nums">
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">Megabytes (MB)</span>
              <span className="font-semibold ltr-num">{(gbSize * 1000).toLocaleString('en-US')} MB</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">Mebibytes (MiB)</span>
              <span className="font-semibold ltr-num">{Math.round(gbSize * 953.67).toLocaleString('en-US')} MiB</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">Terabytes (TB)</span>
              <span className="font-semibold ltr-num">{(gbSize / 1000).toFixed(4)} TB</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'css' && (
        <div className="p-6 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] max-w-xl space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#475569] mb-1.5">القيمة (px)</label>
              <input
                type="number"
                value={pxValue}
                onChange={(e) => setPxValue(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm ltr-num"
              />
            </div>
            <div>
              <label className="block text-xs text-[#475569] mb-1.5">الأساس (Root px)</label>
              <input
                type="number"
                value={basePx}
                onChange={(e) => setBasePx(Math.max(1, Number(e.target.value) || 16))}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm ltr-num"
              />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-[#E2E8F0] divide-y divide-[#F1F5F9] px-4 text-sm font-mono tabular-nums">
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">REM / EM</span>
              <span className="font-bold text-[#2563EB] ltr-num">{remVal} rem</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">Points</span>
              <span className="ltr-num">{ptVal} pt</span>
            </div>
            <div className="py-3 flex justify-between">
              <span className="text-[#64748B]">Tailwind Unit</span>
              <span className="ltr-num">{(pxValue / 4).toFixed(2).replace(/\.?0+$/, '')}</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'epoch' && (
        <div className="p-6 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] max-w-xl space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0F172A]">Unix Timestamp (ثانية)</label>
            <button
              type="button"
              onClick={() => setUnixTs(Math.floor(Date.now() / 1000))}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              ضبط للوقت الحالي
            </button>
          </div>
          <input
            type="number"
            value={unixTs}
            onChange={(e) => setUnixTs(Number(e.target.value) || 0)}
            className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm ltr-num"
          />
          <div className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs space-y-1.5 ltr-num">
            <div>ISO 8601: {isoString}</div>
            {!Number.isNaN(dateObj.getTime()) && (
              <div className="text-[#38BDF8]">
                Local: {dateObj.toLocaleString('en-GB')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
