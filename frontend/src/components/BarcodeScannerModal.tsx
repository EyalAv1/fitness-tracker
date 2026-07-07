import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";

type BarcodeScannerModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => Promise<void> | void;
};

const supportedFormats = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
];

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const scannerElementId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanLockedRef = useRef(false);
  const [statusMessage, setStatusMessage] = useState(
    "Starting camera preview…",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [isStarting, setIsStarting] = useState(false);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;

    if (!scanner) {
      return;
    }

    try {
      await scanner.stop();
    } catch {
      // Ignore stop errors when the scanner is already stopped.
    }

    try {
      await scanner.clear();
    } catch {
      // Ignore clear errors during teardown.
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let isDisposed = false;
    scanLockedRef.current = false;
    setErrorMessage("");
    setIsStarting(true);
    setStatusMessage("Starting camera preview…");

    const scanner = new Html5Qrcode(scannerElementId, false);
    scannerRef.current = scanner;

    const startScanner = async () => {
      try {
        const scannerConfig = {
          fps: 10,
          aspectRatio: 1.7777778,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const frameWidth = Math.floor(
              Math.min(viewfinderWidth * 0.82, 320),
            );
            const frameHeight = Math.floor(
              Math.min(viewfinderHeight * 0.34, 150),
            );

            return {
              width: Math.max(frameWidth, 220),
              height: Math.max(frameHeight, 100),
            };
          },
          formatsToSupport: supportedFormats,
        } as any;

        await scanner.start(
          { facingMode: "environment" },
          scannerConfig,
          async (decodedText) => {
            const barcode = decodedText.trim();
            if (!barcode || scanLockedRef.current) {
              return;
            }

            scanLockedRef.current = true;
            setErrorMessage("");
            setStatusMessage(`Barcode detected: ${barcode}`);

            try {
              await stopScanner();
              if (isDisposed) {
                return;
              }
              setStatusMessage("Looking up nutrition data…");
              await onDetected(barcode);
            } catch (error: any) {
              scanLockedRef.current = false;
              setErrorMessage(
                error?.message || "Unable to process the scanned barcode.",
              );
              setStatusMessage("Close the scanner and try again.");
            }
          },
          () => {
            // Ignore decode noise between successful scans.
          },
        );

        if (!isDisposed) {
          setIsStarting(false);
          setStatusMessage("Center the barcode inside the frame.");
        }
      } catch (error: any) {
        if (isDisposed) {
          return;
        }

        setIsStarting(false);
        setErrorMessage(
          error?.message ||
            "Camera access failed. Check permissions and try again.",
        );
        setStatusMessage("Camera unavailable.");
      }
    };

    void startScanner();

    return () => {
      isDisposed = true;
      void stopScanner();
    };
  }, [isOpen, onDetected, scannerElementId, stopScanner]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-violet-100 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.28)]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-gradient-to-r from-slate-950 via-slate-900 to-violet-700 px-6 py-5 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-200">
              Smart barcode capture
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Scan a food barcode</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-200">
              Hold the package steady and keep the code centered inside the
              guide. The scanner will stop automatically after a successful
              read.
            </p>
          </div>
          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-xl text-white transition hover:bg-white/20"
            type="button"
            onClick={onClose}
            aria-label="Close barcode scanner"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 px-6 py-6">
          <div className="rounded-[24px] border border-violet-100 bg-violet-50/60 p-4">
            <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-[20px] bg-slate-950 px-4 py-4 shadow-inner shadow-slate-950/40">
              <div className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm text-slate-100">
                <span className="font-medium">Live camera view</span>
                <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-200">
                  {isStarting ? "Starting" : "Ready"}
                </span>
              </div>
              <div className="relative w-full overflow-hidden rounded-[22px] border border-white/10 bg-black p-3">
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[110px] w-[78%] max-w-[320px] rounded-2xl border-2 border-violet-300/85 shadow-[0_0_0_9999px_rgba(2,6,23,0.18)]" />
                </div>
                <div
                  id={scannerElementId}
                  className="barcode-scanner-region min-h-[320px] w-full overflow-hidden rounded-[18px] bg-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-violet-500" />
              <span>{statusMessage}</span>
            </div>
            {errorMessage ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
                {errorMessage}
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
                We&apos;ll automatically stop the camera, fetch nutrition data,
                and route you into logging.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
