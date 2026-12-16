import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/axios';

export function VoiceRecorder({
  label,
  onRecorded,
  disabled,
}: {
  label: string;
  onRecorded: (file: File | null) => void;
  disabled?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const start = async () => {
    setError('');
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError('The microphone is available only on the secure address. Open the https:// link printed in the website terminal, accept the certificate warning, then record again.');
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const mediaRecorder = new MediaRecorder(media, { mimeType: mime });
      chunks.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: mime });
        const extension = mime.includes('mp4') ? 'm4a' : 'webm';
        const file = new File([blob], `recording.${extension}`, { type: mime });
        setPreview((current) => {
          if (current) URL.revokeObjectURL(current);
          return URL.createObjectURL(blob);
        });
        onRecorded(file);
        media.getTracks().forEach((track) => track.stop());
      };
      recorder.current = mediaRecorder;
      mediaRecorder.start();
      setRecording(true);
    } catch {
      setError('Allow the microphone in the browser, then record again.');
    }
  };

  const stop = () => {
    recorder.current?.stop();
    setRecording(false);
  };

  const clear = () => {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
    onRecorded(null);
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {!recording && <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={start}>Record voice</Button>}
        {recording && <Button type="button" size="sm" onClick={stop}>Stop and keep</Button>}
        {preview && <Button type="button" size="sm" variant="outline" onClick={clear}>Remove recording</Button>}
      </div>
      {recording && <p className="text-sm text-muted-foreground">Recording. Speak, then stop to keep this take.</p>}
      <Input
        type="file"
        accept="audio/*,.webm,.mp3,.wav,.m4a,.ogg"
        disabled={disabled || recording}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setPreview((current) => {
            if (current) URL.revokeObjectURL(current);
            return URL.createObjectURL(file);
          });
          onRecorded(file);
        }}
      />
      <p className="text-xs text-muted-foreground">Upload an audio file, or use Record voice above.</p>
      {preview && <audio controls src={preview} className="w-full" />}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function RemoteAudio({ url }: { url: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    apiClient.get(url, { responseType: 'blob' }).then((response) => {
      const header = response.headers['content-type'];
      const type = typeof header === 'string' ? header : 'audio/webm';
      objectUrl = URL.createObjectURL(new Blob([response.data], { type }));
      if (active) setSrc(objectUrl);
    }).catch(() => {
      if (active) setSrc('');
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  if (!src) return <p className="text-sm text-muted-foreground">Loading recording…</p>;
  return <audio controls src={src} className="w-full" />;
}

export function RemoteImage({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setFailed(false);
    setSrc('');
    apiClient.get(url, { responseType: 'blob' }).then((response) => {
      const header = response.headers['content-type'];
      const type = typeof header === 'string' ? header : 'image/jpeg';
      objectUrl = URL.createObjectURL(new Blob([response.data], { type }));
      if (active) setSrc(objectUrl);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  if (failed) return <p className="text-sm text-destructive">The question image could not be loaded.</p>;
  if (!src) return <p className="text-sm text-muted-foreground">Loading image…</p>;
  return <img src={src} alt={alt} className="max-h-80 w-full rounded-md border object-contain" />;
}

export function isAudioFile(name?: string): boolean {
  return Boolean(name && /\.(webm|ogg|mp3|wav|m4a)$/i.test(name));
}
