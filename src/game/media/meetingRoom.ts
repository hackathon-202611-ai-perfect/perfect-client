// LiveKit Room 생성·연결·트랙 발행·해제. React와 분리된 순수 함수 모듈.
import { Room, Track, type LocalTrackPublication, type RemoteParticipant, type RemoteTrackPublication } from 'livekit-client';

export interface ConnectOptions {
  url: string;
  token: string;
  cameraTrack: MediaStreamTrack | null;
  micTrack: MediaStreamTrack | null;
}

export interface MeetingRoom {
  room: Room;
  disconnect: () => Promise<void>;
}

export async function connectMeetingRoom(opts: ConnectOptions): Promise<MeetingRoom> {
  const room = new Room({ adaptiveStream: true, dynacast: true });
  await room.connect(opts.url, opts.token);

  const pubs: LocalTrackPublication[] = [];

  if (opts.cameraTrack) {
    try {
      const pub = await room.localParticipant.publishTrack(opts.cameraTrack, {
        source: Track.Source.Camera,
      });
      pubs.push(pub);
    } catch (err) {
      console.warn('[meeting] 카메라 트랙 발행 실패:', err);
    }
  }

  if (opts.micTrack) {
    try {
      const pub = await room.localParticipant.publishTrack(opts.micTrack, {
        source: Track.Source.Microphone,
      });
      pubs.push(pub);
    } catch (err) {
      console.warn('[meeting] 마이크 트랙 발행 실패:', err);
    }
  }

  const disconnect = async () => {
    for (const pub of pubs) {
      try { await room.localParticipant.unpublishTrack(pub.track!); } catch { /* 무시 */ }
    }
    await room.disconnect();
  };

  return { room, disconnect };
}

/** 원격 참석자의 video/audio 트랙을 HTML 요소에 attach */
export function attachTrack(pub: RemoteTrackPublication, el: HTMLVideoElement | HTMLAudioElement) {
  pub.track?.attach(el);
}

export function detachTrack(pub: RemoteTrackPublication, el: HTMLVideoElement | HTMLAudioElement) {
  pub.track?.detach(el);
}

export interface RemoteParticipantInfo {
  identity: string;
  name: string;
  isSpeaking: boolean;
  isMuted: boolean;
  cameraPublication: RemoteTrackPublication | undefined;
  micPublication: RemoteTrackPublication | undefined;
}

export function getParticipantInfo(p: RemoteParticipant): RemoteParticipantInfo {
  const camera = p.getTrackPublication(Track.Source.Camera);
  const mic = p.getTrackPublication(Track.Source.Microphone);
  return {
    identity: p.identity,
    name: p.name ?? p.identity,
    isSpeaking: p.isSpeaking,
    isMuted: !mic || mic.isMuted,
    cameraPublication: camera,
    micPublication: mic,
  };
}
