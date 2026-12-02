import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { IconClose } from "./Icons";
import { useI18n } from "../i18n";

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
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const scannerElementId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanLockedRef = useRef(false);
  const [statusMessage, setStatusMessage] = useState(() => t("scanner.starting"));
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
    setStatusMessage(tRef.current("scanner.starting"));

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
            setStatusMessage(tRef.current("scanner.detected", { code: barcode }));

            try {
              await stopScanner();
              if (isDisposed) {
                return;
              }
              setStatusMessage(tRef.current("scanner.lookingUp"));
              await onDetected(barcode);
            } catch (error: any) {
              scanLockedRef.current = false;
              setErrorMessage(error?.message || tRef.current("scanner.processFailed"));
              setStatusMessage(tRef.current("scanner.tryAgain"));
            }
          },
          () => {
            // Ignore decode noise between successful scans.
          },
        );

        if (!isDisposed) {
          setIsStarting(false);
          setStatusMessage(tRef.current("scanner.center"));
        }
      } catch (error: any) {
        if (isDisposed) {
          return;
        }

        setIsStarting(false);
        setErrorMessage(error?.message || tRef.current("scanner.cameraFailed"));
        setStatusMessage(tRef.current("scanner.cameraUnavailable"));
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
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet scanner"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${scannerElementId}-title`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-header">
          <div>
                        <h3 id={`${scannerElementId}-title`}>{t("scanner.title")}</h3>
            <p className="text-muted scanner-lede">
              {t("scanner.intro")}
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            <IconClose />
          </button>
        </div>

        <div className="scanner-camera">
          <div className="scanner-camera-bar">
            <span>{t("scanner.camera")}</span>
            <span className={`pill ${isStarting ? "" : "pill-pro"}`}>
              {isStarting ? t("scanner.stateStarting") : t("scanner.stateReady")}
            </span>
          </div>
          <div className="scanner-viewport">
            <div className="scanner-guide" aria-hidden="true" />
            <div id={scannerElementId} className="barcode-scanner-region" />
          </div>
        </div>

        <div className="scanner-status">
          <div className="scanner-status-line">
            <span className="scanner-dot" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
          {errorMessage ? (
            <div className="form-error" role="alert">
              {errorMessage}
            </div>
          ) : (
            <p className="text-muted">
              {t("scanner.after")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
