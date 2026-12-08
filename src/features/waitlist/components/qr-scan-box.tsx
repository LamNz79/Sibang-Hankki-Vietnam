"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import { Button, Card, Stack, Text } from "@mantine/core";
import { IconCameraOff, IconQrcode } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import {
  cameraErrorIssue,
  cameraSupportIssue,
  requestCameraStream,
  type CameraIssue,
} from "@/features/owner/check-in/camera";
import { uiColors } from "@/theme";

/** Camera QR reader for the venue tablet; same camera handling as owner check-in. */
export function QrScanBox({ onScan }: { onScan: (data: string) => void }) {
  const t = useTranslations("Waitlist.venue.scanner");
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef(0);
  const [state, setState] = useState<"idle" | "starting" | "scanning" | CameraIssue>("idle");

  const stop = useCallback(() => {
    attemptRef.current += 1;
    scannerRef.current?.destroy();
    scannerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    stop();
    const issue = cameraSupportIssue(window.isSecureContext, Boolean(navigator.mediaDevices?.getUserMedia));
    if (issue) return setState(issue);
    const attempt = attemptRef.current;
    const isCurrent = () => attemptRef.current === attempt;
    setState("starting");
    try {
      const stream = await requestCameraStream(navigator.mediaDevices, isCurrent);
      if (!stream || !videoRef.current) return;
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      const scanner = new QrScanner(
        videoRef.current,
        ({ data }) => {
          if (scannerRef.current !== scanner) return;
          stop();
          setState("idle");
          onScan(data);
        },
        { preferredCamera: "environment", maxScansPerSecond: 10, highlightScanRegion: true, returnDetailedScanResult: true },
      );
      scannerRef.current = scanner;
      await scanner.start();
      if (scannerRef.current === scanner) setState("scanning");
    } catch (error) {
      if (!isCurrent()) return;
      stop();
      setState(cameraErrorIssue(error));
    }
  };

  const live = state === "starting" || state === "scanning";
  const issue = !live && state !== "idle" ? state : null;

  return (
    <Card p="md" radius="md" style={{ background: uiColors.brandPrimarySoft, border: "1px dashed " + uiColors.brandPrimary }}>
      <Stack align="center" gap="sm">
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label={t("cameraLabel")}
          style={{ display: live ? "block" : "none", width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 12, background: "black" }}
        />
        {!live ? (issue ? <IconCameraOff size={48} color={uiColors.textSecondary} /> : <IconQrcode size={48} color={uiColors.brandPrimary} />) : null}
        <Text ta="center" size="sm">{issue ? t(`issue.${issue}`) : live ? t("scanning") : t("hint")}</Text>
        {!live ? (
          <Button color="warmCoral" variant="light" onClick={start}>{issue ? t("retry") : t("start")}</Button>
        ) : null}
      </Stack>
    </Card>
  );
}
