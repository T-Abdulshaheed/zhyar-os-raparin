import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  Camera,
  CameraOff,
  Search,
  CheckCircle2,
  AlertTriangle,
  Users,
  Check,
  RefreshCw,
} from 'lucide-react';

function playScanBeep(success = true) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = success ? 880 : 320;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => {});
    }, success ? 110 : 180);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function AttendanceModal({
  isOpen,
  onClose,
  activity,
  members,
  departments,
  initialScanMode = false,
  onToggleAttendee,
  onMarkAttendeesBulk,
  onToast,
  Modal,
}: any) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('هەمووان');
  const [onlyChecked, setOnlyChecked] = useState(false);
  const [quickCode, setQuickCode] = useState('');

  // Camera QR Scanner state
  const [scannerActive, setScannerActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [availableCameras, setAvailableCameras] = useState<{ id: string; label: string }[]>([]);
  const [activeCamIdx, setActiveCamIdx] = useState(0);
  const [scanFeedback, setScanFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });
  const activityRef = useRef<any>(activity);
  const membersRef = useRef<any[]>(members);
  const scannerRegionId = 'zhyar-qr-attendance-reader';

  useEffect(() => {
    activityRef.current = activity;
  }, [activity]);

  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  const getDeptName = useCallback(
    (id?: string) => {
      if (!id) return 'دیارینەکراوە';
      return departments.find((d: any) => d.id === id)?.name || 'دیارینەکراوە';
    },
    [departments]
  );

  // Stop & clean up camera safely
  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    setScannerActive(false);
    setStartingCamera(false);
    if (!inst) return;
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
    } catch {
      // ignore stop race
    }
    try {
      inst.clear();
    } catch {
      // ignore clear race
    }
  }, []);

  // Reset UI when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setSearch('');
      setQuickCode('');
      setOnlyChecked(false);
      setCameraError('');
      setScanFeedback(null);
      return;
    }
    setDeptFilter('هەمووان');
    setScanFeedback(null);
    setCameraError('');
  }, [isOpen, stopCamera]);

  // Decode scanned QR payload (supports "ZHY-RPR-1001" or "ZHY-RPR-1001|Name" or member ID)
  const processScannedCode = useCallback(
    async (rawText: string, fromCamera = false) => {
      const cleaned = String(rawText || '').trim();
      if (!cleaned) return;

      const now = Date.now();
      if (
        fromCamera &&
        lastScanRef.current.code === cleaned &&
        now - lastScanRef.current.ts < 2200
      ) {
        return;
      }
      lastScanRef.current = { code: cleaned, ts: now };

      const firstPart = cleaned.split('|')[0].trim().toLowerCase();
      const fullLower = cleaned.toLowerCase();
      const currentMembers = membersRef.current || [];
      const currentAct = activityRef.current;
      if (!currentAct) return;

      const matched = currentMembers.find(
        (m: any) =>
          (m.membershipNumber || '').trim().toLowerCase() === firstPart ||
          (m.membershipNumber || '').trim().toLowerCase() === fullLower ||
          (m.id || '').toLowerCase() === firstPart ||
          (m.fullName || '').trim().toLowerCase() === fullLower
      );

      if (!matched) {
        playScanBeep(false);
        const msg = `هیچ ئەندامێک بەم کۆدە نەدۆزرایەوە: ${cleaned.slice(0, 32)}`;
        setScanFeedback({ type: 'error', text: msg });
        if (!fromCamera) onToast(msg, 'error');
        return;
      }

      const currentAttendees: string[] = Array.isArray(currentAct.attendees)
        ? currentAct.attendees
        : [];
      if (currentAttendees.includes(matched.id)) {
        playScanBeep(true);
        const msg = `${matched.fullName} (${matched.membershipNumber || ''}) پێشتر وەک ئامادەبوو تۆمار کراوە.`;
        setScanFeedback({ type: 'info', text: msg });
        return;
      }

      await onMarkAttendeesBulk(currentAct, [...currentAttendees, matched.id], false);
      playScanBeep(true);
      const msg = `✓ ئامادەبوون تۆمارکرا: ${matched.fullName} (${matched.membershipNumber || ''})`;
      setScanFeedback({ type: 'success', text: msg });
      onToast(msg, 'success');
    },
    [onMarkAttendeesBulk, onToast]
  );

  // Start Camera Scanner
  const startCamera = useCallback(
    async (preferredCameraId?: string) => {
      setCameraError('');
      setStartingCamera(true);
      await stopCamera();
      setScannerActive(true);

      // Wait one paint cycle for the container div to mount
      await new Promise((resolve: (v?: unknown) => void) => setTimeout(resolve, 120));

      const container = document.getElementById(scannerRegionId);
      if (!container) {
        setStartingCamera(false);
        setScannerActive(false);
        return;
      }

      const html5Qr = new Html5Qrcode(scannerRegionId);
      scannerRef.current = html5Qr;

      const config = {
        fps: 10,
        qrbox: { width: 220, height: 220 },
        aspectRatio: 1.25,
      };

      const onDecoded = (decodedText: string) => {
        processScannedCode(decodedText, true);
      };
      const onFrameError = () => {
        // Normal when no QR is in frame
      };

      try {
        const cams = await Html5Qrcode.getCameras().catch(() => []);
        setAvailableCameras(cams.map((c: any) => ({ id: c.id, label: c.label || 'کامێرا' })));

        if (preferredCameraId) {
          await html5Qr.start(preferredCameraId, config, onDecoded, onFrameError);
        } else {
          try {
            await html5Qr.start({ facingMode: 'environment' }, config, onDecoded, onFrameError);
          } catch {
            if (cams.length > 0) {
              await html5Qr.start(cams[0].id, config, onDecoded, onFrameError);
            } else {
              throw new Error('هیچ کامێرایەک لەسەر ئەم ئامێرە نەدۆزرایەوە.');
            }
          }
        }
        setStartingCamera(false);
      } catch (err: any) {
        await stopCamera();
        const rawErr = String(err?.message || err || '');
        if (/NotAllowedError|Permission/i.test(rawErr)) {
          setCameraError('مۆڵەتی بەکارهێنانی کامێرا نەدراوە. تکایە لە ڕێکخستنی براوزەر ڕێگە بە کامێرا بدە.');
        } else if (/NotFoundError|نەدۆزرایەوە/i.test(rawErr)) {
          setCameraError('هیچ کامێرایەک لەسەر ئەم ئامێرە نەدۆزرایەوە.');
        } else {
          setCameraError(
            'نەتوانرا کامێرا بکرێتەوە. دڵنیابە سایتەکە بە HTTPS کراوەتەوە و مۆڵەتی کامێرات داوە.'
          );
        }
      }
    },
    [processScannedCode, stopCamera]
  );

  // Auto-open camera if user clicked the direct QR Scan button on the activity card
  useEffect(() => {
    if (isOpen && initialScanMode && activity) {
      startCamera();
    }
  }, [isOpen, initialScanMode, activity?.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleSwitchCamera = () => {
    if (availableCameras.length < 2) return;
    const nextIdx = (activeCamIdx + 1) % availableCameras.length;
    setActiveCamIdx(nextIdx);
    startCamera(availableCameras[nextIdx].id);
  };

  const handleQuickCodeSubmit = async (e: any) => {
    e.preventDefault();
    if (!quickCode.trim()) return;
    await processScannedCode(quickCode.trim(), false);
    setQuickCode('');
  };

  const currentAttendees: string[] = Array.isArray(activity?.attendees) ? activity.attendees : [];

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m: any) => {
      if (deptFilter !== 'هەمووان' && (m.departmentId || '') !== deptFilter) return false;
      if (onlyChecked && !currentAttendees.includes(m.id)) return false;
      if (!q) return true;
      return (
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.membershipNumber || '').toLowerCase().includes(q) ||
        (m.phone || '').includes(q)
      );
    });
  }, [members, deptFilter, onlyChecked, search, currentAttendees]);

  const handleSelectAllFiltered = async () => {
    if (!activity || filteredMembers.length === 0) return;
    const merged = Array.from(
      new Set([...currentAttendees, ...filteredMembers.map((m: any) => m.id)])
    );
    await onMarkAttendeesBulk(activity, merged, true);
  };

  const handleClose = async () => {
    await stopCamera();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={`تۆماری ئامادەبووان و سکانکردنی QR — ${activity?.title || ''}`}
      maxWidth="max-w-3xl"
    >
      {activity && (
        <div className="space-y-4">
          {/* Top Stats & Camera QR Scanner Action Bar */}
          <div className="p-4 rounded-2xl bg-[#F0F7F4] border border-[#D9E7E0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">کۆی ئامادەبووانی تۆمارکراو</p>
                <p className="text-lg font-extrabold text-[#047857] tabular-nums">
                  {currentAttendees.length}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    لە کۆی {members.length} ئەندام
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scannerActive ? (
                <>
                  {availableCameras.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D9E7E0] text-xs font-bold text-[#0F2620] hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#059669]" />
                      گۆڕینی کامێرا
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <CameraOff className="w-4 h-4" />
                    وەستاندنی کامێرا
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => startCamera()}
                  disabled={startingCamera}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#059669] to-[#10B981] hover:from-[#047857] hover:to-[#059669] text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  سکانکردنی QR بە کامێرا
                </button>
              )}
            </div>
          </div>

          {/* Live Camera QR Viewport */}
          {scannerActive && (
            <div className="rounded-2xl border-2 border-[#059669]/40 bg-[#07241D] p-3 space-y-2.5 overflow-hidden">
              <div className="flex items-center justify-between text-xs text-emerald-100 px-1">
                <span className="font-bold flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-emerald-300" />
                  کارتی ئەندامێتی بخەرە بەر کامێرا بۆ تۆمارکردنی خۆکار
                </span>
                {startingCamera && <span className="animate-pulse">کامێرا دەکرێتەوە...</span>}
              </div>
              <div
                id={scannerRegionId}
                className="w-full max-w-md mx-auto rounded-xl overflow-hidden bg-black min-h-[240px]"
              />
            </div>
          )}

          {cameraError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {cameraError}
            </div>
          )}

          {scanFeedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                scanFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : scanFeedback.type === 'info'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {scanFeedback.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              {scanFeedback.text}
            </div>
          )}

          {/* USB / Bluetooth Barcode Scanner OR Manual Membership Code Input */}
          <form
            onSubmit={handleQuickCodeSubmit}
            className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-3 rounded-2xl bg-[#F6FAF8] border border-[#E2ECE7]"
          >
            <div className="relative flex-1 min-w-[200px]">
              <QrCode className="w-4 h-4 text-[#059669] absolute right-3 top-2.5" />
              <input
                type="text"
                value={quickCode}
                onChange={(e: any) => setQuickCode(e.target.value)}
                placeholder="سکانەری USB یان نووسینی ژمارەی ئەندامێتی (بۆ نموونە: ZHY-RPR-1001) + Enter"
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-[#D9E7E0] bg-white text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={!quickCode.trim()}
              className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              تۆمارکردنی خێرا
            </button>
          </form>

          {/* Search, Department Filter & Bulk Select */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="relative sm:col-span-5">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e: any) => setSearch(e.target.value)}
                placeholder="گەڕان بە ناو یان ژمارە..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-[#D9E7E0] text-xs"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e: any) => setDeptFilter(e.target.value)}
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-[#D9E7E0] text-xs"
            >
              <option value="هەمووان">هەموو بەشەکان</option>
              {departments.map((d: any) => (
                <option key={d.id} value={d.id}>
                  بەشی {d.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setOnlyChecked(!onlyChecked)}
              className={`sm:col-span-3 py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                onlyChecked
                  ? 'bg-[#059669] text-white border-[#059669]'
                  : 'bg-white text-slate-600 border-[#D9E7E0] hover:bg-[#F6FAF8]'
              }`}
            >
              {onlyChecked ? 'تەنها ئامادەبووان ✓' : 'پیشاندانی هەمووان'}
            </button>
          </div>

          {filteredMembers.length > 0 && (
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-slate-500">
                ئەنجامەکان: <strong>{filteredMembers.length}</strong> ئەندام
              </span>
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="inline-flex items-center gap-1 font-bold text-[#059669] hover:underline cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                دیاریکردنی هەموو ئەمانە وەک ئامادەبوو
              </button>
            </div>
          )}

          {/* Member Check-In List */}
          <div className="max-h-72 overflow-y-auto space-y-2 pl-1">
            {filteredMembers.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">
                هیچ ئەندامێک بەم فلتەرە نەدۆزرایەوە.
              </p>
            ) : (
              filteredMembers.map((m: any) => {
                const checked = currentAttendees.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#ECFDF5] border-emerald-300'
                        : 'border-[#E2ECE7] hover:bg-[#F6FAF8]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleAttendee(activity, m.id)}
                        className="w-4 h-4 accent-[#059669] shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#0F2620] block truncate">
                          {m.fullName}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          بەشی {getDeptName(m.departmentId)}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#059669] font-bold shrink-0" dir="ltr">
                      {m.membershipNumber}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
