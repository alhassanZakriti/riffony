"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, RefreshCw } from "lucide-react";
import { MicMeter } from "@/components/audio/mic-meter";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/controls";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { INSTRUMENTS } from "@/lib/audio/instruments";
import { describeMicError, listAudioInputs, MicrophoneInput, queryMicPermission, type MicPermission } from "@/lib/audio/microphone";
import { PitchEngine } from "@/lib/audio/pitch-engine";
import { resumeAudio } from "@/lib/audio/context";
import { midiToNote } from "@/lib/music/notes";
import { useAppStore } from "@/lib/store";

export function CalibrationPanel({ onReady }: { onReady: () => void }) {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const profile = INSTRUMENTS[settings.instrument];

  const [permission, setPermission] = useState<MicPermission>("unknown");
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [gatePreview, setGatePreview] = useState(settings.noiseGate);
  const [connected, setConnected] = useState(false);

  const engineRef = useRef<PitchEngine | null>(null);
  const noiseSamples = useRef<number[]>([]);
  const calibratingRef = useRef(false);

  useEffect(() => {
    void queryMicPermission().then(setPermission);
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const connect = async () => {
    setError(null);
    try {
      await resumeAudio();
      engineRef.current?.dispose();
      const mic = await MicrophoneInput.open(profile, settings.audioInputDeviceId || undefined);
      const engine = new PitchEngine(mic, profile, settings.noiseGate);
      engineRef.current = engine;
      engine.onFrame((frame) => {
        setLevel(frame.rms);
        setPeak(engine.peak);
        setNote(frame.midi != null ? midiToNote(frame.midi).name : null);
        if (calibratingRef.current) noiseSamples.current.push(frame.rms);
      });
      engine.start();
      setConnected(true);
      setPermission("granted");
      const list = await listAudioInputs();
      setDevices(list);
    } catch (err) {
      setError(describeMicError(err));
      setPermission("denied");
      setConnected(false);
    }
  };

  const runNoiseCalibration = async () => {
    if (!engineRef.current) await connect();
    if (!engineRef.current) return;
    calibratingRef.current = true;
    setCalibrating(true);
    noiseSamples.current = [];
    engineRef.current.peak = 0;
    await new Promise((r) => setTimeout(r, 2000));
    const samples = noiseSamples.current;
    calibratingRef.current = false;
    setCalibrating(false);
    if (samples.length < 10) return;
    samples.sort((a, b) => a - b);
    const p90 = samples[Math.floor(samples.length * 0.9)];
    const gate = Math.min(0.08, Math.max(0.004, p90 * 2.5));
    setGatePreview(gate);
    updateSettings({ noiseGate: gate });
    engineRef.current.setNoiseGate(gate);
  };

  return (
    <Card>
      <CardHeader
        title={<Caps>Set your mic level</Caps>}
        description={`So RIFFONY can hear your ${profile.name.toLowerCase()} and ignore the room. Audio stays in your browser.`}
      />
      <CardBody className="space-y-6">
        {error && (
          <p role="alert" className="rounded-lg bg-error/12 px-4 py-3 ring-1 ring-inset ring-error/30 text-sm text-error">
            {error}
          </p>
        )}

        {!connected ? (
          <>
            <p className="text-base">
              {permission === "denied"
                ? "Your browser is blocking the microphone. Allow it in the address bar, then try again."
                : "Your browser will ask for permission to use the microphone."}
            </p>
            <Button variant="primary" size="lg" onClick={() => void connect()}>
              <Mic />
              {permission === "denied" ? "Try again" : "Turn on microphone"}
            </Button>
          </>
        ) : (
          <>
            <div>
              <p className="text-base">
                Play a note. Heard: <span className="font-semibold tabular">{note ?? "nothing yet"}</span>
              </p>
              <MicMeter className="mt-3 h-4" level={level} peak={peak} gate={gatePreview} />
              <p className="mt-2 text-sm text-muted">
                Anything left of the yellow line is ignored. If the bar passes it while you’re quiet, measure the room.
              </p>
            </div>

            {devices.length > 0 && (
              <label className="block space-y-2 text-sm font-medium">
                <span className="block">Microphone</span>
                <Select
                  className="w-full font-normal"
                  value={settings.audioInputDeviceId}
                  onChange={(e) => {
                    updateSettings({ audioInputDeviceId: e.target.value });
                    void connect();
                  }}
                >
                  <option value="">System default</option>
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || "Microphone"}
                    </option>
                  ))}
                </Select>
              </label>
            )}

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="lg" onClick={onReady}>
                Continue
              </Button>
              <Button size="lg" disabled={calibrating} onClick={() => void runNoiseCalibration()}>
                <RefreshCw className={calibrating ? "animate-spin motion-reduce:animate-none in-data-[reduced-motion=true]:animate-none" : undefined} />
                {calibrating ? "Stay quiet" : "Measure the room"}
              </Button>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
